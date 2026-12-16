/**
 * Consent Capture & Withdrawal Service (Form 13, Section 6)
 */

const crypto = require("node:crypto");
const db = require("../database/db");

class ConsentService {
  async recordConsent({
    tenantId = "ASCII_GROUP",
    principalId,
    noticeId,
    noticeVersion,
    items = [],
    isMinor = false,
    guardianPrincipalId = null,
    ipAddress = "127.0.0.1",
    userAgent = "Client Application"
  }) {
    const timestamp = new Date().toISOString();

    // 1. Generate SHA-256 Cryptographic Digital Receipt Signature
    const signaturePayload = `${principalId}|${noticeId}|${noticeVersion}|${timestamp}|${JSON.stringify(items)}|dpdp_salt_2026`;
    const signatureHash = crypto.createHash("sha256").update(signaturePayload).digest("hex");

    // 2. Insert Master Consent Record (Header)
    const consentRecord = await db.insert("dpdp_consent_records", {
      tenant_id: tenantId,
      principal_id: String(principalId),
      notice_id: noticeId,
      notice_version: noticeVersion,
      consent_status: "GIVEN",
      ip_address: ipAddress,
      user_agent: userAgent,
      consent_signature_hash: signatureHash,
      is_minor: Boolean(isMinor),
      guardian_principal_id: guardianPrincipalId,
      given_at: timestamp,
      withdrawn_at: null
    });

    // 3. Insert Granular Purpose-Wise Line Items
    const insertedItems = [];
    for (const item of items) {
      const lineItem = await db.insert("dpdp_consent_items", {
        consent_id: consentRecord.consent_id,
        purpose_id: item.purposeId,
        is_granted: Boolean(item.isGranted)
      });
      insertedItems.push(lineItem);
    }

    return {
      consentId: consentRecord.consent_id,
      principalId: consentRecord.principal_id,
      noticeVersion,
      status: "GIVEN",
      signatureHash: consentRecord.consent_signature_hash,
      timestamp,
      itemizedPurposesCount: insertedItems.length,
      items: insertedItems
    };
  }

  async withdrawConsent({
    tenantId = "ASCII_GROUP",
    principalId,
    purposeId = null,
    reason = null,
    ipAddress = "127.0.0.1",
    userAgent = "Client Application"
  }) {
    const consents = await db.all(
      "dpdp_consent_records",
      c => c.tenant_id === tenantId && c.principal_id === String(principalId) && c.consent_status !== "WITHDRAWN"
    );

    if (consents.length === 0) {
      return { found: false };
    }

    consents.sort((a, b) => (Number(b.consent_id) || 0) - (Number(a.consent_id) || 0));
    const latestConsent = consents[0];
    const timestamp = new Date().toISOString();

    const prevItems = await db.all(
      "dpdp_consent_items",
      item => item.consent_id === latestConsent.consent_id
    );

    const nextItems = prevItems.map(item => ({
      purposeId: item.purpose_id,
      isGranted: purposeId ? (item.purpose_id === purposeId ? false : Boolean(item.is_granted)) : false
    }));

    const anyGranted = nextItems.some(i => i.isGranted);
    const nextStatus = anyGranted ? "PARTIAL_WITHDRAWAL" : "WITHDRAWN";

    const signaturePayload = `${principalId}|${latestConsent.notice_id}|${latestConsent.notice_version}|${timestamp}|${JSON.stringify(nextItems)}|${nextStatus}|dpdp_salt_2026`;
    const signatureHash = crypto.createHash("sha256").update(signaturePayload).digest("hex");

    // Append a new immutable consent snapshot instead of overwriting the previous record
    const newRecord = await db.insert("dpdp_consent_records", {
      tenant_id: tenantId,
      principal_id: String(principalId),
      notice_id: latestConsent.notice_id,
      notice_version: latestConsent.notice_version,
      consent_status: nextStatus,
      ip_address: ipAddress,
      user_agent: userAgent,
      consent_signature_hash: signatureHash,
      is_minor: Boolean(latestConsent.is_minor),
      guardian_principal_id: latestConsent.guardian_principal_id || null,
      given_at: timestamp,
      withdrawn_at: timestamp
    });

    for (const item of nextItems) {
      await db.insert("dpdp_consent_items", {
        consent_id: newRecord.consent_id,
        purpose_id: item.purposeId,
        is_granted: Boolean(item.isGranted)
      });
    }

    return {
      found: true,
      consentId: newRecord.consent_id,
      previousConsentId: latestConsent.consent_id,
      principalId,
      purposeWithdrawn: purposeId || "ALL_PURPOSES",
      withdrawnAt: timestamp,
      signatureHash,
      status: nextStatus
    };
  }

  async getStatus(principalId, tenantId = "ASCII_GROUP") {
    const consents = await db.all(
      "dpdp_consent_records",
      c => c.tenant_id === tenantId && c.principal_id === String(principalId)
    );

    if (consents.length === 0) {
      return { hasConsent: false, activeConsents: [] };
    }

    consents.sort((a, b) => new Date(b.given_at) - new Date(a.given_at));
    const latest = consents[0];

    const items = await db.all("dpdp_consent_items", item => item.consent_id === latest.consent_id);
    const purposes = await db.all("dpdp_purposes", p => p.tenant_id === tenantId);

    const detailedItems = items.map(item => {
      const p = purposes.find(x => x.purpose_id === item.purpose_id);
      return {
        purposeId: item.purpose_id,
        purposeCode: p ? p.purpose_code : item.purpose_id,
        description: p ? p.purpose_description : "",
        isGranted: !!item.is_granted
      };
    });

    return {
      hasConsent: latest.consent_status === "GIVEN",
      record: {
        consentId: latest.consent_id,
        status: latest.consent_status,
        noticeVersion: latest.notice_version,
        givenAt: latest.given_at,
        withdrawnAt: latest.withdrawn_at,
        signature: latest.consent_signature_hash,
        items: detailedItems
      }
    };
  }

  async verifyConsent(signatureHash) {
    const record = await db.get("dpdp_consent_records", c => c.consent_signature_hash === signatureHash);
    if (!record) return null;

    const items = await db.all("dpdp_consent_items", ci => ci.consent_id === record.consent_id);
    return { record, items };
  }

  async getConsentHistory(principalId, tenantId = "ASCII_GROUP") {
    const records = await db.all(
      "dpdp_consent_records",
      c => c.tenant_id === tenantId && c.principal_id === String(principalId)
    );
    const result = [];
    for (const r of records) {
      const items = await db.all("dpdp_consent_items", ci => ci.consent_id === r.consent_id);
      result.push({ ...r, items });
    }
    return result;
  }

  async listConsents(tenantId = "ASCII_GROUP") {
    const [records, allItems, purposes] = await Promise.all([
      db.all("dpdp_consent_records", c => c.tenant_id === tenantId),
      db.all("dpdp_consent_items"),
      db.all("dpdp_purposes", p => p.tenant_id === tenantId)
    ]);

    records.sort((a, b) => new Date(b.given_at) - new Date(a.given_at));
    return records.map(r => {
      const items = allItems
        .filter(ci => ci.consent_id === r.consent_id)
        .map(ci => {
          const pur = purposes.find(p => p.purpose_id === ci.purpose_id) || {};
          return {
            purposeId: ci.purpose_id,
            purposeCode: pur.purpose_code || ci.purpose_id,
            description: pur.purpose_description || "",
            isMandatory: Boolean(pur.is_mandatory),
            isGranted: Boolean(ci.is_granted)
          };
        });
      return {
        consentId: r.consent_id,
        principalId: r.principal_id,
        noticeId: r.notice_id,
        noticeVersion: r.notice_version,
        status: r.consent_status,
        isMinor: Boolean(r.is_minor),
        guardianPrincipalId: r.guardian_principal_id,
        ipAddress: r.ip_address,
        givenAt: r.given_at,
        withdrawnAt: r.withdrawn_at,
        signature: r.consent_signature_hash,
        items
      };
    });
  }
}

module.exports = new ConsentService();

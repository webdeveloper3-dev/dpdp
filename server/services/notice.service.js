/**
 * Privacy Notice Service (Form 13, Section 5)
 */

const db = require("../database/db");

class NoticeService {
  async getActiveNotice(tenantId = "ASCII_GROUP", lang = "en") {
    let notice = await db.get(
      "dpdp_notices",
      n => n.tenant_id === tenantId && n.is_active && n.language_code === lang
    );

    if (!notice && lang !== "en") {
      notice = await db.get(
        "dpdp_notices",
        n => n.tenant_id === tenantId && n.is_active && n.language_code === "en"
      );
    }

    if (!notice) return null;

    const purposes = await db.all("dpdp_purposes", p => p.tenant_id === tenantId);

    return {
      noticeId: notice.notice_id,
      version: notice.version_tag,
      language: notice.language_code,
      title: notice.notice_title,
      bodyMarkdown: notice.notice_body_markdown,
      dpoContact: {
        name: notice.dpo_name,
        email: notice.dpo_email,
        phone: notice.dpo_phone
      },
      purposes: purposes.map(p => ({
        purposeId: p.purpose_id,
        code: p.purpose_code,
        description: p.purpose_description,
        isMandatory: !!p.is_mandatory,
        lawfulBasis: p.lawful_basis,
        retentionMonths: p.retention_period_months
      }))
    };
  }

  async getAllNotices(tenantId = "ASCII_GROUP") {
    return await db.all("dpdp_notices", n => n.tenant_id === tenantId);
  }

  async getLanguages(tenantId = "ASCII_GROUP") {
    const notices = await db.all("dpdp_notices", n => n.tenant_id === tenantId && n.is_active);
    return [...new Set(notices.map(n => n.language_code))];
  }

  async createNotice(data) {
    const {
      tenantId = "ASCII_GROUP",
      noticeId,
      versionTag,
      languageCode,
      title,
      bodyMarkdown,
      dpoName,
      dpoEmail,
      dpoPhone
    } = data;

    return await db.insert("dpdp_notices", {
      tenant_id: tenantId,
      notice_id: noticeId,
      version_tag: versionTag,
      language_code: languageCode,
      notice_title: title,
      notice_body_markdown: bodyMarkdown,
      dpo_name: dpoName || "Data Protection Officer",
      dpo_email: dpoEmail || "dpo@company.com",
      dpo_phone: dpoPhone || "",
      is_active: true
    });
  }

  async getFullNotice(tenantId = "ST_PETER_SCHOOL", options = {}) {
    const entityId = options.entityId || "ALL";
    const companyId = options.companyId || "ALL";
    const lang = options.lang || "en";
    const versionTag = options.version || "v1.0";
    const effectiveDate = options.effectiveDate || new Date().toISOString().slice(0, 10);
    const portalUrl = options.portalUrl || "https://portal.organization.in";
    const serviceCycle = options.serviceCycle || "Academic / Service Cycle 2027-28";

    const byTenant = (r) => r.tenant_id === tenantId;
    const byScope = (r) => {
      if (entityId !== "ALL" && r.entity_id && r.entity_id !== entityId) return false;
      if (companyId !== "ALL" && r.company_id && r.company_id !== companyId) return false;
      return true;
    };
    const cleanDesc = (s = "") => String(s).replace(/\s*\[.*?\]\s*/g, "").trim();

    const [
      clients,
      entities,
      companies,
      processes,
      principals,
      catalog,
      purposes,
      processors,
      retentions,
      access,
      safeguards,
      notices
    ] = await Promise.all([
      db.all("dpdp_clients", byTenant),
      db.all("dpdp_entities", byTenant),
      db.all("dpdp_companies", byTenant),
      db.all("dpdp_business_processes", byTenant),
      db.all("dpdp_principal_categories", byTenant),
      db.all("dpdp_data_catalog", byTenant),
      db.all("dpdp_purposes", byTenant),
      db.all("dpdp_data_processors", byTenant),
      db.all("dpdp_retention_rules", byTenant),
      db.all("dpdp_access_matrix", byTenant),
      db.all("dpdp_security_safeguards", byTenant),
      db.all("dpdp_notices", byTenant)
    ]);

    const clientObj = clients[0] || {};
    const scopedEntities = entities.filter((e) => entityId === "ALL" || e.entity_id === entityId);
    const scopedCompanies = companies.filter((c) => {
      if (entityId !== "ALL" && c.entity_id && c.entity_id !== entityId) return false;
      if (companyId !== "ALL" && c.company_id !== companyId) return false;
      return true;
    });
    const scopedProcesses = processes.filter(byScope);
    const scopedPrincipals = principals.filter(byScope);
    const scopedCatalog = catalog.filter(byScope);
    const scopedPurposes = purposes.filter(byScope);
    const scopedProcessors = processors.filter(byScope);
    const scopedRetentions = retentions.filter(byScope);
    const scopedAccess = access.filter(byScope);
    const scopedSafeguards = safeguards.filter(byScope);

    const activeEntity = scopedEntities[0] || entities[0] || {};
    const activeCompany = companyId !== "ALL" ? scopedCompanies[0] : null;
    const fiduciaryName = activeCompany
      ? `${activeEntity.entity_name || clientObj.client_name || tenantId} — ${activeCompany.company_name}`
      : (activeEntity.entity_name || clientObj.client_name || tenantId);
    const fiduciaryAddress = activeCompany?.branch_locations || activeEntity.registered_address || "Registered Office, India";
    const dpoContact = activeEntity.privacy_contact_person || (clientObj.dpo_name ? `${clientObj.dpo_name} (${clientObj.dpo_email || ""})` : "Data Protection Officer");

    const hasMinors = scopedPrincipals.some((p) => p.is_minor_or_child === true || p.is_minor_or_child === 1 || String(p.is_minor_or_child) === "true")
      || String(activeEntity.handles_minors_under_18 || "").toLowerCase() === "yes";

    const seenFields = new Map();
    scopedCatalog.forEach((c) => {
      const cleanName = cleanDesc(c.data_element_name);
      const key = cleanName.toLowerCase();
      if (!seenFields.has(key)) {
        seenFields.set(key, {
          item_id: c.item_id,
          name: cleanName,
          isRequired: c.is_required === true || c.is_required === 1 || /Req:\s*Required/i.test(c.data_element_name || ""),
          procIds: String(c.process_id || "").split(",").map((x) => x.trim()).filter(Boolean)
        });
      }
    });

    const categoryRows = [];
    const byOriginProc = new Map();
    Array.from(seenFields.values()).forEach((f) => {
      const originPid = f.procIds[0] || "PRO-01";
      if (!byOriginProc.has(originPid)) byOriginProc.set(originPid, []);
      byOriginProc.get(originPid).push(f);
    });

    byOriginProc.forEach((fields, pid) => {
      const proc = scopedProcesses.find((p) => p.process_id === pid) || processes.find((p) => p.process_id === pid);
      const linkedPurpose = scopedPurposes.find((pur) => {
        const desc = pur.purpose_description || "";
        return desc.includes(pid) || fields.some((f) => desc.includes(f.item_id));
      });
      const reqFields = fields.filter((f) => f.isRequired).map((f) => f.name);
      const optFields = fields.filter((f) => !f.isRequired).map((f) => f.name);
      let reqLabel = "Optional";
      if (reqFields.length > 0 && optFields.length === 0) reqLabel = "Required";
      else if (reqFields.length > 0 && optFields.length > 0) reqLabel = `${reqFields.join(", ")} required; others optional`;

      categoryRows.push({
        processId: pid,
        category: proc?.process_name || pid,
        personalDataCollected: fields.map((f) => f.name),
        purpose: linkedPurpose ? cleanDesc(linkedPurpose.purpose_description) : `To process and manage ${(proc?.process_name || pid).toLowerCase()} for ${serviceCycle}.`,
        requiredOrOptional: reqLabel
      });
    });

    categoryRows.push({
      processId: "CONSENT_RECORDS",
      category: "Declarations and consent records",
      personalDataCollected: ["Your answers to each declaration and consent, with the date, time and IP address at which you gave them"],
      purpose: "To prove that you received this notice and gave consent, as the law requires",
      requiredOrOptional: "Required"
    });

    const requiredPurposes = scopedPurposes.filter((p) => p.is_mandatory === true || p.is_mandatory === 1 || String(p.is_mandatory) === "true");
    const optionalPurposes = scopedPurposes.filter((p) => !(p.is_mandatory === true || p.is_mandatory === 1 || String(p.is_mandatory) === "true"));
    const activeNotice = notices.find((n) => n.is_active && n.language_code === lang) || notices.find((n) => n.is_active) || notices[0] || null;

    return {
      tenantId,
      noticeId: activeNotice?.notice_id || "NOT-01",
      title: `${fiduciaryName} – DPDP Notice and Consent`,
      version: versionTag,
      effectiveDate,
      language: lang,
      portalUrl,
      serviceCycle,
      hasMinors,
      partA: {
        title: `Part A – Privacy notice ${hasMinors ? "for admission / minor applicants" : "(Section 5, DPDP Act 2023)"}`,
        sec1WhoWeAre: { fiduciaryName, fiduciaryAddress, portalUrl, serviceCycle, dpoContact },
        sec2WhoThisIsFor: hasMinors
          ? "This notice is for the parent or lawful guardian applying on behalf of a child under 18 (Section 9, DPDP Act 2023). Because the applicant is under 18, we will not process any personal data until you, as parent or lawful guardian (at least 18 years old), have given Verifiable Parental Consent (VPC)."
          : `This notice applies to Data Principals (${scopedPrincipals.map((p) => cleanDesc(p.category_name)).join(", ") || "Users"}) whose personal data is processed through this portal.`,
        sec3DataCollected: categoryRows,
        sec4WhatWeWillNotDo: [
          "We will not sell your or your child's personal data.",
          "We will not use personal data for advertising, and we will not direct any advertising at children.",
          "We will not track, profile, or monitor behaviour through this portal.",
          "We will not use the data for any purpose other than those listed above without a fresh notice and your consent."
        ],
        sec5SharedWith: scopedProcessors.map((p) => ({
          processorId: p.processor_id,
          name: p.processor_name,
          service: cleanDesc(p.service_provided),
          country: p.country_hosted || p.data_residency || "India"
        })),
        sec6Retention: scopedRetentions.map((r) => ({
          ruleId: r.rule_id,
          category: r.data_category || r.purpose_id || r.rule_id,
          triggerEvent: r.trigger_event || "Purpose Completed",
          retentionMonths: r.retention_months || r.retention_period_months || 12,
          disposalMethod: r.disposal_method || r.disposal_action || "Secure Erasure"
        })),
        sec7Rights: [
          "Withdraw consent at any time, as easily as you gave it. Processing done before withdrawal remains lawful.",
          "Get a summary of the personal data we hold, how we have processed it, and with whom we have shared it.",
          "Correct, complete, update, or erase your or your child's personal data.",
          "Raise a grievance with us. We will respond within 15 days, and in any case within 90 days.",
          "Nominate another person under Section 14 to exercise these rights on your passing away or becoming incapacitated."
        ],
        sec8And9RightsAndDpbi: `Use the User Privacy Center (My Privacy) page on the portal to withdraw consent, download data, correct details, or raise a request, or contact ${dpoContact}. If you are not satisfied with our response, you may complain to the Data Protection Board of India.`,
        sec10Safeguards: {
          controls: scopedSafeguards.map((s) => ({
            safeguardId: s.safeguard_id,
            title: s.safeguard_title,
            type: s.control_type,
            status: s.implementation_status
          })),
          rbac: scopedAccess.map((a) => ({
            role: a.role_name,
            permission: a.access_permission || a.permission_level || "RBAC"
          }))
        },
        sec11Changes: `Current Version: ${versionTag} (effective ${effectiveDate}). If we change this notice in a way that affects how your data is used, we will show the new version and ask for fresh consent where needed.`
      },
      partB: {
        title: `Part B – ${hasMinors ? "Parental consent form (Section 6 & Section 9 VPC)" : "Unbundled consent form (Section 6)"}`,
        step1AboutUser: [
          { field: "Your full name", entry: "[text]" },
          { field: "Your relationship to the applicant", entry: hasMinors ? "Mother / Father / Lawful guardian" : "Self / Authorized Representative" },
          { field: "Mobile number", entry: "[verified by OTP]" },
          { field: "Email address", entry: "[verified by link or OTP]" },
          ...(hasMinors
            ? [
                { field: "Applicant's full name", entry: "[text]" },
                { field: "Guardianship document (lawful guardians only)", entry: "[upload: court order or other legal document]" }
              ]
            : [])
        ],
        step2Verification: hasMinors
          ? "Upload a government photo ID (masked Aadhaar, PAN card, passport, driving licence or voter ID) or verify via DigiLocker. Staff check it and delete the verification copy as per retention schedule."
          : "Verify Principal identity via OTP / Government Photo ID.",
        step3Declarations: {
          required: [
            `I have read and understood the Privacy Notice (version ${versionTag}) in the language of my choice.`,
            ...(hasMinors
              ? ["I am at least 18 years old, and I am the parent / lawful guardian of the applicant named above. The information I give will be true and complete."]
              : []),
            ...requiredPurposes.map((p) => ({
              purposeId: p.purpose_id,
              purposeCode: p.purpose_code,
              label: `Consent to process (${p.purpose_code}): I consent to ${fiduciaryName} processing personal data for ${cleanDesc(p.purpose_description)}.`,
              mandatory: true
            }))
          ],
          optional: optionalPurposes.map((p) => ({
            purposeId: p.purpose_id,
            purposeCode: p.purpose_code,
            label: `${p.purpose_code}: ${cleanDesc(p.purpose_description)}`,
            mandatory: false
          }))
        },
        step4Confirmation: {
          actions: ["Give consent and continue", "Do not consent"],
          note: "To give your consent, enter the one-time password sent to your mobile number. If you choose 'Do not consent', no data will be saved and the application will not proceed."
        }
      }
    };
  }
}

module.exports = new NoticeService();

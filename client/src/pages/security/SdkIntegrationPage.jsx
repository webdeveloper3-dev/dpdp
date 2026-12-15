import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { useToast } from "../../components/ui/Toast";
import Drawer from "../../components/ui/Drawer";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { Plus, Search, Pencil, Trash2, Building2, Languages, CheckSquare, UserCheck, Clock, Lock, AlertTriangle, Code2, ArrowRight } from "lucide-react";

export default function IntegrationPlaybookTab({ tenantId, client }) {
  const [lang, setLang] = useState("nodejs");

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="bg-[#111827] p-3 border border-[#253349]">
        <h2 className="text-xs font-bold text-white uppercase tracking-wider">How to Integrate this DPDP Engine into Existing & Ongoing Projects</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">Plug this microservice into any client web, mobile, SaaS, or ERP project in 3 steps without rewriting business logic.</p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="p-3 bg-[#111827] border border-[#253349]">
          <div className="mono-font text-sky-400 font-bold text-[10px]">STEP 1: DATABASE</div>
          <strong className="text-white mt-1 block">Add Blind Index Column</strong>
          <p className="text-[11px] text-slate-400 mt-0.5">ALTER TABLE users ADD COLUMN phone_blind_idx VARCHAR(64);</p>
        </div>
        <div className="p-3 bg-[#111827] border border-[#253349]">
          <div className="mono-font text-sky-400 font-bold text-[10px]">STEP 2: BACKEND</div>
          <strong className="text-white mt-1 block">Mount dpdpConsentGuard</strong>
          <p className="text-[11px] text-slate-400 mt-0.5">Wraps API routes to block unconsented access with HTTP 403.</p>
        </div>
        <div className="p-3 bg-[#111827] border border-[#253349]">
          <div className="mono-font text-sky-400 font-bold text-[10px]">STEP 3: FRONTEND</div>
          <strong className="text-white mt-1 block">Drop Consent Modal</strong>
          <p className="text-[11px] text-slate-400 mt-0.5">Shows unbundled checkboxes in 22 languages and issues receipts.</p>
        </div>
      </div>

      <div className="flex space-x-1 border-b border-[#253349] pb-1">
        {['nodejs', 'react', 'python', 'flutter'].map(l => (
          <button key={l} onClick={()=>setLang(l)} className={`px-3 py-1 text-xs font-semibold uppercase ${lang === l ? 'bg-sky-500 text-slate-950' : 'bg-[#111827] text-slate-400'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="bg-[#111827] border border-[#253349] p-3 text-xs mono-font">
        {lang === "nodejs" && (
          <pre className="text-sky-400 leading-relaxed overflow-x-auto">
{`// 1. Install SDK in client project:
npm install @company/dpdp-engine

// 2. Mount in existing Express / NestJS backend (3 lines of code!):
const { dpdpConsentGuard, dpdpMasking } = require("@company/dpdp-engine");

// Wrap any sensitive data route:
app.get(
  "/api/user/profile/:userId",
  dpdpConsentGuard({ tenantId: "${tenantId}", purposeCode: "CORE_SERVICE" }),
  async (req, res) => {
const user = await getUser(req.params.userId);
// Dynamic Masking for non-supervisory staff:
if (!req.user.isAdmin) {
  user.aadhaar = dpdpMasking.maskAadhaar(user.aadhaar);
  user.mobile = dpdpMasking.maskMobile(user.mobile);
}
return res.json(user);
  }
);`}
          </pre>
        )}

        {lang === "react" && (
          <pre className="text-sky-400 leading-relaxed overflow-x-auto">
{`// Mount Unbundled Consent Modal into ongoing React/Next.js Web App:
import { DPDPConsentModal } from "@company/dpdp-react";

export function SignupPage() {
  return (
<DPDPConsentModal
  tenantId="${tenantId}"
  apiKey="${client.api_key}"
  language="hi" // English + 22 Scheduled Indian Languages
  onConsentGranted={(receipt) => console.log("SHA-256 Receipt:", receipt.signatureHash)}
/>
  );`}
          </pre>
        )}

        {lang === "python" && (
          <pre className="text-sky-400 leading-relaxed overflow-x-auto">
{`# Python FastAPI / Django Middleware:
from dpdp_engine import DPDPGuard, DPDPMasker

@app.get("/api/user/profile")
@DPDPGuard(tenant_id="${tenantId}", purpose="CORE_SERVICE")
async def get_profile(user_id: str):
user = await fetch_user(user_id)
return DPDPMasker.mask_sensitive(user)`}
          </pre>
        )}

        {lang === "flutter" && (
          <pre className="text-sky-400 leading-relaxed overflow-x-auto">
{`// Flutter Mobile Client App:
DPDPConsentWidget(
  tenantId: "${tenantId}",
  onConsentRecorded: (receipt) => print("Consent Hash: \${receipt.signature}"),
);`}
          </pre>
        )}
      </div>
    </div>
  );
}

import React, { useState } from "react";
import { ShieldCheck, Lock, Scale } from "lucide-react";
import { API_BASE } from "../../config";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

export default function LoginPage({ onLoginSuccess }) {
  const [identifier, setIdentifier] = useState("superAdmin");
  const [password, setPassword] = useState("Admin@123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/dpdp/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Invalid credentials");
      } else {
        onLoginSuccess(data.token, data.user);
      }
    } catch (_) {
      setError("Cannot reach DPDP Engine server (:5000).");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-canvas bg-ledger-texture flex items-center justify-center p-4 overflow-hidden">
      {/* Subtle low-opacity institutional watermark */}
      <Scale
        aria-hidden="true"
        className="pointer-events-none select-none fixed -right-12 -bottom-12 w-96 h-96 text-brand opacity-[0.045]"
        strokeWidth={1}
      />

      <div className="relative w-full max-w-md bg-surface border border-hairline border-t-4 border-t-brand rounded p-6 sm:p-7 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-sm bg-brand text-white flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-ink-primary tracking-tight">ASCII Privacy Engine</h1>
            <p className="text-xs text-ink-muted">DPDP Act 2023 • Statutory Compliance Registry</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-sm bg-[#FAE8E8] border border-[#E6B0B0] text-xs font-medium text-[#8F1D1D] dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="User ID or Email"
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="superAdmin or admin@dpdp.local"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <Button type="submit" size="md" loading={loading} className="w-full">
            <Lock className="w-4 h-4" strokeWidth={1.75} />
            <span>Sign In to Registry</span>
          </Button>
        </form>

        <div className="pt-4 border-t border-hairline text-xs text-ink-muted flex items-center justify-between gap-2">
          <span>Default Super Admin</span>
          <span className="font-mono text-ink-secondary">superAdmin / Admin@123</span>
        </div>
      </div>
    </div>
  );
}

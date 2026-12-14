import * as React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Building2, 
  Key, 
  Loader2, 
  LogIn, 
  AlertCircle, 
  ShieldCheck, 
  Globe, 
  Eye, 
  EyeOff,
  ArrowRight
} from "lucide-react";
import toast from "react-hot-toast";
import { usePortalAuthStore } from "@/store/usePortalAuthStore";
import PinChangeDialog from "./Auth/PinChangeDialog";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

export default function PropertyLogin() {
  const jurisdictionName = "Gelan Sub City";

  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPinChange, setShowPinChange] = useState(false);
  const [loginToken, setLoginToken] = useState<string | null>(null);

  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/property-portal/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ username: username.trim(), pin: pin.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid Property Code or Security PIN");
      }

      // Store full identity context
      const { token, message, ...context } = data;
      usePortalAuthStore.getState().setAuth(token, context);
      
      localStorage.setItem('propertyToken', token);
      if (data.property) {
        localStorage.setItem('propertyData', JSON.stringify(data.property));
      }

      if (data.requires_pin_change) {
        setLoginToken(token);
        setShowPinChange(true);
      } else {
        toast.success(`Welcome to Property Portal: ${username}`);
        const dt = data.dashboard_type || data.category || 'residential';
        navigate(`/la/property-portal/${dt}`);
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePinChangeComplete = () => {
    setShowPinChange(false);
    toast.success("Security PIN changed successfully");
    navigate("/la/property-portal/dashboard");
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#12131a] font-sans">
      {/* ── 1. EXECUTIVE TOP HEADER BAR ── */}
      <header className="shrink-0 bg-[#12131a] border-b border-[#2b2d42]">
        <div className="px-6 h-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe size={11} className="text-app-muted" />
            <span className="text-[9px] font-bold text-app-muted tracking-[0.2em] uppercase">
              {jurisdictionName} Administration — Cadastre &amp; Land Registry Management
            </span>
          </div>
          <span className="text-[9px] text-app-muted font-bold uppercase tracking-wider hidden sm:block">
            Property Portal
          </span>
        </div>
        {/* Subtle Dark Border Hairline */}
        <div className="h-[2px] w-full bg-[#2b2d42]" />
      </header>

      {/* ── 2. MAIN BODY WITH ARCHITECTURAL HERO BACKGROUND & FLOATING CARD ── */}
      <main className="flex-1 relative flex items-center justify-center px-4 min-h-0">
        {/* Architectural Background */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url("/property_portal_hero.png")` }}
        />
        {/* Dark Slate Executive Tint */}
        <div
          className="absolute inset-0"
          style={{ background: "rgba(18, 19, 26, 0.85)", backdropFilter: "blur(3px)" }}
        />

        {/* Subtle Geometric Matrix Pattern */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage: "linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* ── FLOATING SOVEREIGN CARD ── */}
        <div
          className="relative z-10 w-full rounded-none border border-app-muted/40 bg-white shadow-2xl"
          style={{
            maxWidth: "420px",
            boxShadow: "0 25px 60px rgba(0, 0, 0, 0.55), 0 4px 20px rgba(0, 0, 0, 0.3)",
          }}
        >
          {/* Card Top Dark Charcoal Hairline */}
          <div className="h-1.5 w-full bg-[#12131a]" />

          <div className="px-7 pt-7 pb-7 space-y-4">
            {/* Logo + Organization Brand */}
            <div className="flex flex-col items-center text-center">
              <img
                src="/gelan_logo.png"
                alt={`${jurisdictionName} Seal`}
                className="w-14 h-14 object-contain mb-2"
                style={{ filter: "drop-shadow(0 3px 10px rgba(18, 19, 26, 0.25))" }}
              />
              <p className="text-[16px] font-black text-app-dark tracking-wider uppercase leading-tight">
                {jurisdictionName} Property Portal
              </p>
              <p className="text-[9.5px] font-bold text-app-muted tracking-[0.18em] uppercase mt-0.5">
                Land Administration &amp; Cadastre Bureau
              </p>

              {/* Subtitle Divider */}
              <div className="flex items-center gap-2 mt-3">
                <div className="h-[1px] w-10 bg-app-muted/30" />
                <span className="text-[8.5px] font-black tracking-[0.2em] uppercase text-app-dark">
                  Stakeholder Access Console
                </span>
                <div className="h-[1px] w-10 bg-app-muted/30" />
              </div>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="p-2.5 bg-red-50 border-l-[3px] border-red-500 text-red-700 flex items-center gap-2 text-[11px] font-bold">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4 pt-1">
              {/* Property Code */}
              <div>
                <label className="block text-[9px] font-black text-app-muted uppercase tracking-widest mb-1 text-left">
                  Property Cadastre Code / Application ID
                </label>
                <div className="relative">
                  <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. GLN-01-002-000026 or APP-000026"
                    className="w-full pl-9 pr-3 py-2 bg-white text-app-dark font-mono font-bold text-[12px] border border-app-muted/50 focus:border-[#12131a] outline-none rounded-none placeholder:text-app-muted/50 transition-colors"
                  />
                </div>
              </div>

              {/* Secure PIN */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[9px] font-black text-app-muted uppercase tracking-widest text-left">
                    6-Digit Security PIN
                  </label>
                  <span className="text-[8px] text-app-muted font-bold uppercase">Issued on ID Card</span>
                </div>
                <div className="relative">
                  <Key size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" />
                  <input
                    type={showPin ? "text" : "password"}
                    required
                    maxLength={10}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••••"
                    className="w-full pl-9 pr-9 py-2 bg-white text-app-dark font-mono font-bold text-[13px] tracking-widest border border-app-muted/50 focus:border-[#12131a] outline-none rounded-none placeholder:text-app-muted/50 transition-colors"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted hover:text-app-dark transition-colors cursor-pointer"
                  >
                    {showPin ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {/* Sign In Action (Dark Executive Solid Button) */}
              <button
                type="submit"
                disabled={isLoading || !username || !pin}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-[11.5px] font-black uppercase tracking-widest text-white bg-[#12131a] hover:bg-[#2b2d42] border border-[#12131a] rounded-none transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-3"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Authenticating Access...</span>
                  </>
                ) : (
                  <>
                    <LogIn size={14} />
                    <span>Sign In to Property Portal</span>
                    <ArrowRight size={13} />
                  </>
                )}
              </button>
            </form>

            {/* Official Security Notice */}
            <div className="pt-3 border-t border-[#edf2f4] flex items-start gap-2 text-[9.5px] text-app-dark leading-relaxed text-left">
              <ShieldCheck size={14} className="text-app-success shrink-0 mt-0.5" />
              <span>
                Protected municipal land administration portal with cryptographic PKI verification. All access sessions are audited.
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* ── 3. EXECUTIVE FOOTER ── */}
      <footer className="shrink-0 bg-[#12131a] border-t border-[#2b2d42]">
        <div className="px-6 h-8 flex items-center justify-between text-[9px] text-app-muted">
          <span>
            © {new Date().getFullYear()} {jurisdictionName} Land Administration Bureau &nbsp;·&nbsp; Cadastre &amp; Title Verification System
          </span>
          <button
            onClick={() => navigate("/la/dashboard")}
            className="text-app-muted hover:text-white transition-colors font-bold uppercase tracking-wider cursor-pointer"
          >
            ← Admin Dashboard
          </button>
        </div>
      </footer>

      {/* PIN Change Dialog (with correct props) */}
      {showPinChange && loginToken && (
        <PinChangeDialog
          token={loginToken}
          onComplete={handlePinChangeComplete}
          onCancel={() => setShowPinChange(false)}
        />
      )}
    </div>
  );
}

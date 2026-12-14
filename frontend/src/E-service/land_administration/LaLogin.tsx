import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { Eye, EyeOff, Lock, Mail, LogIn, Globe } from "lucide-react";
import { useState } from "react";
import { authApi } from "../../api/auth";
import { useAuthStore } from "../../store/useAuthStore";
import { useSystemRoot } from "../../hooks/useSystemSettings";

type LoginForm = { email: string; password: string };

const LaLogin = () => {
  const { data: systemRoot } = useSystemRoot();
  const jurisdictionName = systemRoot?.name || "FDRE NATIONAL CADASTRE";
  const navigate = useNavigate();
  const setToken  = useAuthStore((s) => s.setToken);
  const [showPwd, setShowPwd] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>();

  const loginMutation = useMutation({
    mutationFn: (data: LoginForm) => authApi.login(data.email, data.password),
    onSuccess: (data) => {
      // Block non-superadmin users from accessing the admin dashboard
      if (data.user?.role !== 'superadmin') {
        toast.error("Access denied. This portal is for administrators only.");
        return;
      }
      setToken(data.token);
      toast.success("Authentication successful");
      navigate("/la/dashboard");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Invalid credentials. Please try again.");
    },
  });

  return (
    <div className="h-screen flex flex-col overflow-hidden font-sans">

      {/* ── Header ── */}
      <header className="shrink-0 bg-[#0d2137]">
        {/* Single text row */}
        <div className="px-6 h-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe size={11} className="text-[#4a7aaa]" />
            <span className="text-[9.5px] font-bold text-[#4a7aaa] tracking-[0.2em] uppercase">
              Federal Democratic Republic of Ethiopia — Official National Portal
            </span>
          </div>
          <span className="text-[9.5px] text-[#FCDD09] font-medium hidden sm:block tracking-wide">
            Federal Land Administration & Cadastre Authority
          </span>
        </div>
        {/* Ethiopian flag stripe */}
        <div className="flex h-[3px]">
          <div className="flex-1" style={{ background: "#078930" }} />
          <div className="flex-1" style={{ background: "#FCDD09" }} />
          <div className="flex-1" style={{ background: "#DA121A" }} />
        </div>
      </header>

      {/* ── Main — fills remaining height ── */}
      <main className="flex-1 relative flex items-center justify-center px-4 min-h-0">

        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url("/login_bg.png")` }}
        />
        <div
          className="absolute inset-0"
          style={{ background: "rgba(215,228,242,0.38)" }}
        />

        {/* Dot pattern — top left */}
        <div
          className="absolute top-0 left-0 w-44 h-44 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(26,86,219,0.18) 1.5px, transparent 1.5px)",
            backgroundSize: "14px 14px",
          }}
        />
        {/* Wave lines — top right */}
        <svg
          className="absolute top-0 right-0 w-52 h-52 pointer-events-none"
          viewBox="0 0 200 200" fill="none" style={{ opacity: 0.22 }}
        >
          <path d="M200 0 Q155 55 200 110"   stroke="#1a56db" strokeWidth="1.5" fill="none"/>
          <path d="M200 20 Q145 75 200 130"  stroke="#1a56db" strokeWidth="1.5" fill="none"/>
          <path d="M200 40 Q135 95 200 150"  stroke="#1a56db" strokeWidth="1.5" fill="none"/>
          <path d="M200 60 Q125 115 200 170" stroke="#1a56db" strokeWidth="1.5" fill="none"/>
        </svg>
        {/* Dot pattern — bottom right */}
        <div
          className="absolute bottom-0 right-0 w-44 h-44 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(26,86,219,0.18) 1.5px, transparent 1.5px)",
            backgroundSize: "14px 14px",
          }}
        />

        {/* ── Floating card (Sharp Rectangular rounded-none) ── */}
        <div
          className="relative z-10 w-full rounded-none"
          style={{
            maxWidth: "400px",
            background: "rgba(255,255,255,0.98)",
            border: "1px solid rgba(255,255,255,0.85)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.14), 0 4px 16px rgba(0,0,0,0.08)",
            backdropFilter: "blur(16px)",
          }}
        >
          <div className="px-8 pt-7 pb-6">

            {/* Logo + org identity */}
            <div className="flex flex-col items-center mb-4">
              <img
                src="/logo.png"
                alt="Country Portal Emblem"
                className="w-[60px] h-[60px] object-contain mb-2.5"
              />
              <p className="text-[15px] font-black text-[#0d2137] tracking-wider text-center uppercase leading-tight font-display">
                {jurisdictionName}
              </p>
              <p className="text-[10px] font-bold text-[#0d2137] tracking-[0.18em] uppercase mt-0.5 text-center">
                Federal Land Administration & Cadastre
              </p>
              {/* Flag-colored portal label */}
              <div className="flex items-center gap-1.5 mt-2">
                <div className="h-[2px] w-6" style={{ background: "#078930" }} />
                <div className="h-[2px] w-1.5" style={{ background: "#FCDD09" }} />
                <span className="text-[8.5px] font-bold tracking-[0.2em] uppercase text-[#0d2137]">
                  National Registration Portal
                </span>
                <div className="h-[2px] w-1.5" style={{ background: "#FCDD09" }} />
                <div className="h-[2px] w-6" style={{ background: "#DA121A" }} />
              </div>
            </div>

            {/* Welcome */}
            <div className="text-center mb-5">
              <h1 className="text-[17px] font-bold text-[#0d2137]">Portal Authentication</h1>
              <p className="text-[12px] text-[#64748b] mt-0.5">
                Sign in with authorized administrative credentials
              </p>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit((d) => loginMutation.mutate(d))}
              className="space-y-3"
            >
              {/* Email */}
              <div>
                <div className="relative">
                  <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  <input
                    type="email"
                    placeholder="Email Address"
                    autoComplete="email"
                    {...register("email", { required: "Email is required" })}
                    className={`w-full pl-10 pr-4 py-2 text-[13px] bg-white outline-none transition-all rounded-none
                      focus:border-[#0d2137] focus:ring-1 focus:ring-[#0d2137]
                      ${errors.email ? "border border-red-400" : "border border-[#e2e8f0] hover:border-[#94a3b8]"}`}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-[10.5px] mt-1 font-medium pl-1">{errors.email.message}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="relative">
                  <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  <input
                    type={showPwd ? "text" : "password"}
                    placeholder="Password"
                    autoComplete="current-password"
                    {...register("password", { required: "Password is required" })}
                    className={`w-full pl-10 pr-10 py-2 text-[13px] bg-white outline-none transition-all rounded-none
                      focus:border-[#0d2137] focus:ring-1 focus:ring-[#0d2137]
                      ${errors.password ? "border border-red-400" : "border border-[#e2e8f0] hover:border-[#94a3b8]"}`}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#475569] transition-colors"
                  >
                    {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-[10.5px] mt-1 font-medium pl-1">{errors.password.message}</p>
                )}
              </div>

              {/* Sign In button (Sharp Rectangular) */}
              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-[13px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed rounded-none cursor-pointer"
                style={{
                  background: "#0d2137",
                  border: "1px solid #0d2137",
                  boxShadow: "0 2px 8px rgba(13,33,55,0.2)",
                }}
                onMouseEnter={(e) => { if (!loginMutation.isPending) (e.currentTarget.style.background = "#1a3a5c"); }}
                onMouseLeave={(e) => { if (!loginMutation.isPending) (e.currentTarget.style.background = "#0d2137"); }}
              >
                {loginMutation.isPending ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Authenticating...
                  </>
                ) : (
                  <><LogIn size={14} /> Sign In</>
                )}
              </button>
            </form>

            {/* Security notice */}
            <div
              className="mt-3.5 flex items-start gap-2.5 px-3.5 py-2 rounded-none"
              style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
            >
              <p className="text-[10.5px] text-[#475569] leading-relaxed">
                This is an official government system.{" "}
                <span className="font-semibold text-[#0d2137]">Unauthorized access is strictly prohibited.</span>
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="shrink-0 bg-[#f1f5f9] border-t border-[#dde3ea]">
        <div className="px-6 h-8 flex items-center justify-center">
          <p className="text-[10px] text-[#94a3b8] text-center">
            © {new Date().getFullYear()} Municipal Land Administration System &nbsp;·&nbsp;
            Federal Democratic Republic of Ethiopia &nbsp;·&nbsp;
            For support: support@municipal.gov.et
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LaLogin;

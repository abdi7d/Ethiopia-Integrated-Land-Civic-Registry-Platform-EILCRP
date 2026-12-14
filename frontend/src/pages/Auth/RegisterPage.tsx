import { useForm } from "react-hook-form";
import { Link, Navigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { usePublicRegisterMutation } from "../../hooks/public/usePublicAuth";
import { usePublicAuthStore } from "../../store/usePublicAuthStore";
import type { AxiosError } from "axios";

interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

interface ApiValidationError {
  message: string;
  errors?: Record<string, string[]>;
}

const RegisterPage = () => {
  const { isAuthenticated } = usePublicAuthStore();
  const registerMutation = usePublicRegisterMutation();
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { register, handleSubmit, watch, formState: { errors }, setError } =
    useForm<RegisterFormValues>();

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const onSubmit = (values: RegisterFormValues) => {
    registerMutation.mutate(values, {
      onError: (err) => {
        const axiosError = err as AxiosError<ApiValidationError>;
        const apiErrors = axiosError.response?.data?.errors;
        if (apiErrors) {
          (Object.keys(apiErrors) as Array<keyof RegisterFormValues>).forEach((field) => {
            setError(field, { message: apiErrors[field][0] });
          });
        } else {
          setError("root", {
            message: axiosError.response?.data?.message ?? "Registration failed. Please try again.",
          });
        }
      },
    });
  };

  return (
    <div className="min-h-screen flex" style={{ background: "#f5f7fa" }}>

      {/* ── Left decorative panel ── */}
      <div
        className="hidden lg:flex flex-col justify-between w-[42%] p-14 relative overflow-hidden"
        style={{ background: "linear-gradient(150deg, #0d2137 0%, #0f3460 100%)" }}
      >
        {/* Subtle grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Top */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <img src="/gelan_logo.png" alt="Gelan" className="w-10 h-10 object-contain opacity-90" />
            <div>
              <p className="text-white font-black text-[13px] tracking-widest uppercase">Gelan Subcity</p>
              <p className="text-white/40 text-[9px] tracking-[0.2em] uppercase font-medium mt-0.5">City Administration</p>
            </div>
          </div>

          <h2 className="text-white text-[32px] font-black leading-[1.15] mb-4">
            Join the Gelan<br />Citizen Portal.
          </h2>
          <p className="text-white/50 text-[13px] leading-relaxed">
            Create your official citizen account and get access to all city services, real-time application tracking, and government notifications.
          </p>
        </div>

        {/* Bottom */}
        <div className="relative z-10">
          <div className="flex gap-1 mb-6">
            <div className="h-[2px] flex-1 rounded-full" style={{ background: "#078930" }} />
            <div className="h-[2px] flex-1 rounded-full" style={{ background: "#FCDD09" }} />
            <div className="h-[2px] flex-1 rounded-full" style={{ background: "#DA121A" }} />
          </div>
          <p className="text-white/30 text-[10px] tracking-widest uppercase font-medium">
            Federal Democratic Republic of Ethiopia
          </p>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-[380px]">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <img src="/gelan_logo.png" alt="Gelan" className="w-9 h-9 object-contain" />
            <div>
              <p className="text-[#0d2137] font-black text-[13px] tracking-widest uppercase">Gelan Subcity</p>
              <p className="text-slate-400 text-[9px] tracking-[0.2em] uppercase font-medium">City Administration</p>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-[#0d2137] transition-colors mb-5"
            >
              <ArrowLeft size={13} />
              Back to Home
            </Link>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Citizen Portal</p>
            <h1 className="text-[26px] font-black text-[#0d2137] leading-tight">Create account</h1>
            <p className="text-[13px] text-slate-500 mt-1.5">
              Already registered?{" "}
              <Link to="/login" className="font-bold text-[#0d2137] hover:underline">
                Sign in here
              </Link>
            </p>
          </div>

          {/* Root error */}
          {errors.root && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200">
              <p className="text-[12px] text-red-700 font-medium">{errors.root.message}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>

            {/* Full Name */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Full Name
              </label>
              <div className="relative">
                <User size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. Abebe Bikila"
                  autoComplete="name"
                  className={`w-full pl-11 pr-4 py-3.5 text-[13.5px] bg-white rounded-xl outline-none transition-all
                    ${errors.name
                      ? "border-2 border-red-400"
                      : "border border-slate-200 hover:border-slate-300 focus:border-[#0d2137] focus:ring-4 focus:ring-[#0d2137]/[0.06]"
                    }`}
                  {...register("name", {
                    required: "Full name is required.",
                    maxLength: { value: 255, message: "Name is too long." },
                  })}
                />
              </div>
              {errors.name && (
                <p className="text-red-500 text-[11px] mt-1.5 font-medium">{errors.name.message}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  className={`w-full pl-11 pr-4 py-3.5 text-[13.5px] bg-white rounded-xl outline-none transition-all
                    ${errors.email
                      ? "border-2 border-red-400"
                      : "border border-slate-200 hover:border-slate-300 focus:border-[#0d2137] focus:ring-4 focus:ring-[#0d2137]/[0.06]"
                    }`}
                  {...register("email", {
                    required: "Email is required.",
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email." },
                  })}
                />
              </div>
              {errors.email && (
                <p className="text-red-500 text-[11px] mt-1.5 font-medium">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPwd ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  className={`w-full pl-11 pr-11 py-3.5 text-[13.5px] bg-white rounded-xl outline-none transition-all
                    ${errors.password
                      ? "border-2 border-red-400"
                      : "border border-slate-200 hover:border-slate-300 focus:border-[#0d2137] focus:ring-4 focus:ring-[#0d2137]/[0.06]"
                    }`}
                  {...register("password", {
                    required: "Password is required.",
                    minLength: { value: 8, message: "Password must be at least 8 characters." },
                  })}
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-[11px] mt-1.5 font-medium">{errors.password.message}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showConfirm ? "text" : "password"}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  className={`w-full pl-11 pr-11 py-3.5 text-[13.5px] bg-white rounded-xl outline-none transition-all
                    ${errors.password_confirmation
                      ? "border-2 border-red-400"
                      : "border border-slate-200 hover:border-slate-300 focus:border-[#0d2137] focus:ring-4 focus:ring-[#0d2137]/[0.06]"
                    }`}
                  {...register("password_confirmation", {
                    required: "Please confirm your password.",
                    validate: (v) => v === watch("password") || "Passwords do not match.",
                  })}
                />
                <button type="button" tabIndex={-1} onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password_confirmation && (
                <p className="text-red-500 text-[11px] mt-1.5 font-medium">{errors.password_confirmation.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl text-[13.5px] font-bold text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              style={{ background: "#0d2137", boxShadow: "0 4px 20px rgba(13,33,55,0.22)" }}
              onMouseEnter={(e) => { if (!registerMutation.isPending) (e.currentTarget.style.background = "#1a3a5c"); }}
              onMouseLeave={(e) => { if (!registerMutation.isPending) (e.currentTarget.style.background = "#0d2137"); }}
            >
              {registerMutation.isPending ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating account...
                </>
              ) : (
                <>Create Account <ArrowRight size={15} /></>
              )}
            </button>
          </form>

          {/* Footer note */}
          <p className="mt-8 text-center text-[11px] text-slate-400 leading-relaxed">
            Official portal of Gelan City Administration.<br />
            Protected under Ethiopian data privacy law.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;

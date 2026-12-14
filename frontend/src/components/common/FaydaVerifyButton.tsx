import React, { useState } from 'react';
import { Sparkles, CheckCircle2, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export interface FaydaVerifiedClaims {
  status: string;
  fayda_fin: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  first_name_am?: string;
  middle_name_am?: string;
  last_name_am?: string;
  gender: string;
  dob: string;
  phone: string;
  mothers_name?: string;
  residence_address?: string;
  verified_at?: string;
  provider?: string;
}

interface FaydaVerifyButtonProps {
  faydaFin: string;
  onVerified: (claims: FaydaVerifiedClaims) => void;
  disabled?: boolean;
  className?: string;
}

export const FaydaVerifyButton: React.FC<FaydaVerifyButtonProps> = ({
  faydaFin,
  onVerified,
  disabled = false,
  className = '',
}) => {
  const [loading, setLoading] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verifiedName, setVerifiedName] = useState<string>('');

  const handleVerify = async () => {
    if (!faydaFin || faydaFin.trim().length < 5) {
      toast.error('Please enter a valid Fayda FIN or National ID number first');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/fayda/verify-direct', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ fayda_fin: faydaFin.trim() }),
      });

      const resData = await response.json();

      if (!response.ok || !resData.data) {
        throw new Error(resData.message || 'Fayda National ID verification failed');
      }

      const claims: FaydaVerifiedClaims = resData.data;
      setIsVerified(true);
      setVerifiedName(`${claims.first_name} ${claims.middle_name} ${claims.last_name}`);
      onVerified(claims);

      toast.success(`✓ Fayda ID Verified! Auto-filled: ${claims.first_name} ${claims.middle_name} ${claims.last_name}`, {
        duration: 5000,
        style: {
          background: '#12131a',
          color: '#ffffff',
          borderRadius: '0px',
          borderLeft: '4px solid #059669',
        },
      });
    } catch (err: any) {
      toast.error(err.message || 'Unable to connect to Fayda eKYC verification server');
    } finally {
      setLoading(false);
    }
  };

  if (isVerified) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-app-success font-medium text-xs rounded-none">
        <CheckCircle2 className="w-4 h-4 text-app-success shrink-0" />
        <span className="font-semibold">✓ Fayda Verified: {verifiedName}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleVerify}
      disabled={disabled || loading || !faydaFin}
      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-[#12131a] hover:bg-[#2b2d42] text-white font-semibold text-xs transition-colors rounded-none disabled:opacity-50 disabled:cursor-not-allowed shadow-sm border border-slate-700 ${className}`}
      title="Verify Fayda FIN via National ID eKYC"
    >
      {loading ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
          <span>Verifying Fayda eKYC...</span>
        </>
      ) : (
        <>
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Verify & Auto-Fill from Fayda</span>
        </>
      )}
    </button>
  );
};

export default FaydaVerifyButton;

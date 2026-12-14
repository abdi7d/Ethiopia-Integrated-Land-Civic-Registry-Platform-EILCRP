import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export const FaydaCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');

    if (!code) {
      setStatus('error');
      setErrorMessage('No authorization code provided in Fayda callback response');
      return;
    }

    const processCallback = async () => {
      try {
        const response = await fetch('/api/fayda/callback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({ code, state }),
        });

        const resData = await response.json();

        if (!response.ok || !resData.data) {
          throw new Error(resData.message || 'Fayda OIDC token exchange failed');
        }

        const claims = resData.data;

        // Store claims for auto-fill in property form
        sessionStorage.setItem('fayda_verified_claims', JSON.stringify(claims));
        setStatus('success');

        toast.success(`✓ Authenticated via Fayda! Welcome ${claims.first_name} ${claims.last_name}`, {
          duration: 5000,
          style: {
            background: '#12131a',
            color: '#ffffff',
            borderRadius: '0px',
            borderLeft: '4px solid #059669',
          },
        });

        // Redirect back to original return page or property form
        setTimeout(() => {
          const returnUrl = sessionStorage.getItem('fayda_return_url') || '/la/properties/new';
          sessionStorage.removeItem('fayda_return_url');
          navigate(returnUrl, { replace: true });
        }, 1500);
      } catch (err: any) {
        setStatus('error');
        setErrorMessage(err.message || 'Fayda eKYC verification failed');
      }
    };

    processCallback();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen bg-[#12131a] text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#2b2d42] border border-[#8d99ae]/30 p-8 rounded-none shadow-2xl text-center space-y-6">
        <div className="w-16 h-16 bg-[#ef233c]/10 border border-[#ef233c]/30 rounded-none flex items-center justify-center mx-auto text-[#C1121F]">
          <ShieldCheck className="w-8 h-8 text-emerald-400" />
        </div>

        <div>
          <h2 className="text-xl font-bold uppercase tracking-wider text-white">
            National ID (Fayda eSignet)
          </h2>
          <p className="text-xs text-[#669BBC] mt-1 font-mono">
            VeriFayda 2.0 OpenID Connect Authentication Protocol
          </p>
        </div>

        {status === 'verifying' && (
          <div className="space-y-3 py-4">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-400 mx-auto" />
            <p className="text-sm text-slate-300 font-medium">
              Exchanging Authorization Code & Verifying eKYC Claims...
            </p>
            <p className="text-xs text-slate-400 font-mono">
              Signing client assertion JWT bearer assertion...
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-3 py-4 bg-emerald-500/10 border border-emerald-500/30 p-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-emerald-400">
              Identity Authenticated & Verified!
            </p>
            <p className="text-xs text-slate-300">
              Redirecting back to property registration form...
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-3 py-4 bg-red-500/10 border border-red-500/30 p-4 text-left">
            <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>OIDC Callback Error</span>
            </div>
            <p className="text-xs text-red-300 font-mono break-words">
              {errorMessage}
            </p>
            <button
              onClick={() => navigate('/la/properties/new')}
              className="w-full mt-2 py-2 bg-[#ef233c] hover:bg-[#d90429] text-white text-xs font-bold uppercase tracking-wider rounded-none transition-colors"
            >
              Return to Registration Form
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FaydaCallbackPage;

import React, { useState } from 'react';
import { ShieldCheck, ExternalLink, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface FaydaOidcConnectButtonProps {
  className?: string;
  label?: string;
}

export const FaydaOidcConnectButton: React.FC<FaydaOidcConnectButtonProps> = ({
  className = '',
  label = 'Authenticate Stakeholder via Fayda eSignet OIDC',
}) => {
  const [loading, setLoading] = useState(false);

  const handleRedirect = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/fayda/auth-url');
      const data = await response.json();

      if (!response.ok || !data.data?.auth_url) {
        throw new Error('Unable to retrieve Fayda OIDC authorization URL');
      }

      // Store current page URL in sessionStorage to return after callback
      sessionStorage.setItem('fayda_return_url', window.location.pathname + window.location.search);

      // Redirect browser to official Fayda eSignet login portal
      window.location.href = data.data.auth_url;
    } catch (err: any) {
      toast.error(err.message || 'Failed to initiate Fayda OIDC redirect');
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleRedirect}
      disabled={loading}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-app-dark hover:bg-app-dark/90 text-white font-bold text-xs uppercase tracking-wider transition-colors rounded-none border border-app-dark shadow-xs cursor-pointer ${className}`}
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-app-success" />
          <span>Redirecting to Fayda eSignet Portal...</span>
        </>
      ) : (
        <>
          <ShieldCheck className="w-4 h-4 text-app-success shrink-0" />
          <span>{label}</span>
          <ExternalLink className="w-3.5 h-3.5 text-app-muted ml-1 shrink-0" />
        </>
      )}
    </button>
  );
};

export default FaydaOidcConnectButton;

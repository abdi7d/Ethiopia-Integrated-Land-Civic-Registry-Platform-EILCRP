import React, { useState } from 'react';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ShieldCheck, Key, ArrowRight, Loader2 } from 'lucide-react';
import apiPortal from '../../../../api-portal';
import { usePortalAuthStore } from '../../../../store/usePortalAuthStore';

interface PinChangeDialogProps {
  token: string;
  onComplete: () => void;
  onCancel: () => void;
}

export default function PinChangeDialog({ token, onComplete, onCancel }: PinChangeDialogProps) {
  const store = usePortalAuthStore();

  const [oldPin,      setOldPin]      = useState('');
  const [newPin,      setNewPin]      = useState('');
  const [confirmPin,  setConfirmPin]  = useState('');
  const [showOld,     setShowOld]     = useState(false);
  const [showNew,     setShowNew]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  const validatePin = (pin: string): string[] => {
    const errs: string[] = [];
    if (pin.length < 6) errs.push('PIN must be at least 6 characters');
    if (pin.length > 8) errs.push('PIN must be at most 8 characters');
    if (!/^[a-zA-Z0-9]+$/.test(pin)) errs.push('PIN must contain only letters and numbers');
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors([]);
    setError(null);

    const pinErrs = validatePin(newPin);
    if (pinErrs.length > 0) { setFieldErrors(pinErrs); return; }
    if (newPin !== confirmPin) { setFieldErrors(['PIN confirmation does not match']); return; }

    setLoading(true);
    try {
      const { data } = await apiPortal.post('/property-portal/change-pin', {
        old_pin: oldPin,
        new_pin: newPin,
        new_pin_confirmation: confirmPin,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const newToken = data.token ?? data.data?.token;
      if (!newToken) throw new Error('No token returned from PIN change');

      const currentContext = {
        property:                store.property,
        primary_member:          store.primary_member,
        category:                store.category,
        category_name:           store.category_name,
        dashboard_type:          store.dashboard_type,
        labels:                  store.labels,
        allowed_membership_types:store.allowed_membership_types,
        requires_pin_change:     false,
      };

      store.setAuth(newToken, currentContext as any);
      onComplete();
    } catch (err: any) {
      const msg = err.response?.data?.message ?? err.message ?? 'Failed to change PIN';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full px-3 py-2.5 bg-[#12131a] text-white font-mono font-bold text-[13px] tracking-wider border border-app-muted/50 focus:border-app-accent outline-none rounded-none placeholder:text-app-muted/50 transition-colors pr-10";

  return (
    <div className="fixed inset-0 bg-[#12131a]/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-[420px] bg-[#2b2d42] border border-app-muted/40 rounded-none shadow-2xl overflow-hidden text-app-dark">
        
        {/* Top Hairline Accent */}
        <div className="h-1.5 w-full bg-app-accent" />

        <div className="p-7 space-y-4">
          {/* Header */}
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-[#12131a] border border-app-muted/30 flex items-center justify-center mb-3">
              <Key size={24} className="text-app-accent" />
            </div>

            <h2 className="text-[17px] font-black text-white uppercase tracking-wider">
              Update Security PIN
            </h2>
            <p className="text-app-muted text-[10px] font-bold uppercase tracking-widest mt-1">
              First-time Login Authentication Required
            </p>
          </div>

          {/* Errors */}
          {error && (
            <div className="p-2.5 bg-red-900/30 border-l-[3px] border-red-500 text-red-300 flex items-center gap-2 text-[11px] font-bold">
              <AlertCircle size={14} className="shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {fieldErrors.length > 0 && (
            <div className="p-2.5 bg-amber-900/30 border-l-[3px] border-amber-500 text-amber-300 text-[11px] font-bold space-y-1">
              {fieldErrors.map((e, i) => (
                <p key={i}>• {e}</p>
              ))}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
            {/* Current PIN */}
            <div>
              <label className="block text-[9px] font-black text-app-muted uppercase tracking-widest mb-1 text-left">
                Current Access PIN (Initial PIN)
              </label>
              <div className="relative">
                <input
                  type={showOld ? 'text' : 'password'}
                  value={oldPin}
                  onChange={e => setOldPin(e.target.value)}
                  placeholder="Enter initial 6-digit PIN"
                  className={inputCls}
                  disabled={loading}
                  required
                />
                <button 
                  type="button" 
                  onClick={() => setShowOld(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted hover:text-white transition-colors cursor-pointer"
                >
                  {showOld ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* New PIN */}
            <div>
              <label className="block text-[9px] font-black text-app-muted uppercase tracking-widest mb-1 text-left">
                New Security PIN (6–8 Characters)
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPin}
                  onChange={e => setNewPin(e.target.value)}
                  placeholder="Enter new 6-8 digit PIN"
                  className={inputCls}
                  disabled={loading}
                  required
                />
                <button 
                  type="button" 
                  onClick={() => setShowNew(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted hover:text-white transition-colors cursor-pointer"
                >
                  {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Confirm PIN */}
            <div>
              <label className="block text-[9px] font-black text-app-muted uppercase tracking-widest mb-1 text-left">
                Confirm New Security PIN
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={e => setConfirmPin(e.target.value)}
                  placeholder="Re-enter new PIN to confirm"
                  className={inputCls}
                  disabled={loading}
                  required
                />
                <button 
                  type="button" 
                  onClick={() => setShowConfirm(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted hover:text-white transition-colors cursor-pointer"
                >
                  {showConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 flex gap-2">
              <button 
                type="button" 
                onClick={onCancel} 
                disabled={loading}
                className="flex-1 py-2.5 bg-transparent border border-app-muted/40 text-app-muted hover:text-white hover:border-white text-[11px] font-black uppercase tracking-wider transition-colors rounded-none cursor-pointer disabled:opacity-40"
              >
                Cancel
              </button>

              <button 
                type="submit" 
                disabled={loading || !oldPin || !newPin || !confirmPin}
                className="flex-1 py-2.5 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-black uppercase tracking-wider transition-colors rounded-none cursor-pointer disabled:opacity-40 flex items-center justify-center gap-1.5 shadow-xs"
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Updating...</span>
                  </>
                ) : (
                  <>
                    <span>Set New PIN</span>
                    <ArrowRight size={13} />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Footer Security Notice */}
          <div className="pt-3 border-t border-app-muted/20 flex items-center justify-between text-[8.5px] text-app-muted">
            <div className="flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-emerald-400" />
              <span className="font-bold uppercase tracking-wider">Encrypted Session</span>
            </div>
            <span className="font-mono">P-PIN v2.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}

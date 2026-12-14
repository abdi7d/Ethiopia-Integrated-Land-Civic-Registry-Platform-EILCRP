import { useEffect } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  isDanger?: boolean;
  isPending?: boolean;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  isDanger = false,
  isPending = false,
}: ConfirmModalProps) {
  // Escape key closes
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
          >
            <div
              className="bg-white w-full max-w-[400px] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div
                    className="w-10 h-10 flex items-center justify-center shrink-0"
                    style={{ background: isDanger ? "#fee2e2" : "#dbeafe" }}
                  >
                    <AlertTriangle
                      size={18}
                      style={{ color: isDanger ? "#dc2626" : "#1d4ed8" }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3
                      id="confirm-modal-title"
                      className="text-[15px] font-bold text-[#0d2137]"
                    >
                      {title}
                    </h3>
                    <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
                      {description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[#f1f5f9]">
                <button
                  onClick={onClose}
                  disabled={isPending}
                  className="px-4 py-2 text-[13px] font-medium text-slate-600 border border-[#e2e8f0] hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={onConfirm}
                  disabled={isPending}
                  aria-label={`${confirmLabel} — ${title}`}
                  className="px-4 py-2 text-[13px] font-semibold text-white flex items-center gap-2 transition-colors disabled:opacity-60"
                  style={{ background: isDanger ? "#dc2626" : "#1a56db" }}
                >
                  {isPending && <Loader2 size={13} className="animate-spin" />}
                  {confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

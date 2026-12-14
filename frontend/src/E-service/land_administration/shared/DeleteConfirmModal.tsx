/**
 * DeleteConfirmModal — government-style delete confirmation dialog.
 * Sharp edges, structured header/body/footer, no rounded corners.
 *
 * Usage:
 *   <DeleteConfirmModal
 *     open={deleteId !== null}
 *     onCancel={() => setDeleteId(null)}
 *     onConfirm={handleDelete}
 *     isPending={deleteMutation.isPending}
 *     resourceName="Construction & Building"
 *     description="All associated services and records linked to this category will be affected."
 *   />
 */

import { motion, AnimatePresence } from "framer-motion";
import { Trash2, RefreshCcw, TriangleAlert } from "lucide-react";

interface DeleteConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  isPending?: boolean;
  /** The name/label of the item being deleted — shown in the body */
  resourceName?: string;
  /** Extra context sentence shown below the resource name */
  description?: string;
}

export function DeleteConfirmModal({
  open,
  onCancel,
  onConfirm,
  isPending = false,
  resourceName,
  description = "All associated records may be affected. This action is permanent and cannot be undone.",
}: DeleteConfirmModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* ── Backdrop ── */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-black/50"
            onClick={onCancel}
          />

          {/* ── Dialog ── */}
          <motion.div
            key="dialog"
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="w-full max-w-[420px] bg-white border border-[#e2e8f0] pointer-events-auto overflow-hidden"
              style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.08)" }}
            >
              {/* ── Red top accent bar ── */}
              <div className="h-[3px] bg-red-600" />

              {/* ── Header ── */}
              <div className="flex items-center gap-4 px-6 py-5 border-b border-[#f1f5f9] bg-[#fef2f2]">
                <div className="w-10 h-10 bg-red-100 border border-red-200 flex items-center justify-center shrink-0">
                  <TriangleAlert size={18} className="text-red-600" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#0d2137] leading-tight">
                    Confirm Deletion
                  </h3>
                  <p className="text-[11px] text-red-600 font-medium mt-0.5">
                    This action is permanent and cannot be undone.
                  </p>
                </div>
              </div>

              {/* ── Body ── */}
              <div className="px-6 py-5 space-y-3">
                {resourceName && (
                  <div className="flex items-start gap-3 p-3 bg-[#f8fafc] border border-[#e2e8f0]">
                    <div className="w-1 h-full min-h-[20px] bg-red-500 shrink-0 self-stretch" />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Item to be deleted
                      </p>
                      <p className="text-[13px] font-semibold text-[#0d2137] mt-0.5">
                        {resourceName}
                      </p>
                    </div>
                  </div>
                )}
                <p className="text-[13px] text-slate-600 leading-relaxed">
                  {description}
                </p>
              </div>

              {/* ── Footer ── */}
              <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#e2e8f0] bg-[#f8fafc]">
                <button
                  onClick={onCancel}
                  disabled={isPending}
                  className="px-5 py-2 text-[12.5px] font-semibold text-slate-700 bg-white border border-[#dde3ea] hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={onConfirm}
                  disabled={isPending}
                  className="flex items-center gap-2 px-5 py-2 text-[12.5px] font-bold text-white bg-red-600 border border-red-700 hover:bg-red-700 active:bg-red-800 transition-colors disabled:opacity-50"
                >
                  {isPending ? (
                    <>
                      <RefreshCcw size={13} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={13} />
                      Delete Permanently
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

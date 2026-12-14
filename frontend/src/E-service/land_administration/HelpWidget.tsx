import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  PhoneCall,
  Mail,
  BookOpen,
  ExternalLink,
  MessageSquareText,
  ChevronRight,
  CircleHelp,
} from "lucide-react";
import { useSidebarStore } from "@/store/useSidebarStore";
import { useSystemRoot } from "../../hooks/useSystemSettings";

const HelpWidget = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { isCollapsed } = useSidebarStore();
  const { data: systemRoot } = useSystemRoot();

  const domain = (systemRoot?.name || "gelan").toLowerCase().replace(/[^a-z0-9]/g, "");
  const supportEmail = `support@${domain}.gov.et`;

  const helpLinks = [
    {
      icon: BookOpen,
      label: "User Manual",
      desc: "Step-by-step system guide",
      href: "#",
      color: "#0d2137",
      bg: "#eef3fb",
    },
    {
      icon: MessageSquareText,
      label: "Submit a Ticket",
      desc: "Report an issue or request",
      href: "#",
      color: "#0d2137",
      bg: "#eef3fb",
    },
    {
      icon: PhoneCall,
      label: "Call Support",
      desc: "+251 11 123 4567",
      href: "tel:+251111234567",
      color: "#0d2137",
      bg: "#eef3fb",
    },
    {
      icon: Mail,
      label: "Email Support",
      desc: supportEmail,
      href: `mailto:${supportEmail}`,
      color: "#0d2137",
      bg: "#eef3fb",
    },
  ];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5" ref={ref}>

      {/* ── Pop-up Panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="w-[280px] bg-white overflow-hidden"
            style={{
              border: "1px solid #e2e8f0",
              boxShadow: "0 16px 48px rgba(0,0,0,0.14), 0 4px 12px rgba(0,0,0,0.07)",
            }}
          >
            {/* Top accent — matches dashboard theme */}
            <div className="h-[3px] bg-[#0d2137]" />

            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#f1f5f9] bg-[#f8fafc]">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 flex items-center justify-center shrink-0"
                  style={{ background: "#0d2137" }}
                >
                  <CircleHelp size={15} className="text-white" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#0d2137] leading-tight">Support Center</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">How can we help you?</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                style={{ borderRadius: "4px" }}
              >
                <X size={13} />
              </button>
            </div>

            {/* Links */}
            <div className="divide-y divide-[#f8fafc]">
              {helpLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="flex items-center gap-3 px-4 py-3 hover:bg-[#f8fafc] transition-colors group"
                  onClick={() => setOpen(false)}
                >
                  <div
                    className="w-8 h-8 flex items-center justify-center shrink-0"
                    style={{ background: item.bg }}
                  >
                    <item.icon size={14} style={{ color: item.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12.5px] font-semibold text-[#1e293b] group-hover:text-[#0d2137] transition-colors leading-tight">
                      {item.label}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">{item.desc}</p>
                  </div>
                  <ChevronRight
                    size={12}
                    className="text-slate-300 group-hover:text-[#0d2137] transition-colors shrink-0"
                  />
                </a>
              ))}
            </div>

            {/* Footer */}
            <div
              className="px-4 py-2.5 border-t border-[#f1f5f9] flex items-center justify-between"
              style={{ background: "#f8fafc" }}
            >
              <p className="text-[10px] text-slate-400">Mon–Fri, 8AM–5PM EAT</p>
              <a
                href="#"
                className="flex items-center gap-1 text-[10px] font-semibold text-[#0d2137] hover:underline"
              >
                All resources <ExternalLink size={9} />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Trigger button ── */}
      <AnimatePresence mode="wait" initial={false}>
        {isCollapsed ? (
          /* Collapsed sidebar → compact square */
          <motion.button
            key="collapsed-btn"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.15 }}
            onClick={() => setOpen((v) => !v)}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            className="w-9 h-9 flex items-center justify-center text-white transition-colors"
            style={{
              background: open ? "#1a3a5c" : "#0d2137",
              boxShadow: "0 4px 14px rgba(13,33,55,0.35)",
            }}
            title="Support Center"
          >
            <AnimatePresence mode="wait" initial={false}>
              {open ? (
                <motion.span key="x"
                  initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.12 }}
                >
                  <X size={15} />
                </motion.span>
              ) : (
                <motion.span key="q"
                  initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.12 }}
                >
                  <CircleHelp size={15} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        ) : (
          /* Expanded sidebar → full label button */
          <motion.button
            key="expanded-btn"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.15 }}
            onClick={() => setOpen((v) => !v)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center gap-2 px-4 py-2 text-[12px] font-bold text-white transition-colors"
            style={{
              background: open ? "#1a3a5c" : "#0d2137",
              boxShadow: "0 4px 14px rgba(13,33,55,0.32)",
            }}
            title="Support Center"
          >
            <AnimatePresence mode="wait" initial={false}>
              {open ? (
                <motion.span key="x"
                  initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.12 }}
                >
                  <X size={14} />
                </motion.span>
              ) : (
                <motion.span key="q"
                  initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.12 }}
                >
                  <CircleHelp size={14} />
                </motion.span>
              )}
            </AnimatePresence>
            Need Help?
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HelpWidget;

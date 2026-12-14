import * as React from "react";
import { 
  ShieldCheck, MapPin, Building, Key, Users, Calendar, 
  Download, FileText, ChevronRight, Activity, Printer, X, Server
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";

interface DashboardProps {
  property: any;
  fetchPropertyData: () => void;
}

export default function InstitutionalDashboard({ property, fetchPropertyData }: DashboardProps) {
  const [showCertModal, setShowCertModal] = React.useState(false);
  const [selectedDoc, setSelectedDoc] = React.useState<any>(null);

  const activeRecords = property?.residency_records || [];
  const jurisdictionName = property?.block?.jurisdiction?.name || "Sub-City";
  
  // Facility managers list
  const managers = activeRecords.length > 0 ? activeRecords.map((r: any, idx: number) => ({
    id: r.id,
    name: `${r.person?.first_name} ${r.person?.last_name}`,
    role: idx === 0 ? "Facility Director" : "Administrative Operations Coordinator",
    fayda: r.person?.fayda_fin || "1234-5678",
    status: "Verified"
  })) : [
    {
      id: 1,
      name: "Abebech Megersa",
      role: "Institutional Administrator",
      fayda: "9908-1120-43",
      status: "Verified"
    },
    {
      id: 2,
      name: "Tariku Teshome",
      role: "Senior Utility Operations Officer",
      fayda: "1120-4320-11",
      status: "Verified"
    }
  ];

  // Document list
  const documents = [
    { 
      id: "grant", 
      title_en: "Institutional Land Grant Charter", 
      ref: "ETH-INS-2026-1100",
      bureau: "Federal Ministry of Public Assets"
    },
    { 
      id: "utility", 
      title_en: "Utility Integration Clearance", 
      ref: "ETH-UTL-2026-9043",
      bureau: `${jurisdictionName} Water & Power Infrastructure Authority`
    },
    { 
      id: "tax", 
      title_en: "Municipal Tax Exemption Ledger", 
      ref: "ETH-TAX-2026-8800",
      bureau: `${jurisdictionName} Revenue Bureau`
    }
  ];

  const handleOpenDoc = (doc: any) => {
    setSelectedDoc(doc);
    setShowCertModal(true);
  };

  return (
    <div className="space-y-6">
      {/* ── Welcome & Actions Row ── */}
      <div className="grid grid-cols-12 gap-6 items-stretch">
        <div className="col-span-12 lg:col-span-8">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 h-full flex flex-col justify-center relative overflow-hidden"
          >
            <div className="absolute right-0 top-0 w-48 h-48 bg-slate-50 rounded-full blur-3xl opacity-50 -mr-10 -mt-10" />
            <p className="text-[11px] font-black text-indigo-600 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
              Institutional Facility Portal
            </p>
            <h2 className="text-3xl font-black text-app-dark tracking-tight mb-2">
              {property?.property_type?.name || "Institutional Facility Compound"}
            </h2>
            <p className="text-slate-500 font-medium max-w-xl text-[14.5px]">
              Track public utility integration, oversee registered facility management directors, check municipal tax exemptions, and access structural grant charters.
            </p>
            
            <div className="mt-8 flex flex-wrap gap-4">
              <a 
                href="/la/property-portal/register-resident"
                className="bg-app-dark text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
              >
                <Users size={18} />
                Register Facility Manager
              </a>
              <button 
                onClick={() => handleOpenDoc(documents[0])}
                className="bg-indigo-600 text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/10 flex items-center gap-2"
              >
                <Download size={18} />
                View Grant Charter
              </button>
            </div>
          </motion.div>
        </div>

        {/* Quick Stats Grid */}
        <div className="col-span-12 lg:col-span-4 grid grid-cols-1 gap-4">
          <div className="bg-app-dark text-white p-6 rounded-3xl shadow-lg relative overflow-hidden group">
            <Server size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">Utility Connections</p>
            <p className="text-4xl font-black text-emerald-400">100% Active</p>
            <div className="mt-4 flex items-center gap-2 text-[11px] font-bold bg-white/20 px-3 py-1.5 rounded-full w-fit">
              <ShieldCheck size={14} />
              Water & Grid Connections Checked
            </div>
          </div>
          
          <div className="bg-indigo-600 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden group">
            <Users size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">Facility Managers</p>
            <p className="text-3xl font-black">{managers.length} Persons</p>
            <div className="mt-4 text-[11px] font-bold text-indigo-100 uppercase tracking-widest">
              Biometric Fayda Synced ledger
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Dashboard Layout ── */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* Left Column (Facility Managers List) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          
          {/* Facility Managers Register */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                  Authorized Facility Managers
                </h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  Verified directors and asset coordinators with secure biometric digital identities
                </p>
              </div>
              <Users size={20} className="text-slate-300" />
            </div>

            <div className="divide-y divide-slate-50">
              {managers.map((m: any) => (
                <div key={m.id} className="px-8 py-5 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center font-bold text-app-dark uppercase">
                      {m.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-[14.5px] font-black text-app-dark tracking-tight">
                        {m.name}
                      </h4>
                      <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-400">
                        <span className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 uppercase tracking-wider">
                          {m.role}
                        </span>
                        <span>Fayda FIN: <strong className="text-slate-600 font-mono">{m.fayda}</strong></span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2.5 py-1 bg-emerald-50 text-app-success rounded-full uppercase tracking-wider border border-emerald-100">
                    {m.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Utility Integration Status Card */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 space-y-6">
            <div>
              <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                Public Utility Connections
              </h3>
              <p className="text-sm text-slate-400 font-bold uppercase tracking-wider mt-1">
                Active municipal grid power, municipal water line, and emergency generator integrations
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-slate-100 p-6 rounded-2xl bg-slate-50/50">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Power Grid Connection</h4>
                <p className="text-2xl font-black text-app-success mt-2">ACTIVE</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Capacity: 400 KVA</p>
              </div>

              <div className="border border-slate-100 p-6 rounded-2xl bg-slate-50/50">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Water Pipeline Status</h4>
                <p className="text-2xl font-black text-app-success mt-2">ACTIVE</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Daily Flow: Cleared</p>
              </div>

              <div className="border border-slate-100 p-6 rounded-2xl bg-slate-50/50">
                <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Backup Generator</h4>
                <p className="text-2xl font-black text-app-dark mt-2">READY</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Standby: 120 KVA</p>
              </div>
            </div>
          </div>

        </div>

        {/* Right Sidebar Column */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          
          {/* Document Center */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 space-y-6">
            <div>
              <h3 className="text-[14px] font-black text-app-dark uppercase tracking-widest pb-4 border-b border-slate-50">
                Official Document Center
              </h3>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-2">
                Download verified institutional asset credentials with federal stamp
              </p>
            </div>
            
            <div className="space-y-3">
              {documents.map((doc) => (
                <div 
                  key={doc.id}
                  onClick={() => handleOpenDoc(doc)}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl hover:bg-slate-100 hover:shadow-sm transition-all cursor-pointer border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                      <FileText size={18} className="text-app-dark" />
                    </div>
                    <div>
                      <h4 className="text-[13px] font-black text-app-dark leading-tight">{doc.title_en}</h4>
                    </div>
                  </div>
                  <Download size={16} className="text-slate-400" />
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ── Certificate Preview Modal ── */}
      <AnimatePresence>
        {showCertModal && selectedDoc && (
          <div className="fixed inset-0 bg-app-dark/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl relative border-8 border-double border-slate-200 overflow-hidden print:border-none print:shadow-none"
            >
              
              {/* Close Button & Actions */}
              <div className="absolute right-4 top-4 flex gap-2 z-10 print:hidden">
                <button 
                  onClick={() => window.print()}
                  className="p-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 shadow-lg flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider"
                >
                  <Printer size={16} /> Print Document
                </button>
                <button 
                  onClick={() => setShowCertModal(false)}
                  className="p-3 bg-slate-100 text-app-dark rounded-full hover:bg-slate-200"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Certificate Template Body */}
              <div className="p-12 space-y-8 select-none print:p-0">
                {/* Government Header */}
                <div className="text-center border-b-2 border-slate-800 pb-6 relative">
                  <h1 className="text-xl font-black tracking-tight text-app-dark uppercase font-serif">
                    {jurisdictionName} Administration Municipal Bureau
                  </h1>
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                    Government & Public Institutional Registry
                  </p>
                  <p className="text-[10px] font-bold font-mono text-slate-500 mt-2">
                    Doc Ref: {selectedDoc.ref} · Issue Date: 2026-05-21
                  </p>
                </div>

                {/* Certificate Title */}
                <div className="text-center space-y-1">
                  <h2 className="text-2xl font-black text-app-dark tracking-tight uppercase font-serif">
                    {selectedDoc.title_en}
                  </h2>
                </div>

                {/* Certificate Description / Content */}
                <div className="text-slate-700 space-y-6 text-[14px] leading-relaxed font-serif">
                  <p className="indent-8">
                    This official municipal document certifies that the public institutional facility located at 
                    <strong> Sub-City: {jurisdictionName}, Woreda 04, Block {property?.block?.name || "INS-04"}, House Number: {property?.house_number || "90"}</strong>, 
                    registered under Registry Code <strong>{property?.full_code}</strong>, has been successfully verified.
                  </p>
                  
                  {selectedDoc.id === "grant" && (
                    <p>
                      The public land grant charter and operational rights of this government asset compound are fully cleared in 
                      accordance with the {jurisdictionName} Public Assets Board Regulations.
                    </p>
                  )}

                  {selectedDoc.id === "utility" && (
                    <p>
                      The facility utility meters, high power transformer connections, and industrial water pipelines have been fully 
                      audited and integrated. All systems comply with federal and municipal standards.
                    </p>
                  )}

                  {selectedDoc.id === "tax" && (
                    <p>
                      The institutional compound holds an active municipal tax-exempt status in compliance with federal public facility exemption guidelines. 
                      All mandatory municipal administrative clearing has been successfully passed.
                    </p>
                  )}

                  <p className="text-[12px] font-bold text-slate-500 italic">
                    Note: This document is generated dynamically from the secure Land Administration distributed database. 
                    Any alteration voids this document immediately. Verification can be completed by scanning the digital badge.
                  </p>
                </div>

                {/* Footer Stamp & Signatures */}
                <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-200">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Issuing Authority</p>
                    <p className="text-[13px] font-bold text-app-dark mt-1">{selectedDoc.bureau}</p>
                    <p className="text-[11px] text-slate-500 italic mt-0.5">{jurisdictionName} Administration, Ethiopia</p>
                  </div>
                  
                  <div className="text-right flex flex-col items-end">
                    <div className="w-24 h-24 border-2 border-indigo-500 rounded-full flex items-center justify-center font-serif text-[10px] font-bold text-indigo-600 text-center uppercase tracking-tighter leading-none border-dashed select-none">
                      {jurisdictionName}<br/>Public Assets<br/>Official Stamp
                    </div>
                    <p className="text-[10px] font-bold text-slate-500 mt-2">Authorized Electronic Signature</p>
                  </div>
                </div>

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

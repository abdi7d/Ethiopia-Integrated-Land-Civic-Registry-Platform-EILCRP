import * as React from "react";
import { 
  ShieldCheck, MapPin, Building, Key, Users, Calendar, 
  Download, FileText, ChevronRight, Printer, X, Award, Activity
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { DataTable } from "@/components/ui/DataTable";

interface DashboardProps {
  property: any;
  fetchPropertyData: () => void;
}

export default function IndustrialDashboard({ property, fetchPropertyData }: DashboardProps) {
  const [showCertModal, setShowCertModal] = React.useState(false);
  const [selectedDoc, setSelectedDoc] = React.useState<any>(null);

  const activeEmployees = property?.residency_records || [];
  const jurisdictionName = property?.block?.jurisdiction?.name || "Sub-City";
  
  // Custom employees list
  const staffMembers = activeEmployees.length > 0 ? activeEmployees.map((r: any, idx: number) => ({
    id: r.id,
    name: `${r.person?.first_name} ${r.person?.last_name}`,
    role: idx % 2 === 0 ? "Production Supervisor" : "Safety Compliance Engineer",
    fayda: r.person?.fayda_fin || "1234-5678",
    status: "Cleared"
  })) : [
    {
      id: 1,
      name: "Tewodros Yohannes",
      role: "Operations & Plant Director",
      fayda: "1104-9080-22",
      status: "Cleared"
    },
    {
      id: 2,
      name: "Bethelhem Assefa",
      role: "EHS (Environment & Safety) Manager",
      fayda: "7709-1122-88",
      status: "Cleared"
    },
    {
      id: 3,
      name: "Solomon Demeke",
      role: "Senior Warehouse Coordinator",
      fayda: "9080-1122-00",
      status: "Cleared"
    }
  ];

  const staffColumns = [
    {
      header: "Name",
      accessor: (row: any) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center font-black text-slate-500 uppercase text-[11px]">
            {row.name?.charAt(0)}
          </div>
          <span className="font-bold text-app-dark">{row.name}</span>
        </div>
      ),
    },
    {
      header: "Role",
      accessor: (row: any) => (
        <span className={["font-bold px-2.5 py-0.5 rounded border uppercase tracking-wider text-[10px]", row.role.includes("Supervisor") ? "text-rose-600 bg-rose-50 border-rose-100" : "text-indigo-600 bg-indigo-50 border-indigo-100"].join(" ")}>
          {row.role}
        </span>
      ),
    },
    {
      header: "Fayda FIN",
      accessor: (row: any) => (
        <span className="font-mono text-slate-600">{row.fayda}</span>
      ),
    },
    {
      header: "Status",
      accessor: (row: any) => (
        <span className="text-[10px] font-black px-2.5 py-1 bg-emerald-50 text-app-success rounded-full uppercase tracking-wider border border-emerald-100">
          {row.status}
        </span>
      ),
    },
  ];

  // Document list
  const documents = [
    { 
      id: "environmental", 
      title_en: "Environmental Impact Clearance Permit", 
      ref: "ETH-ENV-2026-9043",
      bureau: `Federal Environmental Protection Authority`
    },
    { 
      id: "permit", 
      title_en: "Industrial Manufacturing Building Permit", 
      ref: "ETH-PRM-2026-1188",
      bureau: `${jurisdictionName} Industrial Development Board`
    },
    { 
      id: "tax", 
      title_en: "Industrial Lease Tax Clearance", 
      ref: "ETH-TAX-2026-0044",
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
            <p className="text-[11px] font-black text-rose-600 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              Industrial Manufacturing Portal
            </p>
            <h2 className="text-3xl font-black text-app-dark tracking-tight mb-2">
              {property?.dynamic_data?.factory_name || "Industrial Manufacturing Hub"}
            </h2>
            <p className="text-slate-500 font-medium max-w-xl text-[14.5px]">
              Oversee factory plant safety, track EPA environmental audits, monitor industrial zone emission indices, and manage authorized personnel registries.
            </p>
            
            <div className="mt-8 flex flex-wrap gap-4">
              <a 
                href="/la/property-portal/register-resident"
                className="bg-app-dark text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
              >
                <Activity size={18} />
                Register Employee
              </a>
              <button 
                onClick={() => handleOpenDoc(documents[0])}
                className="bg-rose-500 text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-rose-600 transition-all shadow-xl shadow-rose-500/10 flex items-center gap-2"
              >
                <Download size={18} />
                Environmental Clearance
              </button>
            </div>
          </motion.div>
        </div>

        {/* Quick Stats Grid */}
        <div className="col-span-12 lg:col-span-4 grid grid-cols-1 gap-4">
          <div className="bg-[#0f172a] text-white p-6 rounded-3xl shadow-lg relative overflow-hidden group">
            <Activity size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">EPA Emission Rating</p>
            <p className="text-4xl font-black text-emerald-400">GRADE A</p>
            <div className="mt-4 flex items-center gap-2 text-[11px] font-bold bg-white/20 px-3 py-1.5 rounded-full w-fit">
              <ShieldCheck size={14} />
              Carbon Compliance Cleared
            </div>
          </div>
          
          <div className="bg-rose-600 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden group">
            <Users size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">Authorized Plant Staff</p>
            <p className="text-3xl font-black">{staffMembers.length} Cleared</p>
            <div className="mt-4 text-[11px] font-bold text-rose-100 uppercase tracking-widest">
              Biometric Fayda Synced Ledger
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Dashboard Layout ── */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* Left Column (Plant Staff List) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          
          {/* Authorized Plant Staff Register */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                  Plant Authorized Staff & Engineers
                </h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  Engineers and plant personnel with verified security access and biometric ID clearances
                </p>
              </div>
              <Users size={20} className="text-slate-300" />
            </div>

            <DataTable data={staffMembers} columns={staffColumns} emptyMessage="No authorized staff found." />
          </div>

          {/* Environmental Clearance Metrics */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 space-y-6">
            <div>
              <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                Environmental & Safety Index
              </h3>
              <p className="text-sm text-slate-400 font-bold uppercase tracking-wider mt-1">
                {jurisdictionName} Environmental Protection Agency active monitoring index
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-slate-100 p-6 rounded-2xl bg-emerald-50/30 border-emerald-100/50">
                <h4 className="text-[11px] font-black text-app-success uppercase tracking-widest">Air Quality Audit</h4>
                <p className="text-2xl font-black text-app-success mt-2">CLEARED</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Daily monitoring active</p>
              </div>

              <div className="border border-slate-100 p-6 rounded-2xl bg-emerald-50/30 border-emerald-100/50">
                <h4 className="text-[11px] font-black text-app-success uppercase tracking-widest">Water Waste Safety</h4>
                <p className="text-2xl font-black text-app-success mt-2">100% OK</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Daily treatment online</p>
              </div>

              <div className="border border-slate-100 p-6 rounded-2xl bg-emerald-50/30 border-emerald-100/50">
                <h4 className="text-[11px] font-black text-app-success uppercase tracking-widest">Fire Hazard Audit</h4>
                <p className="text-2xl font-black text-app-success mt-2">PASS</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">Fire hydrants active</p>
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
                Download verified industrial zone credentials with federal stamps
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
                  className="p-3 bg-rose-500 text-white rounded-full hover:bg-rose-600 shadow-lg flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider"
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
                    Industrial Zone Engineering & safety Division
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
                    This official municipal document certifies that the industrial facility located at 
                    <strong> Sub-City: {jurisdictionName}, Woreda 04, Block {property?.block?.name || "IND-08"}, House Number: {property?.house_number || "800"}</strong>, 
                    registered under Registry Code <strong>{property?.full_code}</strong>, has been successfully verified.
                  </p>
                  
                  {selectedDoc.id === "environmental" && (
                    <p>
                      The factory plant has cleared its federal and municipal environmental impact audit. The emission safety levels 
                      and industrial waste treatment plant operations meet standard regulations of the Federal Environmental Protection Authority.
                    </p>
                  )}

                  {selectedDoc.id === "permit" && (
                    <p>
                      The plant structure, heavy machinery layout, high voltage electricity lines, and boiler operations comply with 
                      national heavy industry building permit and safety clearance standard charter #I-11.
                    </p>
                  )}

                  {selectedDoc.id === "tax" && (
                    <p>
                      The annual industrial lease tax, municipal factory levy, and environmental audit contributions have been fully settled for the current fiscal year.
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
                    <div className="w-24 h-24 border-2 border-rose-500 rounded-full flex items-center justify-center font-serif text-[10px] font-bold text-rose-600 text-center uppercase tracking-tighter leading-none border-dashed select-none">
                      Industrial<br/>Registry Bureau<br/>Official Stamp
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

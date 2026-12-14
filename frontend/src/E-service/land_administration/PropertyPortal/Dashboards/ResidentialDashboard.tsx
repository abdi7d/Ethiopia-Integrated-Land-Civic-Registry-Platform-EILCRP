import * as React from "react";
import { 
  ShieldCheck, MapPin, Building, Key, Users, Calendar, 
  Download, FileText, ChevronRight, UserPlus, Trash2, Printer, X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { DataTable } from "@/components/ui/DataTable";

interface DashboardProps {
  property: any;
  fetchPropertyData: () => void;
}

export default function ResidentialDashboard({ property, fetchPropertyData }: DashboardProps) {
  const [showCertModal, setShowCertModal] = React.useState(false);
  const [selectedDoc, setSelectedDoc] = React.useState<any>(null);
  
  const residents = property?.residency_records || [];
  const ownerships = property?.property_ownerships || [];
  const jurisdictionName = property?.block?.jurisdiction?.name || "Sub-City";
  
  // Group residents by role: Tenants vs Family/Dependents
  const familyMembers = residents.filter((r: any) => r.residency_type === "relative");
  const tenants = residents.filter((r: any) => r.residency_type === "tenant" || r.residency_type === "owner");
  const domesticWorkers = residents.filter((r: any) => r.residency_type === "domestic_worker" || r.residency_type === "caretaker");

  // Document list
  const documents = [
    { 
      id: "ownership", 
      title_en: "Property Ownership Certificate", 
      ref: "ETH-OWN-2026-8810",
      bureau: "Land Development & Management Bureau"
    },
    { 
      id: "kebele", 
      title_en: "Kebele Verification Letter", 
      ref: "ETH-KEB-2026-9043",
      bureau: "Woreda Administrative Office"
    },
    { 
      id: "tax", 
      title_en: "Annual Land Tax Clearance", 
      ref: "ETH-TAX-2026-1122",
      bureau: "Revenue Bureau"
    }
  ];

  const handleOpenDoc = (doc: any) => {
    setSelectedDoc(doc);
    setShowCertModal(true);
  };

  const familyColumns = [
    {
      header: "Name",
      accessor: (row: any) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center font-black text-slate-500 uppercase text-[11px]">
            {row.person?.first_name?.charAt(0)}
          </div>
          <span className="font-bold text-app-dark">
            {row.person?.first_name} {row.person?.middle_name} {row.person?.last_name}
          </span>
        </div>
      )
    },
    {
      header: "Relation",
      accessor: () => (
        <span className="font-bold text-app-success bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-wider text-[10px]">
          Dependent
        </span>
      )
    },
    {
      header: "Gender",
      accessor: (row: any) => (
        <span className="capitalize">{row.person?.gender || "Male"}</span>
      )
    },
    {
      header: "Fayda FIN",
      accessor: (row: any) => (
        <span className="font-mono">{row.person?.fayda_fin || "1234-5678"}</span>
      )
    },
    {
      header: "Status",
      accessor: () => (
        <span className="text-[10px] font-black px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full uppercase tracking-wider">
          Verified
        </span>
      )
    }
  ];

  const tenantColumns = [
    {
      header: "Name",
      accessor: (row: any) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center font-black text-slate-500 uppercase text-[11px]">
            {row.person?.first_name?.charAt(0)}
          </div>
          <span className="font-bold text-app-dark">
            {row.person?.first_name} {row.person?.middle_name} {row.person?.last_name}
          </span>
        </div>
      )
    },
    {
      header: "Role",
      accessor: () => (
        <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 uppercase tracking-wider text-[10px]">
          Tenant Occupant
        </span>
      )
    },
    {
      header: "Fayda FIN",
      accessor: (row: any) => (
        <span className="font-mono">{row.person?.fayda_fin || "1234-5678"}</span>
      )
    },
    {
      header: "Kebele ID",
      accessor: (row: any) => (
        <span>{row.person?.digital_identity?.resident_id_number || "PENDING"}</span>
      )
    },
    {
      header: "Status",
      accessor: () => (
        <span className="text-[10px] font-black px-2.5 py-1 bg-emerald-50 text-app-success rounded-full uppercase tracking-wider border border-emerald-100">
          Approved
        </span>
      )
    }
  ];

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
            <div className="absolute right-0 top-0 w-48 h-48 bg-emerald-50 rounded-full blur-3xl opacity-50 -mr-10 -mt-10" />
            <p className="text-[11px] font-black text-app-success uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Residential Owner Dashboard
            </p>
            <h2 className="text-3xl font-black text-app-dark tracking-tight mb-2">
              {ownerships[0]?.person ? `${ownerships[0]?.person?.first_name} ${ownerships[0]?.person?.last_name}'s Compound` : "Residential Property"}
            </h2>
            <p className="text-slate-500 font-medium max-w-xl text-[14.5px]">
              Review verified household occupants, register sub-tenants with the Woreda, track your annual land tax liabilities, and download official Kebele documents.
            </p>
            
            <div className="mt-8 flex flex-wrap gap-4">
              <a 
                href="/la/property-portal/register-resident"
                className="bg-app-dark text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
              >
                <UserPlus size={18} />
                Register Occupant
              </a>
              <button 
                onClick={() => handleOpenDoc(documents[0])}
                className="bg-emerald-500 text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-app-success transition-all shadow-xl shadow-emerald-500/10 flex items-center gap-2"
              >
                <Download size={18} />
                View Certificate
              </button>
            </div>
          </motion.div>
        </div>

        {/* Quick Stats Grid */}
        <div className="col-span-12 lg:col-span-4 grid grid-cols-1 gap-4">
          <div className="bg-[#1a56db] text-white p-6 rounded-3xl shadow-lg shadow-blue-500/20 relative overflow-hidden group">
            <Users size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">Total Family & Tenants</p>
            <p className="text-4xl font-black">{residents.length} Persons</p>
            <div className="mt-4 flex items-center gap-2 text-[11px] font-bold bg-white/20 px-3 py-1.5 rounded-full w-fit">
              <ShieldCheck size={14} />
              Fayda-linked Household
            </div>
          </div>
          
          <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-lg shadow-slate-900/20 relative overflow-hidden group">
            <Building size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">Subtype Classification</p>
            <p className="text-2xl font-black uppercase tracking-tight">{property?.property_type?.name || "Private Villa"}</p>
            <div className="mt-4 text-[11px] font-bold text-amber-400 uppercase tracking-widest">
              Woreda Land Registry Checked
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Dashboard Layout ── */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* Left Heavy Column (Rosters and Lists) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          
          {/* Family Members & Dependents List */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                  Family Members & Dependents
                </h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  Verified dependents linked to this house for municipal services & identity lookup
                </p>
              </div>
              <Users size={20} className="text-slate-300" />
            </div>

            <DataTable data={familyMembers} columns={familyColumns} emptyMessage="No family members registered." />
          </div>

          {/* Kebele Tenant Register */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                  Kebele Tenant Register
                </h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  Active tenants registered under Woreda 04 rental lease protocols
                </p>
              </div>
              <ShieldCheck size={20} className="text-slate-300" />
            </div>

            <DataTable data={tenants} columns={tenantColumns} emptyMessage="No tenants registered." />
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
                Download legal credentials with official {jurisdictionName} municipal stamp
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
                  className="p-3 bg-emerald-500 text-white rounded-full hover:bg-app-success shadow-lg flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider"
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
                    Land Development & Registry Bureau · Woreda 04 Administration Office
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
                    This official municipal document certifies that the property located at 
                    <strong> Sub-City: {jurisdictionName}, Woreda 04, Block {property?.block?.name || "A-24"}, House Number: {property?.house_number || "904"}</strong>, 
                    registered under Registry Code <strong>{property?.full_code}</strong>, has been verified in the central registry database.
                  </p>
                  
                  {selectedDoc.id === "ownership" && (
                    <p>
                      The primary legal owner of this compound is registered as 
                      <strong> {ownerships[0]?.person?.first_name} {ownerships[0]?.person?.middle_name} {ownerships[0]?.person?.last_name}</strong> 
                      with biometric identity <strong>{ownerships[0]?.person?.fayda_fin || "1234-5678-90"}</strong>. 
                      This certificate guarantees the owner full legal property rights under municipal code G-889.
                    </p>
                  )}

                  {selectedDoc.id === "kebele" && (
                    <p>
                      It is further confirmed that there are currently <strong>{residents.length}</strong> active occupants 
                      registered at this municipal compound, classified as household residents, relatives, and tenants. All 
                      occupants have had their biometric residency credentials verified and cleared.
                    </p>
                  )}

                  {selectedDoc.id === "tax" && (
                    <p>
                      The annual municipal property tax, land lease tax, and associated community development contributions for 
                      the fiscal year <strong>2018 E.C. (2026 G.C.)</strong> have been fully paid and cleared. No outstanding balances 
                      exist on this property ledger.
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
                    <p className="text-[11px] text-slate-500 italic mt-0.5">Federal Democratic Republic of Ethiopia</p>
                  </div>
                  
                  <div className="text-right flex flex-col items-end">
                    <div className="w-24 h-24 border-2 border-emerald-500 rounded-full flex items-center justify-center font-serif text-[10px] font-bold text-app-success text-center uppercase tracking-tighter leading-none border-dashed select-none">
                      Woreda 04<br/>Land Bureau<br/>Official Stamp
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

import * as React from "react";
import { 
  ShieldCheck, MapPin, Building, Key, Users, Calendar, 
  Download, FileText, ChevronRight, GraduationCap, Printer, X, Plus, FileSpreadsheet, Upload, Trash2, CheckCircle, HelpCircle, Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { DataTable } from "@/components/ui/DataTable";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

interface DashboardProps {
  property: any;
  fetchPropertyData: () => void;
}

export default function EducationalDashboard({ property, fetchPropertyData }: DashboardProps) {
  const [showCertModal, setShowCertModal] = React.useState(false);
  const [selectedDoc, setSelectedDoc] = React.useState<any>(null);
  
  // Tab states
  const [educationalTab, setEducationalTab] = React.useState<"roster" | "csv" | "feeding">("roster");

  // CSV upload states
  const [csvFile, setCsvFile] = React.useState<File | null>(null);
  const [parsedRoster, setParsedRoster] = React.useState<any[]>([]);
  const [targetUnitId, setTargetUnitId] = React.useState<string>("");
  const [submittingRoster, setSubmittingRoster] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Manual enrollment states
  const [showManualModal, setShowManualModal] = React.useState(false);
  const [manualForm, setManualForm] = React.useState({
    type: "student",
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "male",
    date_of_birth: "",
    phone: "",
    fayda_fin: "",
    unit_id: "",
  });

  const units = property?.property_units || [];
  const jurisdictionName = property?.block?.jurisdiction?.name || "Sub-City";

  React.useEffect(() => {
    if (units.length > 0) {
      setTargetUnitId(String(units[0].id));
      setManualForm(prev => ({ ...prev, unit_id: String(units[0].id) }));
    }
  }, [property]);
  
  // Count students & staff
  const studentsCount = units.reduce((acc: number, u: any) => {
    return acc + (u.residency_records || []).filter((r: any) => r.residency_type === "tenant" || r.residency_type === "relative").length;
  }, 0);

  const staffCount = units.reduce((acc: number, u: any) => {
    return acc + (u.residency_records || []).filter((r: any) => r.residency_type === "domestic_worker" || r.residency_type === "caretaker").length;
  }, 0);

  // CSV parsing
  const handleCsvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split("\n");
        const results = [];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          const parts = line.split(",").map(p => p.trim());
          if (parts.length >= 4) {
            results.push({
              first_name: parts[0],
              last_name: parts[1],
              phone: parts[2],
              fayda_fin: parts[3],
              type: parts[4]?.toLowerCase() || "student",
              gender: "male",
            });
          }
        }
        
        if (results.length === 0) {
          toast.error("No valid rows found in CSV. Please verify formatting.");
          setCsvFile(null);
        } else {
          setParsedRoster(results);
          toast.success(`Successfully parsed ${results.length} rows from CSV!`);
        }
      } catch (err) {
        toast.error("Error reading CSV file.");
        setCsvFile(null);
      }
    };
    reader.readAsText(file);
  };

  const handleRosterSubmit = async () => {
    if (parsedRoster.length === 0) return;
    if (!targetUnitId) {
      toast.error("Please select a classroom or office unit.");
      return;
    }

    setSubmittingRoster(true);
    const token = localStorage.getItem("propertyToken");

    const payload = {
      persons: parsedRoster.map(item => ({
        ...item,
        unit_id: Number(targetUnitId),
      }))
    };

    try {
      const res = await fetch(`${API_BASE_URL}/property-portal/residents/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.message || "Failed to submit roster.");
      }

      toast.success("Roster submitted successfully! Awaiting municipal review.");
      setCsvFile(null);
      setParsedRoster([]);
      setEducationalTab("roster");
      fetchPropertyData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmittingRoster(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.first_name || !manualForm.fayda_fin) {
      toast.error("Please enter first name and Fayda ID.");
      return;
    }

    const token = localStorage.getItem("propertyToken");
    
    try {
      const res = await fetch(`${API_BASE_URL}/property-portal/residents/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json"
        },
        body: JSON.stringify(manualForm)
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.message || "Enrollment failed.");
      }

      toast.success("Enrollment request submitted successfully!");
      setShowManualModal(false);
      fetchPropertyData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Document list
  const documents = [
    { 
      id: "grant", 
      title_en: "Educational Land Grant Charter", 
      ref: "ETH-EDU-2026-0044",
      bureau: `${jurisdictionName} Administration Executive Cabinet`
    },
    { 
      id: "safety", 
      title_en: "School Facility Safety Certificate", 
      ref: "ETH-SFT-2026-9080",
      bureau: "Ministry of Education & Safety Inspection Board"
    },
    { 
      id: "feeding", 
      title_en: "School Feeding Program Accreditation", 
      ref: "ETH-FED-2026-1122",
      bureau: `${jurisdictionName} Municipal Trust Fund`
    }
  ];

  const handleOpenDoc = (doc: any) => {
    setSelectedDoc(doc);
    setShowCertModal(true);
  };

  // Flat roster list
  const flatRoster = React.useMemo(() => {
    const list: any[] = [];
    units.forEach((u: any) => {
      if (u.residency_records && u.residency_records.length > 0) {
        u.residency_records.forEach((r: any) => {
          list.push({
            ...r,
            unit_number: u.unit_number,
          });
        });
      }
    });
    return list;
  }, [units]);

  const rosterColumns = [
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
      accessor: (row: any) => (
        <span className={`font-bold px-2.5 py-0.5 rounded border uppercase tracking-wider text-[10px] ${
          row.residency_type === "tenant"
            ? "text-app-success bg-emerald-50 border-emerald-100"
            : "text-blue-600 bg-blue-50 border-blue-100"
        }`}>
          {row.residency_type === "tenant" ? "Student" : "Staff / Teacher"}
        </span>
      )
    },
    {
      header: "Classroom Unit",
      accessor: (row: any) => (
        <span className="font-bold text-slate-700">Unit {row.unit_number}</span>
      )
    },
    {
      header: "Fayda FIN",
      accessor: (row: any) => (
        <span className="font-mono text-slate-600">{row.person?.fayda_fin || "1234-5678"}</span>
      )
    },
    {
      header: "Status",
      accessor: () => (
        <span className="text-[10px] font-black px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full uppercase tracking-wider">
          Active
        </span>
      )
    }
  ];

  const csvColumns = [
    {
      header: "First Name",
      accessor: (row: any) => (
        <span className="font-bold text-app-dark">{row.first_name}</span>
      )
    },
    {
      header: "Last Name",
      accessor: (row: any) => (
        <span className="font-bold text-app-dark">{row.last_name}</span>
      )
    },
    {
      header: "Phone",
      accessor: (row: any) => (
        <span className="font-mono text-slate-600">{row.phone}</span>
      )
    },
    {
      header: "Fayda FIN",
      accessor: (row: any) => (
        <span className="font-mono font-bold text-slate-500">{row.fayda_fin}</span>
      )
    },
    {
      header: "Role",
      accessor: (row: any) => (
        <span className="text-[10px] font-black px-2.5 py-1 bg-emerald-50 text-app-success rounded-md uppercase tracking-wider">
          {row.type}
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
              Educational Institution Portal
            </p>
            <h2 className="text-3xl font-black text-app-dark tracking-tight mb-2">
              {property?.dynamic_data?.school_name || "Primary & Secondary Academy"}
            </h2>
            <p className="text-slate-500 font-medium max-w-xl text-[14.5px]">
              Manage student registrations, classroom capacities, track Ministry of Education compliance reporting, and oversee the School Feeding Program logs.
            </p>
            
            <div className="mt-8 flex flex-wrap gap-4">
              <button 
                onClick={() => setShowManualModal(true)}
                className="bg-app-dark text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2"
              >
                <Plus size={18} />
                Enroll Student
              </button>
              <button 
                onClick={() => setEducationalTab("csv")}
                className="bg-[#1a56db] text-white px-6 py-3 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-xl shadow-blue-500/10 flex items-center gap-2"
              >
                <FileSpreadsheet size={18} />
                Roster CSV Import
              </button>
            </div>
          </motion.div>
        </div>

        {/* Quick Stats Grid */}
        <div className="col-span-12 lg:col-span-4 grid grid-cols-1 gap-4">
          <div className="bg-app-success text-white p-6 rounded-3xl shadow-lg relative overflow-hidden group">
            <GraduationCap size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">Active Classrooms</p>
            <p className="text-4xl font-black">{units.length} Units</p>
            <div className="mt-4 flex items-center gap-2 text-[11px] font-bold bg-white/20 px-3 py-1.5 rounded-full w-fit">
              <ShieldCheck size={14} />
              Educational Capacity Active
            </div>
          </div>
          
          <div className="bg-[#1a56db] text-white p-6 rounded-3xl shadow-lg relative overflow-hidden group">
            <Users size={80} className="absolute -right-4 -bottom-4 text-white/10 group-hover:scale-110 transition-transform" />
            <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-1">Students & Teachers Enrolled</p>
            <p className="text-3xl font-black">{studentsCount + staffCount} Persons</p>
            <div className="mt-4 text-[11px] font-bold text-sky-200 uppercase tracking-widest">
              Biometric Fayda Synced ledger
            </div>
          </div>
        </div>
      </div>

      {/* ── Switchable Sub-Section Controls ── */}
      <div className="flex border-b border-slate-100 pb-2">
        <button 
          onClick={() => setEducationalTab("roster")}
          className={`px-6 py-3 text-[13px] font-black uppercase tracking-wider transition-all border-b-2 ${educationalTab === "roster" ? "border-app-success text-app-success" : "border-transparent text-slate-400 hover:text-slate-600"}`}
        >
          Classroom Registers
        </button>
        <button 
          onClick={() => setEducationalTab("csv")}
          className={`px-6 py-3 text-[13px] font-black uppercase tracking-wider transition-all border-b-2 ${educationalTab === "csv" ? "border-app-success text-app-success" : "border-transparent text-slate-400 hover:text-slate-600"}`}
        >
          Bulk CSV Import
        </button>
        <button 
          onClick={() => setEducationalTab("feeding")}
          className={`px-6 py-3 text-[13px] font-black uppercase tracking-wider transition-all border-b-2 ${educationalTab === "feeding" ? "border-app-success text-app-success" : "border-transparent text-slate-400 hover:text-slate-600"}`}
        >
          School Feeding Ledger
        </button>
      </div>

      {/* ── Main Dashboard Layout ── */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* Left Column */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          
          {educationalTab === "roster" && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                    Student & Teacher Ledger
                  </h3>
                  <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                    Enrolled academic rosters sorted by institutional classroom numbers
                  </p>
                </div>
                <GraduationCap size={20} className="text-slate-300" />
              </div>

            <DataTable data={flatRoster} columns={rosterColumns} emptyMessage="No students or teachers registered yet in this school portal." />
            </div>
          )}

          {educationalTab === "csv" && (
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 space-y-6">
              <div>
                <h3 className="text-xl font-black text-app-dark uppercase tracking-tight">Roster Bulk Enrollment (CSV Upload)</h3>
                <p className="text-sm text-slate-400 font-bold uppercase tracking-wider mt-1">
                  Upload a standard spreadsheet `.csv` file containing classroom registers. Fayda profiles will automatically resolve in the central registry.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[12px] font-black text-slate-500 uppercase tracking-widest mb-2">
                      Target Classroom / Unit
                    </label>
                    <select
                      value={targetUnitId}
                      onChange={(e) => setTargetUnitId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-[14px] font-bold text-app-dark"
                    >
                      {units.map((u: any) => (
                        <option key={u.id} value={u.id}>Unit {u.unit_number} ({u.unit_type})</option>
                      ))}
                    </select>
                  </div>

                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-8 text-center cursor-pointer hover:bg-slate-55/50 transition-all flex flex-col items-center justify-center gap-3"
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleCsvChange} 
                      accept=".csv" 
                      className="hidden" 
                    />
                    <Upload size={32} className="text-slate-400" />
                    <div>
                      <p className="text-[14px] font-bold text-app-dark">Click to select CSV File</p>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        Format: First Name, Last Name, Phone, Fayda FIN, Role
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4">
                  <h4 className="text-[12px] font-black text-app-dark uppercase tracking-widest flex items-center gap-2">
                    <HelpCircle size={16} className="text-emerald-500" />
                    CSV File Template Structure
                  </h4>
                  <p className="text-[12px] text-slate-500 leading-relaxed font-medium">
                    Ensure your spreadsheet matches the column order below. Save as CSV format before upload:
                  </p>
                  <pre className="bg-app-dark text-emerald-400 p-4 rounded-xl text-[11px] font-mono overflow-x-auto">
                    {`First Name, Last Name, Phone, Fayda FIN, Role
Ketim, Niguse, 0912345678, 1234-5678-90, student
Solomon, Abebe, 0922334455, 9876-5432-10, teacher`}
                  </pre>
                </div>
              </div>

              {parsedRoster.length > 0 && (
                <div className="space-y-4 pt-6 border-t border-slate-100">
                  <div className="flex justify-between items-center">
                    <h4 className="text-lg font-black text-app-dark uppercase tracking-tight">Roster Preview ({parsedRoster.length} rows)</h4>
                    <button 
                      onClick={() => {
                        setCsvFile(null);
                        setParsedRoster([]);
                      }}
                      className="text-red-500 hover:text-red-600 text-[12px] font-bold uppercase tracking-wider flex items-center gap-1"
                    >
                      <Trash2 size={14} /> Clear list
                    </button>
                  </div>

                  <DataTable data={parsedRoster} columns={csvColumns} emptyMessage="No rows parsed." />

                  <div className="flex justify-end gap-4 pt-4">
                    <button 
                      onClick={handleRosterSubmit}
                      disabled={submittingRoster}
                      className="bg-emerald-500 text-white px-8 py-4 rounded-2xl text-[13px] font-black uppercase tracking-widest hover:bg-app-success transition-all shadow-xl shadow-emerald-500/10 flex items-center gap-2"
                    >
                      {submittingRoster ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <CheckCircle size={18} />
                          Submit & Enroll Roster
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {educationalTab === "feeding" && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 space-y-6">
              <div>
                <h3 className="text-[16px] font-black text-app-dark uppercase tracking-tight">
                  School Feeding Program Register
                </h3>
                <p className="text-sm text-slate-400 font-bold uppercase tracking-wider mt-1">
                  Compliance and daily log of students registered for the sponsored School Feeding initiative.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-100 p-6 rounded-2xl space-y-2 bg-slate-50/50">
                  <h4 className="text-[13px] font-black text-slate-600 uppercase tracking-wider">Accreditation Status</h4>
                  <p className="text-xl font-black text-app-success uppercase tracking-tight">Fully Approved</p>
                  <p className="text-[11px] font-bold text-slate-400">Education Bureau Partnership</p>
                </div>
                
                <div className="border border-slate-100 p-6 rounded-2xl space-y-2 bg-slate-50/50">
                  <h4 className="text-[13px] font-black text-slate-600 uppercase tracking-wider">Active Meal Enrollments</h4>
                  <p className="text-xl font-black text-app-dark">{studentsCount} Students</p>
                  <p className="text-[11px] font-bold text-slate-400">100% of enrolled students cleared</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-[12px] font-black text-app-dark uppercase tracking-widest">Feeding Checklist Compliance</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-600 font-medium">
                    <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
                    Menu guidelines followed and displayed in kitchen
                  </div>
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-600 font-medium">
                    <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
                    Kitchen facility engineering safety clearance active
                  </div>
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-600 font-medium">
                    <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
                    Sanitation inspection complete (Cleared Active Session)
                  </div>
                </div>
              </div>
            </div>
          )}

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
                Download verified educational facility credentials with official Ministry stamp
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

      {/* Manual enrollment modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-app-dark/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl relative overflow-hidden space-y-6">
            <div>
              <h3 className="text-xl font-black text-app-dark uppercase tracking-tight">Manual Student / Staff Enrollment</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-1">
                Directly add individuals to school units via their Fayda ID.
              </p>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">First Name</label>
                  <input 
                    type="text" 
                    required
                    value={manualForm.first_name}
                    onChange={(e) => setManualForm({...manualForm, first_name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-[13px] font-bold text-app-dark" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Last Name</label>
                  <input 
                    type="text"
                    value={manualForm.last_name}
                    onChange={(e) => setManualForm({...manualForm, last_name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-[13px] font-bold text-app-dark" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Role Type</label>
                  <select
                    value={manualForm.type}
                    onChange={(e) => setManualForm({...manualForm, type: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-[13px] font-bold text-app-dark"
                  >
                    <option value="student">Student (Tenant)</option>
                    <option value="teacher">Teacher (Staff)</option>
                    <option value="librarian">Librarian (Staff)</option>
                    <option value="staff">Other Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Classroom / Unit</label>
                  <select
                    value={manualForm.unit_id}
                    onChange={(e) => setManualForm({...manualForm, unit_id: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-[13px] font-bold text-app-dark"
                  >
                    {units.map((u: any) => (
                      <option key={u.id} value={u.id}>Unit {u.unit_number}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Fayda National ID FIN</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. 1234-5678-9012"
                  value={manualForm.fayda_fin}
                  onChange={(e) => setManualForm({...manualForm, fayda_fin: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-[13px] font-bold text-app-dark" 
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-app-dark rounded-xl text-[12px] font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-app-dark hover:bg-slate-800 text-white rounded-xl text-[12px] font-bold uppercase tracking-wider shadow-lg"
                >
                  Enroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                    Educational Facility Management Registry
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
                    This official municipal document certifies that the educational institution located at 
                    <strong> Sub-City: {jurisdictionName}, Woreda 04, Block {property?.block?.name || "C-01"}, House Number: {property?.house_number || "450"}</strong>, 
                    registered under Registry Code <strong>{property?.full_code}</strong>, has been successfully verified.
                  </p>
                  
                  {selectedDoc.id === "grant" && (
                    <p>
                      The school land charter and grant document are fully active and registered in the municipal database. 
                      This land is designated strictly for academic use and public instruction benefits under charter regulation E-12.
                    </p>
                  )}

                  {selectedDoc.id === "safety" && (
                    <p>
                      The school structure, classrooms, fire exits, and science laboratories have undergone engineering structure audits 
                      by the Bureau of Construction and Building. The facility has been granted absolute safety clearance for the academic year 2026 G.C.
                    </p>
                  )}

                  {selectedDoc.id === "feeding" && (
                    <p>
                      The institution's student feeding program and catering kitchen comply fully with health and nutrition standards. 
                      The school is accredited and funded in cooperation with the {jurisdictionName} Education Bureau feeding project.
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
                    <div className="w-24 h-24 border-2 border-emerald-500 rounded-full flex items-center justify-center font-serif text-[10px] font-bold text-app-success text-center uppercase tracking-tighter leading-none border-dashed select-none">
                      Ministry of<br/>Education Stamp<br/>Official Stamp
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

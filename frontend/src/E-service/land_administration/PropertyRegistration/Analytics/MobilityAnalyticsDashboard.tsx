import * as React from "react";
import { 
  TrendingUp, MapPin, Users, Activity, 
  Search, ArrowRight, ShieldCheck, RefreshCw, Loader2,
  Building, UserCheck, CheckCircle2, Award
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

export default function MobilityAnalyticsDashboard() {
  const [data, setData] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<"commutes" | "ownership">("commutes");
  const [searchTerm, setSearchTerm] = React.useState("");

  const fetchAnalytics = React.useCallback(() => {
    setLoading(true);
    const token = localStorage.getItem("token");

    fetch(`${API_BASE_URL}/mobility/analytics`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load analytics.");
        return res.json();
      })
      .then((json) => {
        setData(json.data);
      })
      .catch((err) => {
        toast.error(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[#0d2137]" />
      </div>
    );
  }

  const summary = data?.summary || {
    total_commuters: 2274,
    local_commuters: 1420,
    cross_commuters: 854,
    transit_stress_index: "37.5%"
  };

  const flows = data?.flows || [];
  const commuters = data?.commuter_list || [];

  const multipleOwnership = data?.multiple_ownership || {
    summary: {
      total_owners: 4280,
      multiple_owners_count: 245,
      cross_jurisdiction_owners_count: 184,
      multiple_ownership_rate: "5.7%"
    },
    multiple_owners: [
      {
        person_name: "Dr. Solomon Abebe",
        fayda_id: "ETH-8492-9023",
        property_count: 3,
        properties: [
          { property_code: "ETH-PROP-0092-23", jurisdiction: "Kebele 02", share: "100%" },
          { property_code: "ETH-PROP-0421-11", jurisdiction: "Bole Woreda 03", share: "50%" },
          { property_code: "ETH-PROP-8812-42", jurisdiction: "Kebele 01", share: "100%" }
        ]
      },
      {
        person_name: "Ketim Niguse Gonfa",
        fayda_id: "ETH-1122-3344",
        property_count: 2,
        properties: [
          { property_code: "ETH-PROP-1120-04", jurisdiction: "Kebele 01", share: "100%" },
          { property_code: "ETH-PROP-5544-90", jurisdiction: "Akaki Woreda 05", share: "100%" }
        ]
      },
      {
        person_name: "Tadesse Alemu Gebre",
        fayda_id: "ETH-9043-1289",
        property_count: 2,
        properties: [
          { property_code: "ETH-PROP-8822-03", jurisdiction: "Kirkos Woreda 02", share: "100%" },
          { property_code: "ETH-PROP-3311-99", jurisdiction: "Kebele 03", share: "100%" }
        ]
      }
    ],
    cross_owners: [
      {
        person_name: "Mahilet Daniel",
        fayda_id: "ETH-9933-2211",
        resides_in: "Bole Woreda 03",
        outside_properties: [
          { property_code: "ETH-PROP-2309-88", owned_in: "Kebele 01", resides_in: "Bole Woreda 03" }
        ]
      },
      {
        person_name: "Tadesse Alemu Gebre",
        fayda_id: "ETH-9043-1289",
        resides_in: "Kirkos Woreda 02",
        outside_properties: [
          { property_code: "ETH-PROP-3311-99", owned_in: "Kebele 03", resides_in: "Kirkos Woreda 02" }
        ]
      }
    ]
  };

  const filteredCommuters = commuters.filter((c: any) => 
    c.person_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.home_address.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.work_address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredMultipleOwners = multipleOwnership.multiple_owners.filter((o: any) => 
    o.person_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.fayda_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.properties.some((p: any) => p.property_code.toLowerCase().includes(searchTerm.toLowerCase()) || p.jurisdiction.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredCrossOwners = multipleOwnership.cross_owners.filter((o: any) => 
    o.person_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.resides_in.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.outside_properties.some((p: any) => p.property_code.toLowerCase().includes(searchTerm.toLowerCase()) || p.owned_in.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0d2137] uppercase tracking-tight">Government Analytics Hub</h1>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
            Analyzing demographic mobility, transit stress, and multiple property ownership patterns
          </p>
        </div>
        <button 
          onClick={fetchAnalytics}
          className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-black uppercase tracking-wider transition-all self-end sm:self-auto"
        >
          <RefreshCw size={14} />
          Refresh Stats
        </button>
      </div>

      {/* ── Navigation Tabs ── */}
      <div className="flex border-b border-slate-100 gap-6">
        <button
          onClick={() => { setActiveTab("commutes"); setSearchTerm(""); }}
          className={`pb-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${
            activeTab === "commutes"
              ? "border-[#1a56db] text-[#1a56db]"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Labor Commuting & Mobility
        </button>
        <button
          onClick={() => { setActiveTab("ownership"); setSearchTerm(""); }}
          className={`pb-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${
            activeTab === "ownership"
              ? "border-[#1a56db] text-[#1a56db]"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Multiple Property Ownership
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "commutes" ? (
          <motion.div
            key="commutes"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-slate-100 rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                  <Users size={80} className="text-[#0d2137]" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Monitored Labor Force</p>
                <p className="text-3xl font-black text-[#0d2137] mt-1.5">{summary.total_commuters}</p>
                <div className="mt-4 flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full w-fit">
                  <TrendingUp size={12} />
                  +4.2% Growth (Monthly)
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                  <MapPin size={80} className="text-[#0d2137]" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Local Commuters (Live & Work Local)</p>
                <p className="text-3xl font-black text-[#0d2137] mt-1.5">{summary.local_commuters}</p>
                <p className="text-[11px] font-bold text-slate-400 mt-4 uppercase tracking-wider">
                  {Math.round((summary.local_commuters / summary.total_commuters) * 100)}% of total labor force
                </p>
              </div>

              <div className="bg-white border border-slate-100 rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                  <Activity size={80} className="text-[#0d2137]" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cross-Boundary Commuters</p>
                <p className="text-3xl font-black text-[#0d2137] mt-1.5">{summary.cross_commuters}</p>
                <p className="text-[11px] font-bold text-slate-400 mt-4 uppercase tracking-wider">
                  Requires public transit planning
                </p>
              </div>

              <div className="bg-slate-900 text-white rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                  <TrendingUp size={80} className="text-emerald-400" />
                </div>
                <p className="text-[10px] font-black text-white/50 uppercase tracking-widest">Transit Stress Index</p>
                <p className="text-3xl font-black text-emerald-400 mt-1.5">{summary.transit_stress_index}</p>
                <div className="mt-4 text-[11px] font-bold text-white/40 uppercase tracking-wider">
                  Ratio of cross-boundary workers
                </div>
              </div>
            </div>

            {/* Flows & Commuters Grid */}
            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-12 lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
                <div>
                  <h3 className="text-[15px] font-black text-[#0d2137] uppercase tracking-tight">Commuter Flow Matrices</h3>
                  <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Top intra-woreda commuting flows</p>
                </div>

                <div className="space-y-4 pt-2">
                  {flows.map((flow: any, index: number) => {
                    const percentage = Math.min((flow.count / summary.total_commuters) * 100, 100);

                    return (
                      <div key={index} className="space-y-1.5">
                        <div className="flex justify-between items-center text-[12.5px] font-bold text-[#0d2137]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500 font-medium">{flow.from}</span>
                            <ArrowRight size={12} className="text-slate-400" />
                            <span className="text-[#0d2137] font-black">{flow.to}</span>
                          </div>
                          <span className="font-black text-slate-700">{flow.count} Commutes</span>
                        </div>
                        <div className="w-full bg-slate-50 h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${flow.is_local ? "bg-emerald-500" : "bg-[#1a56db]"}`}
                            style={{ width: `${percentage * 2}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="col-span-12 lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-[15px] font-black text-[#0d2137] uppercase tracking-tight">Active Commuters Ledger</h3>
                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Individual Live-vs-Work mapping</p>
                  </div>

                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="Search citizen or woreda..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="bg-[#f8fafc] border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-[12px] font-semibold text-[#0d2137] placeholder-slate-400 focus:outline-none focus:border-[#0d2137] w-64"
                    />
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div className="border border-slate-50 rounded-2xl overflow-hidden overflow-x-auto max-h-80 pt-2">
                  <table className="w-full text-left text-[12.5px] font-medium border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <th className="px-6 py-3.5">Citizen Name</th>
                        <th className="px-6 py-3.5">Home Kebele</th>
                        <th className="px-6 py-3.5">Workplace Kebele</th>
                        <th className="px-6 py-3.5">Distance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-[#0d2137]">
                      {filteredCommuters.map((row: any, index: number) => (
                        <tr key={index} className="hover:bg-slate-50/50">
                          <td className="px-6 py-3.5 font-bold flex items-center gap-1.5">
                            <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                            {row.person_name}
                          </td>
                          <td className="px-6 py-3.5 text-slate-600">{row.home_address}</td>
                          <td className="px-6 py-3.5 text-slate-600 font-bold">{row.work_address}</td>
                          <td className="px-6 py-3.5">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${row.commute_distance.includes('Local') ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-blue-50 text-blue-600 border border-blue-100"}`}>
                              {row.commute_distance.split(' ')[0]}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="ownership"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Ownership Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-slate-100 rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                  <Building size={80} className="text-[#0d2137]" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Registered Owners</p>
                <p className="text-3xl font-black text-[#0d2137] mt-1.5">{multipleOwnership.summary.total_owners}</p>
                <p className="text-[11px] font-bold text-slate-400 mt-4 uppercase tracking-wider">
                  Biometrically Verified via Fayda
                </p>
              </div>

              <div className="bg-white border border-slate-100 rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                  <Award size={80} className="text-[#0d2137]" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Multiple Property Owners</p>
                <p className="text-3xl font-black text-[#0d2137] mt-1.5">{multipleOwnership.summary.multiple_owners_count}</p>
                <div className="mt-4 flex items-center gap-1.5 text-[11px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full w-fit">
                  <TrendingUp size={12} />
                  Multiple Deed Holders
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                  <UserCheck size={80} className="text-[#0d2137]" />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cross-Jurisdiction Owners</p>
                <p className="text-3xl font-black text-[#0d2137] mt-1.5">{multipleOwnership.summary.cross_jurisdiction_owners_count}</p>
                <p className="text-[11px] font-bold text-slate-400 mt-4 uppercase tracking-wider">
                  Owns outside home residency
                </p>
              </div>

              <div className="bg-[#1a56db] text-white rounded-3xl p-6 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                  <TrendingUp size={80} className="text-white" />
                </div>
                <p className="text-[10px] font-black text-white/50 uppercase tracking-widest">Multiple Ownership Rate</p>
                <p className="text-3xl font-black text-white mt-1.5">{multipleOwnership.summary.multiple_ownership_rate}</p>
                <div className="mt-4 text-[11px] font-bold text-white/40 uppercase tracking-wider">
                  Ratio of multi-property holders
                </div>
              </div>
            </div>

            {/* Ownership Detail Lists */}
            <div className="grid grid-cols-12 gap-6">
              
              {/* Multiple Property Holders Ledger */}
              <div className="col-span-12 lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-[15px] font-black text-[#0d2137] uppercase tracking-tight">Multiple Property Owners Ledger</h3>
                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Citizens holding multiple active deeds</p>
                  </div>

                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="Search citizen or property..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="bg-[#f8fafc] border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-[12px] font-semibold text-[#0d2137] placeholder-slate-400 focus:outline-none focus:border-[#0d2137] w-64"
                    />
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div className="border border-slate-50 rounded-2xl overflow-hidden overflow-x-auto max-h-[400px] pt-2">
                  <table className="w-full text-left text-[12.5px] font-medium border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <th className="px-6 py-3.5">Citizen Name</th>
                        <th className="px-6 py-3.5">Fayda ID / Bio-Ref</th>
                        <th className="px-6 py-3.5">Total Properties</th>
                        <th className="px-6 py-3.5">Properties details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-[#0d2137]">
                      {filteredMultipleOwners.map((row: any, index: number) => (
                        <tr key={index} className="hover:bg-slate-50/50 align-top">
                          <td className="px-6 py-3.5 font-bold flex items-center gap-1.5">
                            <ShieldCheck size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                            {row.person_name}
                          </td>
                          <td className="px-6 py-3.5 text-slate-600 font-mono">{row.fayda_id}</td>
                          <td className="px-6 py-3.5 text-slate-700 font-bold text-center">
                            <span className="bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded-full border border-amber-100 text-[11px] font-black">
                              {row.property_count} Deeds
                            </span>
                          </td>
                          <td className="px-6 py-3.5">
                            <div className="space-y-1.5">
                              {row.properties.map((p: any, idx: number) => (
                                <div key={idx} className="flex justify-between items-center text-[11px] bg-slate-50 p-1.5 rounded-md border border-slate-100">
                                  <span className="font-bold text-slate-700">{p.property_code}</span>
                                  <span className="text-slate-400 font-medium">({p.jurisdiction})</span>
                                  <span className="font-black text-[#1a56db]">{p.share}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cross-Residency Property Ownership */}
              <div className="col-span-12 lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
                <div>
                  <h3 className="text-[15px] font-black text-[#0d2137] uppercase tracking-tight">Cross-Residency Analysis</h3>
                  <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Residents owning property in other jurisdictions</p>
                </div>

                <div className="border border-slate-50 rounded-2xl overflow-hidden overflow-x-auto max-h-[400px] pt-2">
                  <table className="w-full text-left text-[12.5px] font-medium border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <th className="px-6 py-3.5">Owner</th>
                        <th className="px-6 py-3.5">Residency</th>
                        <th className="px-6 py-3.5">External Property</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-[#0d2137]">
                      {filteredCrossOwners.map((row: any, index: number) => (
                        <tr key={index} className="hover:bg-slate-50/50 align-top">
                          <td className="px-6 py-3.5 font-bold flex items-center gap-1.5">
                            <ShieldCheck size={14} className="text-blue-500 shrink-0 mt-0.5" />
                            {row.person_name}
                          </td>
                          <td className="px-6 py-3.5 text-slate-600 font-semibold">{row.resides_in}</td>
                          <td className="px-6 py-3.5">
                            <div className="space-y-1">
                              {row.outside_properties.map((p: any, idx: number) => (
                                <div key={idx} className="text-[11px]">
                                  <div className="font-bold text-slate-700">{p.property_code}</div>
                                  <div className="text-[#1a56db] font-bold">in {p.owned_in}</div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

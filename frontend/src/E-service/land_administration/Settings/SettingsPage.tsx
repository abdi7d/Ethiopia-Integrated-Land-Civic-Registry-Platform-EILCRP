import * as React from "react";
import { 
  Settings, Layers, MapPin, Shield, Bell, 
  Database, Globe, Save, RefreshCcw, CheckCircle2,
  ChevronRight, Info, AlertTriangle
} from "lucide-react";
import { useSystemRoot, useUpdateSystemRoot } from "../../../hooks/useSystemSettings";
import { CascadingJurisdictionSelect } from "./CascadingJurisdictionSelect";
import { jurisdictionApi } from "../../../api/jurisdictions";
import { cn } from "../../../lib/utils";
import toast from "react-hot-toast";

const SETTINGS_SECTIONS = [
  { id: "hierarchy", label: "System Hierarchy", icon: Layers, description: "Administrative scoping & levels" },
  { id: "account", label: "Account Settings", icon: Shield, description: "Security and preferences" },
  { id: "notifications", label: "Notifications", icon: Bell, description: "Email and system alerts" },
  { id: "backup", label: "Data & Backup", icon: Database, description: "Export and maintenance" },
];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = React.useState("hierarchy");
  const { data: systemRoot, isLoading: rootLoading } = useSystemRoot();
  const updateRootMut = useUpdateSystemRoot();
  const [proposedRootId, setProposedRootId] = React.useState<number | null>(null);

  const handleSetRoot = async (jurisdictionId: number | null) => {
    try {
      await updateRootMut.mutateAsync(jurisdictionId);
      toast.success("System scope updated successfully");
    } catch (error) {
      toast.error("Failed to update system scope");
    }
  };

  return (
    <div className="flex flex-col h-full gap-6 max-w-[1400px]">
      <div>
        <h1 className="text-[20px] font-bold text-[#0d2137]">Settings</h1>
        <p className="text-[12.5px] text-slate-500 mt-0.5">Manage system configuration and preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Settings Sidebar */}
        <div className="w-full lg:w-[280px] shrink-0 bg-white border border-[#e2e8f0] overflow-hidden">
          <nav className="divide-y divide-[#f1f5f9]">
            {SETTINGS_SECTIONS.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-5 py-4 text-left transition-all",
                  activeSection === section.id
                    ? "bg-[#f8fafc] border-l-4 border-[#1a56db]"
                    : "hover:bg-[#f8fafc] border-l-4 border-transparent"
                )}
              >
                <div className={cn(
                  "shrink-0 w-8 h-8 flex items-center justify-center rounded-lg",
                  activeSection === section.id ? "bg-[#1a56db] text-white" : "bg-slate-100 text-slate-500"
                )}>
                  <section.icon size={16} />
                </div>
                <div className="min-w-0">
                  <p className={cn(
                    "text-[13.5px] font-bold",
                    activeSection === section.id ? "text-[#1a56db]" : "text-[#0d2137]"
                  )}>
                    {section.label}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{section.description}</p>
                </div>
                {activeSection === section.id && (
                  <ChevronRight size={14} className="ml-auto text-[#1a56db]" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Settings Content */}
        <div className="flex-1 min-w-0 bg-white border border-[#e2e8f0] self-stretch">
          {activeSection === "hierarchy" && (
            <div className="p-6 space-y-8">
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-[#0d2137]">System Hierarchy & Scoping</h3>
                <p className="text-[12.5px] text-slate-500">
                  Define the root administrative level for the entire system operation. 
                  This will hide higher-level structures and limit data flow.
                </p>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 flex gap-3">
                <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[12px] text-amber-800 leading-relaxed">
                  <p className="font-bold mb-1">Important Note</p>
                  Changing the system root will immediately affect what all users see. 
                  If you select a Sub City, users will only be able to operate within that Sub City's jurisdiction.
                </div>
              </div>

              <div className="space-y-4">
                <label className="block text-[13px] font-bold text-[#0d2137]">
                  Selected Administrative Level (System Root)
                </label>
                
                {rootLoading ? (
                  <div className="h-12 bg-slate-50 animate-pulse border border-slate-100" />
                ) : (
                  <div className="space-y-6">
                    {systemRoot && (
                      <div className="flex items-center gap-4 p-4 bg-[#f0fdf4] border border-[#16a34a]">
                        <div className="w-10 h-10 rounded-full bg-[#16a34a]/10 flex items-center justify-center text-[#16a34a]">
                          <MapPin size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-bold text-[#14532d]">Current: {systemRoot.name || "Unknown Jurisdiction"}</p>
                          <p className="text-[11px] text-[#16a34a] font-medium uppercase tracking-wider">
                            {(systemRoot.type || "unknown").replace("_", " ")} • LEVEL {systemRoot.level ?? "?"}
                          </p>
                        </div>
                        <button
                          onClick={() => handleSetRoot(null)}
                          className="px-4 py-2 text-[12px] font-bold text-[#14532d] hover:bg-[#16a34a]/10 transition-colors"
                        >
                          RESET TO DEFAULT
                        </button>
                      </div>
                    )}
                    
                    <div className="p-5 border border-[#e2e8f0] bg-[#f8fafc] space-y-5 rounded-md">
                      <div>
                        <h4 className="text-[13px] font-bold text-[#0d2137]">Change System Root</h4>
                        <p className="text-[11px] text-slate-500">Select a new jurisdiction hierarchy to set as the system root. This will change the scoping for all users.</p>
                      </div>
                      
                      <CascadingJurisdictionSelect onSelectionComplete={setProposedRootId} />
                      
                      <div className="pt-3 border-t border-[#e2e8f0] flex justify-end">
                        <button
                          onClick={() => handleSetRoot(proposedRootId)}
                          disabled={proposedRootId === null || proposedRootId === systemRoot?.id || updateRootMut.isPending}
                          className="flex items-center gap-2 px-5 py-2.5 text-[12.5px] font-bold text-white bg-[#1a56db] hover:bg-[#1648c0] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors rounded-sm shadow-sm"
                        >
                          {updateRootMut.isPending ? <RefreshCcw size={14} className="animate-spin" /> : <Save size={14} />}
                          Apply New System Root
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-[#f1f5f9]">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-50 text-[#1a56db] rounded-lg shrink-0">
                    <Globe size={16} />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-[#0d2137]">Global Data Flow</p>
                    <p className="text-[12px] text-slate-500 mt-1">
                      When a root is selected, the following operations are affected:
                    </p>
                    <ul className="mt-3 space-y-2">
                      {[
                        "Dashboard statistics only show data for the selected root.",
                        "Jurisdiction tree starts from the selected root.",
                        "Higher-level administrative units are hidden from all selectors.",
                        "New registrations (Roads, Blocks) are automatically scoped."
                      ].map((item, i) => (
                        <li key={i} className="flex items-center gap-2 text-[12px] text-slate-600">
                          <CheckCircle2 size={12} className="text-[#16a34a] shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection !== "hierarchy" && (
            <div className="p-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                <Settings size={32} />
              </div>
              <div>
                <p className="text-[16px] font-bold text-[#0d2137]">Under Development</p>
                <p className="text-[12.5px] text-slate-500">This settings section will be available in a future update.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

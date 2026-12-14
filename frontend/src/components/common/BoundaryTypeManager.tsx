import * as React from "react";
import { useForm } from "react-hook-form";
import { Plus, Layers, Search, Trash2, Shield, MapPin, X, CheckCircle2 } from "lucide-react";
import { useBoundaryTypes } from "@/hooks/useBoundaryTypes";
import SlideOver from "@/E-service/land_administration/PropertyRegistration/shared/SlideOver";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import toast from "react-hot-toast";

export interface BoundaryTypeManagerProps {
  isOpen?: boolean;
  onClose?: () => void;
  isStandalone?: boolean;
}

export function BoundaryTypeManager({ isOpen = true, onClose, isStandalone = false }: BoundaryTypeManagerProps) {
  const {
    landmarkTypes,
    legalStatuses,
    isLoading,
    createLandmarkType,
    isCreatingLandmark,
    deleteLandmarkType,
    createLegalStatus,
    isCreatingStatus,
    deleteLegalStatus,
  } = useBoundaryTypes();

  const [activeTab, setActiveTab] = React.useState<"landmarks" | "statuses">("landmarks");
  const [search, setSearch] = React.useState("");

  // Landmark form
  const landmarkForm = useForm<{ name: string; description: string }>({
    defaultValues: { name: "", description: "" },
  });

  // Legal status form
  const statusForm = useForm<{ name: string; color: string; description: string }>({
    defaultValues: { name: "", color: "#16a34a", description: "" },
  });

  const handleCreateLandmark = async (values: { name: string; description: string }) => {
    if (!values.name.trim()) return;
    try {
      await createLandmarkType({ name: values.name.trim(), description: values.description });
      toast.success(`Created landmark type: ${values.name}`);
      landmarkForm.reset();
    } catch {
      toast.error("Failed to create landmark type");
    }
  };

  const handleCreateStatus = async (values: { name: string; color: string; description: string }) => {
    if (!values.name.trim()) return;
    try {
      await createLegalStatus({ name: values.name.trim(), color: values.color, description: values.description });
      toast.success(`Created legal status: ${values.name}`);
      statusForm.reset();
    } catch {
      toast.error("Failed to create legal status");
    }
  };

  const handleDeleteLandmark = async (id: number, name: string) => {
    if (!window.confirm(`Delete landmark type "${name}"?`)) return;
    try {
      await deleteLandmarkType(id);
      toast.success("Landmark type deleted");
    } catch {
      toast.error("Failed to delete landmark type");
    }
  };

  const handleDeleteStatus = async (id: number, name: string) => {
    if (!window.confirm(`Delete legal status "${name}"?`)) return;
    try {
      await deleteLegalStatus(id);
      toast.success("Legal status deleted");
    } catch {
      toast.error("Failed to delete legal status");
    }
  };

  const filteredLandmarks = React.useMemo(() => {
    return landmarkTypes.filter(
      (l) => l.name.toLowerCase().includes(search.toLowerCase()) || (l.description && l.description.toLowerCase().includes(search.toLowerCase()))
    );
  }, [landmarkTypes, search]);

  const filteredStatuses = React.useMemo(() => {
    return legalStatuses.filter(
      (s) => s.name.toLowerCase().includes(search.toLowerCase()) || (s.description && s.description.toLowerCase().includes(search.toLowerCase()))
    );
  }, [legalStatuses, search]);

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Configuration" },
    { label: "Boundary Type Management", isLast: true },
  ];

  const content = (
    <div className="flex flex-col h-full space-y-4">
      {!isStandalone && (
        <div className="flex items-center justify-between border-b border-[#edf2f4] pb-3">
          <div>
            <h1 className="text-base font-black text-app-dark uppercase tracking-tight flex items-center gap-2">
              <Layers size={18} className="text-app-dark" />
              Manage Boundary Types & Statuses
            </h1>
            <p className="text-[11px] text-app-muted">Dynamically configure boundary landmark types & legal statuses</p>
          </div>
        </div>
      )}

      {/* Tab Selection */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100/70 rounded-none w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("landmarks")}
          className={`px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider transition-all rounded-none cursor-pointer ${
            activeTab === "landmarks"
              ? "bg-white text-app-dark shadow-2xs font-black"
              : "text-[#64748b] hover:text-app-dark hover:bg-white/50 font-bold"
          }`}
        >
          Landmark Types ({landmarkTypes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("statuses")}
          className={`px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider transition-all rounded-none cursor-pointer ${
            activeTab === "statuses"
              ? "bg-white text-app-dark shadow-2xs font-black"
              : "text-[#64748b] hover:text-app-dark hover:bg-white/50 font-bold"
          }`}
        >
          Legal Verification Statuses ({legalStatuses.length})
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search size={13} className="text-app-muted absolute left-2.5 top-2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${activeTab === "landmarks" ? "landmark types" : "legal statuses"}...`}
          className="w-full text-[11px] pl-7 pr-7 py-1.5 border border-slate-200 outline-none focus:border-[#2b2d42] rounded-none bg-white"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-2.5 top-2 text-app-muted hover:text-app-dark cursor-pointer"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Tab Content: Landmark Types */}
      {activeTab === "landmarks" && (
        <div className="flex-1 flex flex-col space-y-4 min-h-0 overflow-y-auto no-scrollbar">
          {/* Create Landmark Form */}
          <form onSubmit={landmarkForm.handleSubmit(handleCreateLandmark)} className="p-3 bg-slate-50 border border-[#8d99ae]/30 space-y-2.5 rounded-none">
            <h4 className="text-[11px] font-bold text-app-dark uppercase">Add New Boundary Landmark Type</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <input
                {...landmarkForm.register("name", { required: true })}
                placeholder="enter landmark type (e.g. Concrete Pillar)..."
                className="border border-[#8d99ae]/30 px-3 py-1.5 text-[12px] outline-none focus:border-[#2b2d42] rounded-none text-app-dark"
              />
              <input
                {...landmarkForm.register("description")}
                placeholder="optional description..."
                className="border border-[#8d99ae]/30 px-3 py-1.5 text-[12px] outline-none focus:border-[#2b2d42] rounded-none text-app-dark"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isCreatingLandmark}
                className="px-4 py-1.5 bg-[#ef233c] hover:bg-[#d90429] text-white font-bold text-[11px] disabled:opacity-50 rounded-none cursor-pointer"
              >
                {isCreatingLandmark ? "Saving..." : "+ Create Landmark Type"}
              </button>
            </div>
          </form>

          {/* Landmarks List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredLandmarks.map((item) => (
              <div key={item.id} className="p-3 bg-white border border-[#8d99ae]/30 flex items-center justify-between rounded-none hover:border-[#2b2d42]/40 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-app-dark" />
                    <span className="text-[12.5px] font-bold text-app-dark">{item.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-app-muted">Code: {item.code}</span>
                  {item.description && (
                    <p className="text-[11px] text-app-muted mt-0.5">{item.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteLandmark(item.id, item.name)}
                  className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-none transition-colors cursor-pointer"
                  title="Delete Landmark Type"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab Content: Legal Statuses */}
      {activeTab === "statuses" && (
        <div className="flex-1 flex flex-col space-y-4 min-h-0 overflow-y-auto no-scrollbar">
          {/* Create Legal Status Form */}
          <form onSubmit={statusForm.handleSubmit(handleCreateStatus)} className="p-3 bg-slate-50 border border-[#8d99ae]/30 space-y-2.5 rounded-none">
            <h4 className="text-[11px] font-bold text-app-dark uppercase">Add New Legal Verification Status</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <input
                {...statusForm.register("name", { required: true })}
                placeholder="enter legal status (e.g. Cadastrally Verified)..."
                className="border border-[#8d99ae]/30 px-3 py-1.5 text-[12px] outline-none focus:border-[#2b2d42] rounded-none text-app-dark"
              />
              <input
                {...statusForm.register("description")}
                placeholder="optional description..."
                className="border border-[#8d99ae]/30 px-3 py-1.5 text-[12px] outline-none focus:border-[#2b2d42] rounded-none text-app-dark"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isCreatingStatus}
                className="px-4 py-1.5 bg-[#ef233c] hover:bg-[#d90429] text-white font-bold text-[11px] disabled:opacity-50 rounded-none cursor-pointer"
              >
                {isCreatingStatus ? "Saving..." : "+ Add Status"}
              </button>
            </div>
          </form>

          {/* Legal Statuses List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredStatuses.map((item) => (
              <div key={item.id} className="p-3 bg-white border border-[#8d99ae]/30 flex items-center justify-between rounded-none hover:border-[#2b2d42]/40 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <Shield size={14} className="text-app-dark" />
                    <span className="text-[12.5px] font-bold text-app-dark">{item.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-app-muted">Code: {item.code}</span>
                  {item.description && (
                    <p className="text-[11px] text-app-muted mt-0.5">{item.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteStatus(item.id, item.name)}
                  className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-none transition-colors cursor-pointer"
                  title="Delete Legal Status"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (isStandalone) {
    return <div className="w-full max-w-full space-y-4">{content}</div>;
  }

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose || (() => {})}
      title={<Breadcrumb items={breadcrumbItems} onBack={onClose} className="border-none pb-0 py-0" />}
      width="lg"
    >
      {content}
    </SlideOver>
  );
}

export default BoundaryTypeManager;

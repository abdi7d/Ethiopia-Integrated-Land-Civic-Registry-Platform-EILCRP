import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FileStack,
  Tag,
  Layers,
  FolderTree,
  Map,
  GitMerge,
  Scissors,
  ArrowLeftRight,
  AlertOctagon,
  ChevronRight,
  History,
  ShieldAlert,
} from "lucide-react";
import { useJurisdictions, useJurisdiction } from "@/hooks/useJurisdictions";
import type { ChangeOrderType, JurisdictionChangeOrder } from "@/api/changeOrders";
import Breadcrumb from "@/components/common/Breadcrumb";
import {
  RenameOperationWizard,
  ReclassifyOperationWizard,
  ReparentOperationWizard,
  BoundaryRevisionWizard,
  MergeOperationWizard,
  SplitOperationWizard,
  PartialTransferWizard,
  DissolveActivateWizard,
} from "./wizards";

interface OperationOption {
  type: ChangeOrderType;
  title: string;
  badge: string;
  description: string;
  icon: React.ElementType;
}

const OPERATION_CATALOG: OperationOption[] = [
  {
    type: "rename",
    title: "Rename Unit",
    badge: "Nomenclature",
    description: "Update official legal name and administrative code with historical snapshot preservation.",
    icon: Tag,
  },
  {
    type: "reclassify",
    title: "Reclassify Tier",
    badge: "Hierarchy Type",
    description: "Transition jurisdiction to a new administrative tier (e.g. Woreda → City Administration).",
    icon: Layers,
  },
  {
    type: "reparent",
    title: "Reparent Subtree",
    badge: "Jurisdiction Move",
    description: "Transfer entire jurisdiction subtree under a new parent with automatic path code cascade.",
    icon: FolderTree,
  },
  {
    type: "boundary_revision",
    title: "Boundary Demarcation",
    badge: "GIS Revision",
    description: "Update perimeter polygon coordinates and cadastral bounding box via GIS Spatial Map Engine.",
    icon: Map,
  },
  {
    type: "merge",
    title: "Administrative Merge",
    badge: "Consolidation",
    description: "Merge multiple predecessor jurisdictions into a single successor with lineage genealogy tracking.",
    icon: GitMerge,
  },
  {
    type: "split",
    title: "Territorial Split",
    badge: "Partition",
    description: "Partition a predecessor jurisdiction into two or more distinct successor administrative entities.",
    icon: Scissors,
  },
  {
    type: "partial_transfer",
    title: "Partial Territory Transfer",
    badge: "Land Shift",
    description: "Cede demarcated territory from source jurisdiction to an adjacent destination jurisdiction.",
    icon: ArrowLeftRight,
  },
  {
    type: "dissolution",
    title: "Dissolve / Reactivate",
    badge: "Lifecycle",
    description: "Decommission or reinstate an administrative jurisdiction while maintaining temporal lineage.",
    icon: AlertOctagon,
  },
];

export default function ChangeOrderCreatePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialJurisdictionPublicId = searchParams.get("jurisdiction_public_id") || undefined;
  const initialJurisdictionId = searchParams.get("jurisdiction_id")
    ? Number(searchParams.get("jurisdiction_id"))
    : undefined;
  const initialChangeType = (searchParams.get("change_type") as ChangeOrderType) || "rename";

  const [changeType, setChangeType] = React.useState<ChangeOrderType>(initialChangeType);
  const [jurisdictionId, setJurisdictionId] = React.useState<number | undefined>(initialJurisdictionId);

  const { data: jurisdictionsData, isLoading: isLoadingJurisdictions } = useJurisdictions({ all: true });
  const allJurisdictions = jurisdictionsData?.data || [];

  React.useEffect(() => {
    if (initialJurisdictionPublicId && allJurisdictions.length > 0 && !jurisdictionId) {
      const match = allJurisdictions.find((j) => j.public_id === initialJurisdictionPublicId);
      if (match) {
        setJurisdictionId(match.id);
      }
    }
  }, [initialJurisdictionPublicId, allJurisdictions, jurisdictionId]);

  const { data: selectedJurisdiction } = useJurisdiction(jurisdictionId);

  const handleSelectOperation = (op: ChangeOrderType) => {
    setChangeType(op);
    setSearchParams((prev) => {
      prev.set("change_type", op);
      return prev;
    });
  };

  const handleSuccess = (order: JurisdictionChangeOrder) => {
    navigate(`/la/change-orders/${order.id}`);
  };

  const handleCancel = () => {
    navigate(-1);
  };

  const currentOpMeta = OPERATION_CATALOG.find((o) => o.type === changeType) || OPERATION_CATALOG[0];
  const OpIcon = currentOpMeta.icon;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* 1. Breadcrumb Line */}
      <Breadcrumb
        items={[
          { label: "Land Administration", onClick: () => navigate("/la") },
          { label: "Jurisdictions", onClick: () => navigate("/la/dashboard/jurisdictions") },
          { label: "Change Orders", onClick: () => navigate("/la/change-orders") },
          { label: "New Administrative Change Order" },
        ]}
        onBack={() => navigate(-1)}
        canBack={true}
      />

      {/* 2. Thin Dark Navy Hero Banner */}
      <div className="bg-app-dark text-white relative overflow-hidden">
        {/* World Map Dotted Pattern Mask */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center space-x-2 text-xs uppercase tracking-widest text-slate-300 font-mono font-semibold">
                <FileStack className="w-3.5 h-3.5 text-app-accent" />
                <span>JSRP Sovereign Administrative Registry</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white">
                Initiate Administrative Change Order
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                Execute legal proclamations, spatial boundary demarcations, territorial splits, merges, and structural hierarchy realignments with cryptographic versioning.
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => navigate("/la/change-orders")}
                className="inline-flex items-center space-x-2 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-none transition-colors"
              >
                <History className="w-3.5 h-3.5 text-app-accent" />
                <span>Change Order Register</span>
              </button>
            </div>
          </div>
        </div>

        {/* Attached Zero-Gap Stat Bar */}
        <div className="border-t border-slate-700 bg-slate-900/90 text-slate-300 text-xs px-4 sm:px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-6">
              <div>
                Active Registry Nodes: <span className="font-bold text-white font-mono">{allJurisdictions.length}</span>
              </div>
              <div className="hidden sm:inline">
                Versioning Engine: <span className="font-bold text-app-accent">Temporal Hierarchy Snapshots</span>
              </div>
              <div className="hidden md:inline">
                Spatial Engine: <span className="font-bold text-white">WGS84 High-Precision Polygons</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              Audit Standard: Gazetted Decree Binding
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Body Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Operation Mode Selector Catalog */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-app-dark">
              Select Change Operation Workflow
            </h2>
            <span className="text-xs text-app-muted font-medium">
              8 Dedicated Workflows Available
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {OPERATION_CATALOG.map((op) => {
              const isSelected = changeType === op.type;
              const Icon = op.icon;
              return (
                <div
                  key={op.type}
                  onClick={() => handleSelectOperation(op.type)}
                  className={`p-4 border rounded-none cursor-pointer transition-all ${
                    isSelected
                      ? "bg-white border-app-accent shadow-sm border-l-4 border-l-app-accent"
                      : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div
                      className={`p-2 rounded-none ${
                        isSelected ? "bg-app-accent text-white" : "bg-slate-100 text-app-dark"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-none font-mono ${
                        isSelected
                          ? "bg-red-50 text-app-accent border border-red-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {op.badge}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-app-dark">{op.title}</div>
                  <div className="text-xs text-app-muted mt-1 leading-relaxed line-clamp-2">
                    {op.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Workflow Header & Stepper */}
        <div className="bg-white border border-slate-200 rounded-none shadow-sm">
          <div className="px-5 py-4 bg-slate-300 border-b border-app-muted text-app-dark flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-app-dark text-white rounded-none">
                <OpIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-app-dark">
                  {currentOpMeta.title} Workflow
                </h3>
                <div className="text-xs text-slate-700">
                  {currentOpMeta.description}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-xs font-mono font-bold bg-white/70 px-3 py-1 border border-slate-400">
              <span>Step 1: Configure</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span>Step 2: Proclamation</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span>Step 3: Impact Preview</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span>Step 4: Execute</span>
            </div>
          </div>

          {/* Workflow Form Container */}
          <div className="p-6 bg-slate-50/50">
            {isLoadingJurisdictions ? (
              <div className="p-12 text-center text-xs text-app-muted">
                Loading jurisdiction registry hierarchy...
              </div>
            ) : (
              <>
                {changeType === "rename" && (
                  <RenameOperationWizard
                    jurisdictions={allJurisdictions}
                    selectedJurisdiction={selectedJurisdiction}
                    onSelectJurisdiction={setJurisdictionId}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}

                {changeType === "reclassify" && (
                  <ReclassifyOperationWizard
                    jurisdictions={allJurisdictions}
                    selectedJurisdiction={selectedJurisdiction}
                    onSelectJurisdiction={setJurisdictionId}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}

                {changeType === "reparent" && (
                  <ReparentOperationWizard
                    jurisdictions={allJurisdictions}
                    selectedJurisdiction={selectedJurisdiction}
                    onSelectJurisdiction={setJurisdictionId}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}

                {changeType === "boundary_revision" && (
                  <BoundaryRevisionWizard
                    jurisdictions={allJurisdictions}
                    selectedJurisdiction={selectedJurisdiction}
                    onSelectJurisdiction={setJurisdictionId}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}

                {changeType === "merge" && (
                  <MergeOperationWizard
                    jurisdictions={allJurisdictions}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}

                {changeType === "split" && (
                  <SplitOperationWizard
                    jurisdictions={allJurisdictions}
                    selectedJurisdiction={selectedJurisdiction}
                    onSelectJurisdiction={setJurisdictionId}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}

                {changeType === "partial_transfer" && (
                  <PartialTransferWizard
                    jurisdictions={allJurisdictions}
                    selectedJurisdiction={selectedJurisdiction}
                    onSelectJurisdiction={setJurisdictionId}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}

                {(changeType === "dissolution" || changeType === "activation") && (
                  <DissolveActivateWizard
                    jurisdictions={allJurisdictions}
                    selectedJurisdiction={selectedJurisdiction}
                    onSelectJurisdiction={setJurisdictionId}
                    onSuccess={handleSuccess}
                    onCancel={handleCancel}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

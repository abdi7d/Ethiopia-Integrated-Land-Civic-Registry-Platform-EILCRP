import * as React from "react";
import { X, Search, ChevronRight, ChevronDown, Check, GitBranch, FolderOpen, Layers } from "lucide-react";
import type { Jurisdiction } from "@/api/jurisdictions";

interface HierarchyFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedJurisdictionId?: number;
  onSelectJurisdiction: (jurisdictionId: number | undefined, jurisdictionName?: string) => void;
  treeData?: Jurisdiction[];
  isLoading?: boolean;
}

function FilterTreeNode({
  node,
  depth,
  selectedId,
  onSelect,
  searchTerm,
}: {
  node: Jurisdiction;
  depth: number;
  selectedId?: number;
  onSelect: (node: Jurisdiction) => void;
  searchTerm: string;
}) {
  const children = node.children ?? [];
  const hasChildren = children.length > 0;
  const isSelected = Number(selectedId) === Number(node.id);
  const matches = searchTerm
    ? node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (node.code && node.code.toLowerCase().includes(searchTerm.toLowerCase()))
    : false;

  const [expanded, setExpanded] = React.useState(depth < 2 || matches);

  React.useEffect(() => {
    if (searchTerm && matches) {
      setExpanded(true);
    }
  }, [searchTerm, matches]);

  return (
    <div className="select-none">
      <div
        onClick={() => onSelect(node)}
        className={`flex items-center justify-between px-3 py-2 text-[12px] border transition-all cursor-pointer rounded-none my-1 ${
          isSelected
            ? "bg-slate-100 border-l-[3.5px] border-[#8d99ae] text-app-dark font-bold shadow-xs"
            : "bg-white border-[#edf2f4] hover:bg-slate-50 text-app-dark"
        }`}
        style={{ marginLeft: `${depth * 18}px` }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((v) => !v);
              }}
              className="p-0.5 text-app-muted hover:text-app-dark transition-colors shrink-0"
            >
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : (
            <span className="w-3.5 text-app-muted font-mono text-[10px] shrink-0">└─</span>
          )}

          <span className="font-mono text-[10.5px] font-bold px-1.5 py-0.5 bg-slate-100 text-app-dark uppercase tracking-wider shrink-0 border border-[#8d99ae]/20">
            {node.type ? node.type.toUpperCase() : "LEVEL"}
          </span>

          <span className={`truncate ${isSelected ? "font-extrabold text-app-dark" : "font-semibold"}`}>
            {node.name}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 pl-2">
          {node.code && (
            <span className="font-mono text-[10px] text-app-muted font-bold">
              {node.code}
            </span>
          )}
          {isSelected && (
            <div className="w-5 h-5 bg-app-success text-white flex items-center justify-center rounded-none shadow-xs">
              <Check size={12} />
            </div>
          )}
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="border-l border-dashed border-[#8d99ae]/40 ml-4 pl-1">
          {children.map((child) => (
            <FilterTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              searchTerm={searchTerm}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function HierarchyFilterModal({
  isOpen,
  onClose,
  selectedJurisdictionId,
  onSelectJurisdiction,
  treeData = [],
  isLoading = false,
}: HierarchyFilterModalProps) {
  const [searchTerm, setSearchTerm] = React.useState("");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white border border-[#2b2d42]/30 shadow-2xl w-full max-w-md rounded-none overflow-hidden flex flex-col max-h-[70vh]">
        
        {/* Modal Header */}
        <div className="px-4 py-3 bg-[#2b2d42] text-white border-b border-[#8d99ae]/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <GitBranch size={15} className="text-app-accent" />
            <div>
              <h3 className="text-[12px] font-black uppercase tracking-wider text-white">
                Jurisdiction Hierarchy Selection
              </h3>
              <p className="text-[10.5px] text-[#edf2f4]/70 font-medium">
                Select any municipal node to filter subtree records.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-app-muted hover:text-white hover:bg-white/10 transition-colors cursor-pointer rounded-none"
          >
            <X size={15} />
          </button>
        </div>

        {/* Search Input Toolbar */}
        <div className="p-3 bg-slate-50 border-b border-[#edf2f4] shrink-0">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search jurisdiction by name or code..."
              className="w-full pl-8 pr-2.5 py-1.5 border border-[#8d99ae]/40 text-[11.5px] outline-none focus:border-[#ef233c] bg-white font-medium rounded-none"
            />
          </div>
        </div>

        {/* Tree Node Body (Scrollable) */}
        <div className="p-3 overflow-y-auto space-y-1 flex-1 no-scrollbar">
          {/* Top All Jurisdictions / Root Level option */}
          <div
            onClick={() => {
              onSelectJurisdiction(undefined, "All Jurisdictions");
              onClose();
            }}
            className={`flex items-center justify-between px-3 py-2 text-[12px] border transition-all cursor-pointer rounded-none mb-3 ${
              !selectedJurisdictionId
                ? "bg-slate-100 border-l-[3.5px] border-[#8d99ae] text-app-dark font-extrabold shadow-xs"
                : "bg-white border-[#edf2f4] hover:bg-slate-50 text-app-dark"
            }`}
          >
            <div className="flex items-center gap-2">
              <FolderOpen size={14} className="text-app-accent" />
              <span>All Municipal Jurisdictions (System Root)</span>
            </div>
            {!selectedJurisdictionId && (
              <span className="text-[10px] font-bold text-app-success bg-emerald-50 px-2 py-0.5 border border-emerald-200 uppercase">
                Active Filter
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-[12px] text-app-muted font-medium">
              Loading jurisdiction hierarchy...
            </div>
          ) : treeData.length === 0 ? (
            <div className="py-8 text-center text-[12px] text-app-muted font-medium">
              No jurisdiction tree nodes found.
            </div>
          ) : (
            treeData.map((node) => (
              <FilterTreeNode
                key={node.id}
                node={node}
                depth={0}
                selectedId={selectedJurisdictionId}
                onSelect={(selectedNode) => {
                  onSelectJurisdiction(selectedNode.id, selectedNode.name);
                  onClose();
                }}
                searchTerm={searchTerm}
              />
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-[#edf2f4] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectJurisdiction(undefined, "All Jurisdictions");
              onClose();
            }}
            className="px-3 py-1.5 text-[11px] font-bold text-app-accent border border-[#ef233c]/40 hover:bg-red-50 transition-colors cursor-pointer rounded-none uppercase tracking-wider"
          >
            Reset to System Root
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-[11.5px] font-bold text-white bg-[#2b2d42] hover:bg-[#ef233c] transition-colors cursor-pointer rounded-none uppercase tracking-wider shadow-xs"
          >
            Close Tree View
          </button>
        </div>

      </div>
    </div>
  );
}

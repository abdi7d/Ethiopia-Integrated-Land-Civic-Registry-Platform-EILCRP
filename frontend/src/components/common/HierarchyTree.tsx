import * as React from "react";
import { Search, ChevronRight, ChevronDown } from "lucide-react";
import OdaaLoader from "./OdaaLoader";

// ─── Generic Recursive Tree Node Component ─────────────────────────────────────

function TreeNode<T>({
  node,
  depth,
  activeId,
  getItemId,
  getItemName,
  getItemCode,
  getChildren,
  getChildrenCount,
  getItemDotColor,
  getItemTitle,
  onSelect,
  searchTerm,
  forceExpandState,
}: {
  node: T;
  depth: number;
  activeId?: string | number | null;
  getItemId: (item: T) => string | number;
  getItemName: (item: T) => string;
  getItemCode?: (item: T) => string;
  getChildren: (item: T) => T[] | undefined;
  getChildrenCount?: (item: T) => number | undefined;
  getItemDotColor?: (item: T) => string;
  getItemTitle?: (item: T) => string;
  onSelect: (item: T) => void;
  searchTerm: string;
  forceExpandState?: boolean | null;
}) {
  const nodeId = getItemId(node);
  const nodeName = getItemName(node);
  const nodeCode = getItemCode ? getItemCode(node) : "";
  const children = getChildren(node);
  const childrenCount = getChildrenCount ? getChildrenCount(node) : children?.length ?? 0;
  const dotColor = getItemDotColor ? getItemDotColor(node) : "#C1121F";
  const nodeTitle = getItemTitle ? getItemTitle(node) : nodeName;

  const hasChildren = (children?.length ?? 0) > 0;
  const isActive = String(activeId) === String(nodeId);
  const matches = searchTerm
    ? nodeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      nodeCode.toLowerCase().includes(searchTerm.toLowerCase())
    : false;
  const [open, setOpen] = React.useState(depth < 2);

  React.useEffect(() => {
    if (forceExpandState !== undefined && forceExpandState !== null) {
      setOpen(forceExpandState);
    }
  }, [forceExpandState]);

  React.useEffect(() => {
    if (searchTerm && matches) setOpen(true);
  }, [searchTerm, matches]);

  return (
    <div className="relative">
      <div
        className={`flex items-center select-none transition-all relative py-1 ${
          isActive
            ? "bg-slate-100 text-app-dark font-extrabold border-l-[3.5px] border-app-muted"
            : matches && searchTerm
            ? "bg-amber-50 text-amber-900 font-bold"
            : "hover:bg-slate-100 text-app-dark"
        }`}
        style={{ paddingLeft: `${4 + depth * 8}px`, paddingRight: 4 }}
        title={nodeTitle}
      >
        <button
          type="button"
          className="w-4 h-4 flex items-center justify-center shrink-0 text-slate-400 hover:text-slate-600 mr-0.5 rounded-none cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((o) => !o);
          }}
        >
          {hasChildren ? (
            open ? <ChevronDown size={11} className="text-slate-500" /> : <ChevronRight size={11} className="text-slate-400" />
          ) : (
            <span className="w-1 h-1 rounded-full bg-slate-300 inline-block" />
          )}
        </button>
        <div
          className="flex-1 flex items-center gap-1 py-0.5 cursor-pointer min-w-0"
          onClick={() => onSelect(node)}
        >
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: dotColor }} />
          <span className="text-[11.5px] truncate flex-1 leading-tight font-medium">
            {nodeName}
          </span>
          {(childrenCount ?? 0) > 0 && (
            <span className="text-[8.5px] font-bold text-slate-500 bg-slate-100 px-1 shrink-0 rounded-none">
              {childrenCount}
            </span>
          )}
        </div>
      </div>
      {open && hasChildren && (
        <div className="relative border-l border-slate-200 ml-4 pl-1">
          {children!.map((child) => (
            <TreeNode
              key={String(getItemId(child))}
              node={child}
              depth={depth + 1}
              activeId={activeId}
              getItemId={getItemId}
              getItemName={getItemName}
              getItemCode={getItemCode}
              getChildren={getChildren}
              getChildrenCount={getChildrenCount}
              getItemDotColor={getItemDotColor}
              getItemTitle={getItemTitle}
              onSelect={onSelect}
              searchTerm={searchTerm}
              forceExpandState={forceExpandState}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── HierarchyTree Component ──────────────────────────────────────────────────

export interface HierarchyTreeProps<T> {
  data: T | T[] | null | undefined;
  isLoading?: boolean;
  activeId?: string | number | null;
  getItemId: (item: T) => string | number;
  getItemName: (item: T) => string;
  getItemCode?: (item: T) => string;
  getChildren: (item: T) => T[] | undefined;
  getChildrenCount?: (item: T) => number | undefined;
  getItemDotColor?: (item: T) => string;
  getItemTitle?: (item: T) => string;
  onSelect: (item: T) => void;
  onClearFilter?: () => void;
  rootLabel?: string;
  selectedItemName?: string | null;
}

export function HierarchyTree<T>({
  data,
  isLoading = false,
  activeId,
  getItemId,
  getItemName,
  getItemCode,
  getChildren,
  getChildrenCount,
  getItemDotColor,
  getItemTitle,
  onSelect,
  onClearFilter,
  rootLabel = "Root",
  selectedItemName,
}: HierarchyTreeProps<T>) {
  const [treeSearch, setTreeSearch] = React.useState("");
  const [forceExpandState, setForceExpandState] = React.useState<boolean | null>(null);

  const roots: T[] = React.useMemo(() => {
    if (!data) return [];
    return Array.isArray(data) ? data : [data];
  }, [data]);

  return (
    <div className="bg-white border border-app-muted/30 shadow-xs flex flex-col h-full rounded-none">
      {/* Search Header */}
      <div className="p-2 border-b border-[#edf2f4] space-y-1.5">
        <div className="relative">
          <Search size={12} className="text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={treeSearch}
            onChange={(e) => setTreeSearch(e.target.value)}
            placeholder="Search hierarchy..."
            className="w-full text-xs pl-7 pr-2 py-1.5 border border-app-muted/30 outline-none focus:border-app-accent rounded-none bg-white placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold px-0.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setForceExpandState(true)}
              className="hover:text-app-accent hover:underline cursor-pointer"
            >
              Expand All
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => setForceExpandState(false)}
              className="hover:text-app-accent hover:underline cursor-pointer"
            >
              Collapse
            </button>
          </div>
          {selectedItemName && onClearFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className="text-app-accent hover:underline cursor-pointer"
            >
              Reset to Root
            </button>
          )}
        </div>
      </div>

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto p-1 text-xs no-scrollbar min-h-[350px] max-h-[600px]">
        {isLoading ? (
          <div className="py-8 flex justify-center items-center">
            <OdaaLoader size="sm" message="Loading Hierarchy Tree..." />
          </div>
        ) : roots.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-400">No nodes found</div>
        ) : (
          roots.map((rootNode) => (
            <TreeNode
              key={String(getItemId(rootNode))}
              node={rootNode}
              depth={0}
              activeId={activeId}
              getItemId={getItemId}
              getItemName={getItemName}
              getItemCode={getItemCode}
              getChildren={getChildren}
              getChildrenCount={getChildrenCount}
              getItemDotColor={getItemDotColor}
              getItemTitle={getItemTitle}
              onSelect={onSelect}
              searchTerm={treeSearch}
              forceExpandState={forceExpandState}
            />
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="p-2 bg-slate-100/60 border-t border-slate-100 text-[10.5px] text-slate-500 flex items-center justify-between font-semibold">
        <span>Root Scope: {rootLabel}</span>
      </div>
    </div>
  );
}

export default HierarchyTree;

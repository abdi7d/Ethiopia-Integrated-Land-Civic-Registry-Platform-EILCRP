import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  Compass, MapPin, Shield, Plus, Search, Trash2, Edit3,
  CheckCircle2, RefreshCcw, X, Check, Download, Columns3
} from "lucide-react";
import { useBoundaryTypes } from "@/hooks/useBoundaryTypes";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import { RowActionsMenu, type RowAction } from "@/E-service/land_administration/shared/RowActionsMenu";
import { TablePagination } from "@/E-service/land_administration/shared/TablePagination";
import { ColumnToggleMenu, type ColumnToggleItem } from "@/E-service/land_administration/shared/ColumnToggleMenu";
import toast from "react-hot-toast";

interface BoundaryItem {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
}

const DEFAULT_LANDMARKS: BoundaryItem[] = [
  { id: -1, code: "river", name: "River / Natural Waterway (Wonz)", description: "Natural waterbody boundary line" },
  { id: -2, code: "highway", name: "Major Highway / Road Axis", description: "Road right-of-way center line" },
  { id: -3, code: "pillars", name: "Surveyed Cadastral Pillars / Coordinates", description: "Surveyed monument pillars" },
  { id: -4, code: "ridge", name: "Topographic Ridge / Natural Feature", description: "Mountain or ridge watershed line" },
  { id: -5, code: "decree", name: "Joint Inter-Jurisdictional Legal Decree", description: "Gazetted legal agreement line" },
  { id: -6, code: "parcel_wall", name: "Property Parcel Edge / Wall", description: "Property boundary perimeter" },
  { id: -7, code: "railway", name: "Railway Line Right-of-Way", description: "Railway easement corridor" },
  { id: -8, code: "canal", name: "Canal / Irrigation Ditch", description: "Irrigation or drainage channel" },
  { id: -9, code: "forest", name: "Forest / Protected Nature Reserve", description: "Environmental reserve boundary" },
];

const DEFAULT_STATUSES: BoundaryItem[] = [
  { id: -1, code: "demarcated", name: "Demarcated & Cadastrally Verified", description: "Officially surveyed boundary" },
  { id: -2, code: "provisional", name: "Provisional Administrative Agreement", description: "Temporary working line" },
  { id: -3, code: "joint_review", name: "Joint Inter-Municipal Review (Addis/Sheger/Oromia)", description: "Under inter-city review" },
  { id: -4, code: "under_survey", name: "Under Survey / Pending Demarcation", description: "Pending field survey completion" },
];

export interface BoundaryTypePageProps {
  hideHeader?: boolean;
}

export default function BoundaryTypePage({ hideHeader = false }: BoundaryTypePageProps) {
  const navigate = useNavigate();
  const {
    landmarkTypes: dbLandmarks,
    legalStatuses: dbStatuses,
    isLoading,
    refetch,
    createLandmarkType,
    updateLandmarkType,
    isCreatingLandmark,
    isUpdatingLandmark,
    deleteLandmarkType,
    createLegalStatus,
    updateLegalStatus,
    isCreatingStatus,
    isUpdatingStatus,
    deleteLegalStatus,
  } = useBoundaryTypes();

  const [activeTab, setActiveTab] = React.useState<"landmarks" | "statuses">("landmarks");
  const [search, setSearch] = React.useState("");
  const [selectedIds, setSelectedIds] = React.useState<(number | string)[]>([]);
  const [isInlineAdding, setIsInlineAdding] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<BoundaryItem | null>(null);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = React.useState<Record<string, boolean>>({
    code: true,
    name: true,
    description: true,
    actions: true,
  });

  const columnToggleItems: ColumnToggleItem[] = [
    { id: "code", label: "System Code", visible: visibleColumns.code !== false, toggle: () => setVisibleColumns((v) => ({ ...v, code: !v.code })) },
    { id: "name", label: "Name", visible: visibleColumns.name !== false, toggle: () => setVisibleColumns((v) => ({ ...v, name: !v.name })) },
    { id: "description", label: "Description", visible: visibleColumns.description !== false, toggle: () => setVisibleColumns((v) => ({ ...v, description: !v.description })) },
    { id: "actions", label: "Actions", visible: visibleColumns.actions !== false, toggle: () => setVisibleColumns((v) => ({ ...v, actions: !v.actions })) },
  ];

  // Use database records if available, otherwise fallback template records
  const landmarkList: BoundaryItem[] = dbLandmarks.length > 0 ? dbLandmarks : DEFAULT_LANDMARKS;
  const statusList: BoundaryItem[] = dbStatuses.length > 0 ? dbStatuses : DEFAULT_STATUSES;

  // New Item Inline Form
  const newForm = useForm<{ name: string; code: string; description: string }>({
    defaultValues: { name: "", code: "", description: "" },
  });

  // Edit Item Form
  const editForm = useForm<{ name: string; code: string; description: string }>({
    defaultValues: { name: "", code: "", description: "" },
  });

  // Auto-generate code slug from name
  const watchName = newForm.watch("name");
  React.useEffect(() => {
    if (watchName && !newForm.getValues("code")) {
      const slug = watchName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
      newForm.setValue("code", slug);
    }
  }, [watchName, newForm]);

  const handleCreate = async (values: { name: string; code: string; description: string }) => {
    if (!values.name.trim()) return;
    try {
      const codePayload = values.code.trim() || values.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      if (activeTab === "landmarks") {
        await createLandmarkType({ name: values.name.trim(), code: codePayload, description: values.description });
        toast.success(`Created landmark type: "${values.name}"`);
      } else {
        await createLegalStatus({ name: values.name.trim(), code: codePayload, description: values.description });
        toast.success(`Created legal status: "${values.name}"`);
      }
      newForm.reset();
      setIsInlineAdding(false);
      refetch();
    } catch {
      toast.error("Failed to save item to database");
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (id < 0) {
      toast.error("Default template records cannot be deleted until saved to database.");
      return;
    }
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      if (activeTab === "landmarks") {
        await deleteLandmarkType(id);
      } else {
        await deleteLegalStatus(id);
      }
      toast.success(`Deleted "${name}"`);
      refetch();
    } catch {
      toast.error("Failed to delete item");
    }
  };

  const handleStartEdit = (item: BoundaryItem) => {
    setEditingItem(item);
    editForm.reset({ name: item.name, code: item.code, description: item.description || "" });
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    const values = editForm.getValues();
    if (!values.name.trim()) return;
    try {
      const codePayload = values.code.trim() || values.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      if (activeTab === "landmarks") {
        if (editingItem.id > 0) {
          await updateLandmarkType({ id: editingItem.id, name: values.name.trim(), code: codePayload, description: values.description });
        } else {
          await createLandmarkType({ name: values.name.trim(), code: codePayload, description: values.description });
        }
      } else {
        if (editingItem.id > 0) {
          await updateLegalStatus({ id: editingItem.id, name: values.name.trim(), code: codePayload, description: values.description });
        } else {
          await createLegalStatus({ name: values.name.trim(), code: codePayload, description: values.description });
        }
      }
      toast.success(`Updated "${values.name}"`);
      setEditingItem(null);
      // Cache is updated instantly via setQueryData in the hook; no manual refetch needed
    } catch {
      toast.error("Failed to update item");
    }
  };

  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);

  const filteredItems = React.useMemo(() => {
    const list = activeTab === "landmarks" ? landmarkList : statusList;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.code.toLowerCase().includes(search.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
    );
  }, [activeTab, landmarkList, statusList, search]);

  React.useEffect(() => {
    setPage(1);
  }, [activeTab, search]);

  const totalItems = filteredItems.length;
  const lastPage = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(page, lastPage);
  const fromIndex = totalItems === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const toIndex = Math.min(totalItems, currentPage * perPage);

  const paginatedItems = React.useMemo(() => {
    return filteredItems.slice((currentPage - 1) * perPage, currentPage * perPage);
  }, [filteredItems, currentPage, perPage]);

  const paginationMeta = {
    current_page: currentPage,
    last_page: lastPage,
    per_page: perPage,
    total: totalItems,
    from: fromIndex,
    to: toIndex,
  };

  const handleExportCSV = () => {
    const targets = selectedIds.length > 0
      ? filteredItems.filter((i) => selectedIds.includes(i.id))
      : filteredItems;

    if (targets.length === 0) {
      toast.error("No records available to export");
      return;
    }

    const headers = ["ID", "Code", "Name", "Description"];
    const rows = targets.map((item) => [
      item.id,
      item.code,
      `"${item.name.replace(/"/g, '""')}"`,
      `"${(item.description || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Boundary_Types_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${targets.length} records to CSV`);
  };

  const toggleSelectId = (id: number | string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredItems.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.map((item) => item.id));
    }
  };

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Dashboard", onClick: () => navigate("/la/dashboard") },
    { label: "Jurisdictions", onClick: () => navigate("/la/dashboard/jurisdictions") },
    { label: "Boundary Type Management", isLast: true },
  ];

  // Table columns definition with dynamic visibility
  const tableColumns: ColumnDef<BoundaryItem>[] = React.useMemo(() => {
    const cols: ColumnDef<BoundaryItem>[] = [];

    if (visibleColumns.code !== false) {
      cols.push({
        id: "code",
        header: "System Code",
        sortable: true,
        cell: (item) => (
          <span className="px-2 py-0.5 bg-slate-100 border border-app-muted/30 text-app-dark font-mono font-bold rounded-none">
            {item.code}
          </span>
        ),
      });
    }

    if (visibleColumns.name !== false) {
      cols.push({
        id: "name",
        header: activeTab === "landmarks" ? "Landmark Feature Name" : "Legal Verification Status",
        sortable: true,
        cell: (item) => (
          <div className="flex items-center gap-1.5 font-bold text-app-dark">
            {activeTab === "landmarks" ? (
              <MapPin size={13} className="text-app-dark" />
            ) : (
              <Shield size={13} className="text-app-dark" />
            )}
            {item.name}
          </div>
        ),
      });
    }

    if (visibleColumns.description !== false) {
      cols.push({
        id: "description",
        header: "Description",
        cell: (item) => <span className="text-app-muted">{item.description || "—"}</span>,
      });
    }

    if (visibleColumns.actions !== false) {
      cols.push({
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (item) => {
          const actions: RowAction[] = [
            {
              label: "Edit Type",
              icon: Edit3,
              onClick: () => handleStartEdit(item),
            },
            {
              label: "Delete",
              icon: Trash2,
              destructive: true,
              onClick: () => handleDelete(item.id, item.name),
            },
          ];
          return (
            <RowActionsMenu
              actions={actions}
              label="Actions"
              buttonClassName="flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark border-none rounded-none cursor-pointer shadow-xs"
            />
          );
        },
      });
    }

    return cols;
  }, [activeTab, visibleColumns]);

  return (
    <div className="space-y-3 w-full max-w-full">
      {/* Reusable Standard Breadcrumb */}
      {!hideHeader && (
        <Breadcrumb
          items={breadcrumbItems}
          onBack={() => navigate("/la/dashboard/jurisdictions")}
          canBack={true}
          actionButton={
            <button
              type="button"
              onClick={() => setIsInlineAdding(!isInlineAdding)}
              className="flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer uppercase tracking-wider"
            >
              <Plus size={12} />
              {isInlineAdding ? "Close Form" : `Add ${activeTab === "landmarks" ? "Landmark Type" : "Legal Status"}`}
            </button>
          }
        />
      )}

      {/* Main Table Container */}
      <div className="space-y-2">
        {/* Top Control Bar */}
        <div className="py-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100/70 rounded-none">
              <button
                type="button"
                onClick={() => { setActiveTab("landmarks"); setIsInlineAdding(false); setEditingItem(null); }}
                className={`px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition-all rounded-none cursor-pointer ${
                  activeTab === "landmarks"
                    ? "bg-app-dark text-white shadow-xs font-black"
                    : "text-app-muted hover:text-app-dark hover:bg-white/50 font-bold"
                }`}
              >
                Landmark Types ({landmarkList.length})
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab("statuses"); setIsInlineAdding(false); setEditingItem(null); }}
                className={`px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition-all rounded-none cursor-pointer ${
                  activeTab === "statuses"
                    ? "bg-app-dark text-white shadow-xs font-black"
                    : "text-app-muted hover:text-app-dark hover:bg-white/50 font-bold"
                }`}
              >
                Legal Verification Statuses ({statusList.length})
              </button>
            </div>

            {hideHeader && (
              <button
                type="button"
                onClick={() => setIsInlineAdding(!isInlineAdding)}
                className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer uppercase tracking-wider shrink-0"
              >
                <Plus size={12} />
                {isInlineAdding ? "Close Form" : `Add ${activeTab === "landmarks" ? "Landmark" : "Status"}`}
              </button>
            )}

            {/* Search Bar */}
            <div className="relative flex-1 min-w-[140px] max-w-[260px]">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${activeTab === "landmarks" ? "landmark types" : "legal statuses"}...`}
                className="w-full pl-7 pr-3 py-1.5 border border-app-muted/30 text-[12px] outline-none focus:border-app-accent rounded-none text-app-dark"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 border-l border-app-muted/30 pl-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer flex items-center gap-1"
            >
              <Download size={12} />
              Export
            </button>
            <ColumnToggleMenu columns={columnToggleItems} />
            <button
              type="button"
              onClick={() => refetch()}
              className="px-3 py-1.5 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer flex items-center gap-1"
            >
              <RefreshCcw size={12} className={isLoading ? "animate-spin text-app-accent" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* Inline Add Form Container */}
        {isInlineAdding && (
          <form
            onSubmit={newForm.handleSubmit(handleCreate)}
            className="p-3 bg-slate-50 border border-app-dark/40 space-y-3 rounded-none shadow-2xs animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between border-b border-app-muted/20 pb-2">
              <span className="text-[11px] font-black text-app-dark uppercase">
                Add New {activeTab === "landmarks" ? "Landmark Feature Type" : "Legal Verification Status"}
              </span>
              <button type="button" onClick={() => setIsInlineAdding(false)} className="text-app-muted hover:text-app-dark">
                <X size={14} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px]">
              <div>
                <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  {...newForm.register("name", { required: true })}
                  placeholder={`enter ${activeTab === "landmarks" ? "landmark (e.g. Irrigation Canal)" : "legal status name"}...`}
                  className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-dark rounded-none text-app-dark"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">
                  System Code <span className="text-app-muted font-normal">(auto-generated)</span>
                </label>
                <input
                  {...newForm.register("code")}
                  placeholder="auto-generated code..."
                  className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-dark rounded-none text-app-dark font-mono"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">Description</label>
                <input
                  {...newForm.register("description")}
                  placeholder="enter description..."
                  className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-dark rounded-none text-app-dark"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsInlineAdding(false)}
                className="px-3 py-1 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingLandmark || isCreatingStatus}
                className="px-4 py-1 text-[11px] font-bold text-white bg-app-dark hover:bg-app-dark/90 disabled:opacity-50 rounded-none cursor-pointer"
              >
                {isCreatingLandmark || isCreatingStatus ? "Saving..." : "Save to Database"}
              </button>
            </div>
          </form>
        )}

        {/* Edit Item Modal */}
        {editingItem && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-app-dark p-5 max-w-md w-full space-y-3 rounded-none shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#edf2f4] pb-2">
                <span className="text-[12px] font-black text-app-dark uppercase">Edit Boundary Type Record</span>
                <button type="button" onClick={() => setEditingItem(null)} className="text-app-muted hover:text-app-dark">
                  <X size={14} />
                </button>
              </div>

              <div className="space-y-2 text-[11.5px]">
                <div>
                  <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">Name</label>
                  <input
                    {...editForm.register("name", { required: true })}
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-dark rounded-none text-app-dark"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">System Code</label>
                  <input
                    {...editForm.register("code")}
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-dark rounded-none font-mono text-app-dark"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">Description</label>
                  <textarea
                    {...editForm.register("description")}
                    rows={3}
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-dark rounded-none text-app-dark"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#edf2f4]">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-3 py-1 text-[11px] font-bold text-app-dark bg-slate-100 rounded-none cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={isUpdatingLandmark || isUpdatingStatus}
                  className="px-4 py-1 text-[11px] font-bold text-white bg-app-dark hover:bg-app-dark/90 rounded-none cursor-pointer flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {(isUpdatingLandmark || isUpdatingStatus) ? (
                    <>
                      <svg className="animate-spin" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                      </svg>
                      Saving…
                    </>
                  ) : (
                    <>Save Changes</>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reused System DataTable Component with Checkboxes, Crimson Red Action Button & Column Toggle */}
        <DataTable<BoundaryItem>
          data={paginatedItems}
          columns={tableColumns}
          getRowId={(item) => item.id}
          isLoading={isLoading}
          showCheckbox={true}
          selectedIds={selectedIds}
          onToggleSelectId={toggleSelectId}
          onToggleSelectAll={toggleSelectAll}
          showRowNumber={true}
          page={currentPage}
          perPage={perPage}
          pagination={
            <TablePagination
              meta={paginationMeta}
              onPageChange={setPage}
              onPerPageChange={(pp) => {
                setPerPage(pp);
                setPage(1);
              }}
            />
          }
        />
      </div>
    </div>
  );
}

import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import toast from "react-hot-toast";
import {
  usePropertyCategories,
  usePropertyTypes,
  useCreatePropertyCategory,
  useUpdatePropertyCategory,
  useDeletePropertyCategory,
  useCreatePropertyType,
  useUpdatePropertyType,
  useDeletePropertyType,
} from "@/hooks/usePropertyCategories";
import type { PropertyCategory, PropertyType } from "@/api/propertyCategories";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { ListSkeleton } from "@/components/common/PageSkeleton";
import { DeleteConfirmModal } from "@/E-service/land_administration/shared";
import { useTrilingual } from "@/store/useLanguageStore";

import CategoryListPanel from "./components/CategoryListPanel";
import SubtypeListPanel from "./components/SubtypeListPanel";
import CategoryDrawer, { type CategoryFormValues } from "./components/CategoryDrawer";
import SubtypeDrawer, { type SubtypeFormValues } from "./components/SubtypeDrawer";


export interface PropertyTypeManagerProps {
  hideHeader?: boolean;
}

export default function PropertyTypeManager({ hideHeader = false }: PropertyTypeManagerProps) {
  const { t } = useTrilingual();
  const { data: categories = [], isLoading: catLoading, refetch: refetchCats } = usePropertyCategories();
  const { data: types = [], isLoading: typesLoading, refetch: refetchTypes } = usePropertyTypes();

  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);

  // Drawers state
  const [showCategoryDrawer, setShowCategoryDrawer] = useState(false);
  const [editingCategory, setEditingCategory] = useState<PropertyCategory | null>(null);

  const [showSubtypeDrawer, setShowSubtypeDrawer] = useState(false);
  const [editingSubtype, setEditingSubtype] = useState<PropertyType | null>(null);

  const [schemaDrawerType, setSchemaDrawerType] = useState<PropertyType | null>(null);

  // Deletion targets
  const [deleteCatTarget, setDeleteCatTarget] = useState<PropertyCategory | null>(null);
  const [deleteTypeTarget, setDeleteTypeTarget] = useState<PropertyType | null>(null);

  // Mutations
  const createCatMut = useCreatePropertyCategory();
  const updateCatMut = useUpdatePropertyCategory();
  const deleteCatMut = useDeletePropertyCategory();

  const createTypeMut = useCreatePropertyType();
  const updateTypeMut = useUpdatePropertyType();
  const deleteTypeMut = useDeletePropertyType();

  // Set default selected category
  useEffect(() => {
    if (categories.length > 0 && selectedCatId === null) {
      setSelectedCatId(categories[0].id);
    }
  }, [categories, selectedCatId]);

  const activeCategory = useMemo(() => {
    return categories.find((c) => c.id === selectedCatId) || categories[0] || null;
  }, [categories, selectedCatId]);

  const activeSubtypes = useMemo(() => {
    if (!activeCategory) return [];
    return types.filter(
      (t) => t.category_id === activeCategory.id || t.category?.id === activeCategory.id
    );
  }, [types, activeCategory]);

  // Helper to extract detailed server error message
  const extractErrorMessage = (err: any, fallback: string) => {
    if (err?.response?.data) {
      const d = err.response.data;
      if (d.message && typeof d.message === "string") return d.message;
      if (d.errors && typeof d.errors === "object") {
        const firstError = Object.values(d.errors).flat()[0];
        if (firstError) return String(firstError);
      }
    }
    return err?.message || fallback;
  };

  // Category Actions
  const handleSaveCategory = async (v: CategoryFormValues) => {
    try {
      if (editingCategory) {
        await updateCatMut.mutateAsync({
          id: editingCategory.id,
          payload: { name: v.name, sort_order: Number(v.sort_order), is_active: v.is_active },
        });
        toast.success("Category updated successfully");
      } else {
        await createCatMut.mutateAsync({
          code: v.code,
          name: v.name,
          sort_order: Number(v.sort_order),
          is_active: v.is_active,
        });
        toast.success("Category created successfully");
      }
      setShowCategoryDrawer(false);
      setEditingCategory(null);
      refetchCats();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save category"));
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteCatTarget) return;
    try {
      await deleteCatMut.mutateAsync(deleteCatTarget.id);
      toast.success("Category deleted");
      setDeleteCatTarget(null);
      refetchCats();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete category"));
    }
  };

  // Subtype Actions
  const handleSaveSubtype = async (v: SubtypeFormValues) => {
    try {
      if (editingSubtype) {
        await updateTypeMut.mutateAsync({
          id: editingSubtype.id,
          payload: {
            category_id: Number(v.category_id),
            name: v.name,
            supports_units: v.supports_units,
            generates_residency_ledger: v.generates_residency_ledger,
            requires_title_deed: v.requires_title_deed,
            verification_workflow: v.verification_workflow,
            is_active: v.is_active,
            sort_order: Number(v.sort_order),
          },
        });
        toast.success("Sub-type updated successfully");
      } else {
        await createTypeMut.mutateAsync({
          category_id: Number(v.category_id),
          code: v.code,
          name: v.name,
          supports_units: v.supports_units,
          generates_residency_ledger: v.generates_residency_ledger,
          requires_title_deed: v.requires_title_deed,
          verification_workflow: v.verification_workflow,
          is_active: v.is_active,
          sort_order: Number(v.sort_order),
        });
        toast.success("Sub-type created successfully");
      }
      setShowSubtypeDrawer(false);
      setEditingSubtype(null);
      refetchTypes();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save sub-type"));
    }
  };

  const handleDeleteSubtype = async () => {
    if (!deleteTypeTarget) return;
    try {
      await deleteTypeMut.mutateAsync(deleteTypeTarget.id);
      toast.success("Sub-type deleted");
      setDeleteTypeTarget(null);
      refetchTypes();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete sub-type"));
    }
  };

  const navigate = useNavigate();

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Gabaasa"), code: "dash" },
    { label: t("Configuration", "ውቅር", "Qindaa'ina"), code: "config" },
    { label: t("Property Types & Schemas", "የይዞታ ዓይነቶች እና ስኪማዎች", "Gosa Qabeenyaa fi Qindaa'ina"), isLast: true },
  ];

  return (
    <div className="w-full max-w-full space-y-4 text-app-dark relative">
      {/* Standalone Breadcrumb & Header */}
      {!hideHeader && (
        <div className="py-2 space-y-3 bg-transparent border-b border-[#edf2f4]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1 px-3 py-1 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover rounded-none cursor-pointer uppercase tracking-wider shadow-xs transition-colors"
            >
              <ChevronLeft size={13} /> {t("Back", "ተመለስ", "Deebi'i")}
            </button>
            <Breadcrumb items={breadcrumbs} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div>
              <h1 className="text-[20px] font-black text-app-dark uppercase tracking-wide">
                {t("Property Categories & Dynamic Subtype Schemas", "የይዞታ ምድቦች እና ተለዋዋጭ ንዑስ ዓይነቶች ስኪማ", "Ramaddii Qabeenyaa fi Qindaa'ina Gosootaa")}
              </h1>
              <p className="text-[12px] text-app-muted font-semibold">
                {t(
                  "Manage dynamic land use categories, structural sub-types, and custom intake form validation rules.",
                  "ተለዋዋጭ የመሬት አጠቃቀም ምድቦችን፣ መዋቅራዊ ንዑስ ዓይነቶችን እና የቅጽ ማረጋገጫ ደንቦችን ያስተዳድሩ።",
                  "Ramaddii qabeenya lafaa, gosoota caasaa fi seera mirkaneessa foormii qabeenyaa bulchaa."
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2-Column Vertical Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Categories Panel */}
        <div className="lg:col-span-3">
          <CategoryListPanel
            categories={categories}
            types={types}
            selectedCatId={selectedCatId}
            onSelectCategory={setSelectedCatId}
            onAddCategory={() => navigate("/la/dashboard/property-categories/new")}
            onEditCategory={(cat) => navigate(`/la/dashboard/property-categories/${cat.id}/edit`)}
            onDeleteCategory={(cat) => setDeleteCatTarget(cat)}
          />
        </div>

        {/* Right Column: Subtypes Manager */}
        <div className="lg:col-span-9">
          {(catLoading && categories.length === 0) || (typesLoading && types.length === 0) ? (
            <ListSkeleton />
          ) : (
            <SubtypeListPanel
              activeCategory={activeCategory}
              subtypes={activeSubtypes}
              onAddSubtype={() => {
                const catParam = activeCategory?.id ? `?category_id=${activeCategory.id}` : "";
                navigate(`/la/dashboard/property-types/new${catParam}`);
              }}
              onEditSubtype={(type) => navigate(`/la/dashboard/property-types/${type.id}/edit`)}
              onDeleteSubtype={(type) => setDeleteTypeTarget(type)}
              onManageSchema={(type) => navigate(`/la/dashboard/configuration/property-types/${type.id}/fields`)}
            />
          )}
        </div>
      </div>

      {/* Category Drawer */}
      <CategoryDrawer
        isOpen={showCategoryDrawer}
        onClose={() => {
          setShowCategoryDrawer(false);
          setEditingCategory(null);
        }}
        onSubmit={handleSaveCategory}
        isPending={createCatMut.isPending || updateCatMut.isPending}
        defaultValues={
          editingCategory
            ? {
                code: editingCategory.code,
                name: editingCategory.name,
                sort_order: String(editingCategory.sort_order || 0),
                is_active: editingCategory.is_active,
              }
            : undefined
        }
        isEdit={!!editingCategory}
      />

      {/* Subtype Drawer */}
      <SubtypeDrawer
        isOpen={showSubtypeDrawer}
        onClose={() => {
          setShowSubtypeDrawer(false);
          setEditingSubtype(null);
        }}
        categories={categories}
        defaultCategoryId={activeCategory?.id ?? selectedCatId}
        onSubmit={handleSaveSubtype}
        isPending={createTypeMut.isPending || updateTypeMut.isPending}
        defaultValues={
          editingSubtype
            ? {
                category_id: String(editingSubtype.category_id || editingSubtype.category?.id || ""),
                code: editingSubtype.code,
                name: editingSubtype.name,
                description: editingSubtype.description || "",
                supports_units: editingSubtype.supports_units,
                sort_order: String(editingSubtype.sort_order || 0),
                is_active: editingSubtype.is_active,
              }
            : undefined
        }
        isEdit={!!editingSubtype}
      />



      {/* Category Deletion Modal */}
      {deleteCatTarget && (
        <DeleteConfirmModal
          open={!!deleteCatTarget}
          onCancel={() => setDeleteCatTarget(null)}
          onConfirm={handleDeleteCategory}
          isPending={deleteCatMut.isPending}
          resourceName={deleteCatTarget.name}
          description="Deleting this category will remove its associated sub-types from new property registrations."
        />
      )}

      {/* Subtype Deletion Modal */}
      {deleteTypeTarget && (
        <DeleteConfirmModal
          open={!!deleteTypeTarget}
          onCancel={() => setDeleteTypeTarget(null)}
          onConfirm={handleDeleteSubtype}
          isPending={deleteTypeMut.isPending}
          resourceName={deleteTypeTarget.name}
          description="Deleting this sub-type will remove its intake schema from new property registrations."
        />
      )}
    </div>
  );
}

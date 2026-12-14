import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { propertyCategoryApi } from '../api/propertyCategories';
import { queryKeys } from '../lib/queryKeys';

export function usePropertyCategories(activeOnly = false) {
  return useQuery({
    queryKey: [...queryKeys.propertyCategories.list(), activeOnly],
    queryFn: () => propertyCategoryApi.getAll(activeOnly),
    staleTime: 5 * 60 * 1000,
    placeholderData: (prev) => prev,
  });
}

export function useCreatePropertyCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: propertyCategoryApi.createCategory,
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.propertyCategories.all }),
  });
}

export function useUpdatePropertyCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Parameters<typeof propertyCategoryApi.updateCategory>[1] }) =>
      propertyCategoryApi.updateCategory(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.propertyCategories.all }),
  });
}

export function useDeletePropertyCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => propertyCategoryApi.deleteCategory(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.propertyCategories.all }),
  });
}

export function usePropertyTypes(params?: { category_id?: number; is_active?: boolean }) {
  return useQuery({
    queryKey: queryKeys.propertyTypes.list(params),
    queryFn: () => propertyCategoryApi.getTypes(params),
    staleTime: 5 * 60 * 1000,
    placeholderData: (prev) => prev,
  });
}

export function usePropertyTypeFormSchema(propertyTypeId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.propertyTypes.schema(propertyTypeId!),
    queryFn: () => propertyCategoryApi.getFormSchema(propertyTypeId!),
    enabled: !!propertyTypeId,
    staleTime: 5 * 60 * 1000,
    placeholderData: (prev) => prev,
  });
}

export function usePropertyTypeFields(propertyTypeId: number | undefined) {
  return useQuery({
    queryKey: [...queryKeys.propertyTypes.all, 'fields', propertyTypeId],
    queryFn: () => propertyCategoryApi.getFields(propertyTypeId!),
    enabled: !!propertyTypeId,
    staleTime: 0,
  });
}

export function usePropertyTypeSections(propertyTypeId: number | undefined) {
  return useQuery({
    queryKey: [...queryKeys.propertyTypes.all, 'sections', propertyTypeId],
    queryFn: () => propertyCategoryApi.getSections(propertyTypeId!),
    enabled: !!propertyTypeId,
    staleTime: 0,
  });
}

export function useCreatePropertyType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: propertyCategoryApi.createType,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.propertyCategories.list() });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.lists() });
    },
  });
}

export function useUpdatePropertyType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Parameters<typeof propertyCategoryApi.updateType>[1] }) =>
      propertyCategoryApi.updateType(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.propertyCategories.list() });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.lists() });
    },
  });
}

export function useDeletePropertyType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => propertyCategoryApi.deleteType(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.propertyCategories.list() });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.lists() });
    },
  });
}

export function useCreatePropertyTypeField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ typeId, payload }: {
      typeId: number;
      payload: Parameters<typeof propertyCategoryApi.createField>[1];
    }) => propertyCategoryApi.createField(typeId, payload),
    onSuccess: (_, { typeId }) => {
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'fields', typeId] });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.schema(typeId) });
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'full-schema', typeId] });
    },
  });
}

export function useUpdatePropertyTypeField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ typeId, fieldId, payload }: {
      typeId: number;
      fieldId: number;
      payload: Parameters<typeof propertyCategoryApi.updateField>[2];
    }) => propertyCategoryApi.updateField(typeId, fieldId, payload),
    onSuccess: (_, { typeId }) => {
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'fields', typeId] });
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'global-library', typeId] });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.schema(typeId) });
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'full-schema', typeId] });
    },
  });
}

export function useDeletePropertyTypeField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ typeId, fieldId }: { typeId: number; fieldId: number }) =>
      propertyCategoryApi.deleteField(typeId, fieldId),
    onSuccess: (_, { typeId }) => {
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'fields', typeId] });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.schema(typeId) });
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'full-schema', typeId] });
    },
  });
}

export function useCreatePropertyTypeSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ typeId, payload }: {
      typeId: number;
      payload: Parameters<typeof propertyCategoryApi.createSection>[1];
    }) => propertyCategoryApi.createSection(typeId, payload),
    onSuccess: (_, { typeId }) => {
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'sections', typeId] });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.schema(typeId) });
    },
  });
}

export function useGlobalFieldsLibrary(propertyTypeId: number | undefined) {
  return useQuery({
    queryKey: [...queryKeys.propertyTypes.all, 'global-library', propertyTypeId],
    queryFn: () => propertyCategoryApi.getGlobalLibrary(propertyTypeId!),
    enabled: !!propertyTypeId,
    staleTime: 0,
  });
}

export function useAttachGlobalField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ typeId, payload }: {
      typeId: number;
      payload: { field_code: string; section_id?: number | null; is_required?: boolean; is_active?: boolean };
    }) => propertyCategoryApi.attachGlobalField(typeId, payload),
    onSuccess: (_, { typeId }) => {
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'fields', typeId] });
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'global-library', typeId] });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.schema(typeId) });
      // Also bust the new full-schema cache
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'full-schema', typeId] });
    },
  });
}

/**
 * Fetches the complete 4-section authoritative schema for a property type.
 * Replaces the localStorage-based state in SubtypeSchemaPage.
 * Used by: SubtypeSchemaPage, LiveSchemaPreview, RegisterOwner, PropertyFormPage.
 */
export function usePropertyTypeFullSchema(propertyTypeId: number | undefined) {
  return useQuery({
    queryKey: [...queryKeys.propertyTypes.all, 'full-schema', propertyTypeId],
    queryFn: () => propertyCategoryApi.getFullSchema(propertyTypeId!),
    enabled: !!propertyTypeId,
    staleTime: 0,
  });
}

/**
 * Persists a single core field toggle to the backend DB.
 * Invalidates the full-schema query on success so the UI refreshes immediately.
 */
export function useUpdateSchemaConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ typeId, payload }: {
      typeId: number;
      payload: { section: 'physical_specs' | 'stakeholder_identity'; key: string; enabled: boolean };
    }) => propertyCategoryApi.updateSchemaConfig(typeId, payload),
    onSuccess: (_, { typeId }) => {
      qc.invalidateQueries({ queryKey: [...queryKeys.propertyTypes.all, 'full-schema', typeId] });
      qc.invalidateQueries({ queryKey: queryKeys.propertyTypes.schema(typeId) });
    },
  });
}

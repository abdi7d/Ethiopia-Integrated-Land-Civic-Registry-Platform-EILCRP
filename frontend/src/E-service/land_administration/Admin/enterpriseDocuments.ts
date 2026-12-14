import type { EnterpriseDocument } from '../../../api/enterprises';

export const ENTERPRISE_DOCUMENT_TYPES = [
  ['registration_certificate', 'Business registration certificate'],
  ['business_license', 'Business license'],
  ['tin_certificate', 'Tax identification certificate'],
  ['ownership_authorization', 'Ownership or authorization document'],
  ['other', 'Other supporting document'],
] as const;

export type EnterpriseDocumentType = typeof ENTERPRISE_DOCUMENT_TYPES[number][0];

type EnterpriseDocumentRequirements = {
  business_license_number?: string | null;
  tax_identification_number?: string | null;
};

export function getRequiredEnterpriseDocumentTypes(enterprise: EnterpriseDocumentRequirements): EnterpriseDocumentType[] {
  const required: EnterpriseDocumentType[] = ['registration_certificate'];
  if (enterprise.business_license_number?.trim()) required.push('business_license');
  if (enterprise.tax_identification_number?.trim()) required.push('tin_certificate');
  return required;
}

export function getEnterpriseDocumentTypeLabel(documentType: string): string {
  return ENTERPRISE_DOCUMENT_TYPES.find(([value]) => value === documentType)?.[1]
    ?? documentType.replaceAll('_', ' ');
}

export function getCurrentEnterpriseDocuments(documents: EnterpriseDocument[] = []): EnterpriseDocument[] {
  const currentByType = new Map<string, EnterpriseDocument>();

  for (const document of documents) {
    const current = currentByType.get(document.document_type);
    if (!current || document.id > current.id) {
      currentByType.set(document.document_type, document);
    }
  }

  return [...currentByType.values()].sort((first, second) => second.id - first.id);
}

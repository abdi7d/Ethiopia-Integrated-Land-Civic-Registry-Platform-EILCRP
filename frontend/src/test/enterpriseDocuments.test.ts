import { describe, expect, it } from 'vitest';
import type { EnterpriseDocument } from '../api/enterprises';
import {
  getCurrentEnterpriseDocuments,
  getRequiredEnterpriseDocumentTypes,
} from '../E-service/land_administration/Admin/enterpriseDocuments';

function document(id: number, documentType: string, status: EnterpriseDocument['status']): EnterpriseDocument {
  return {
    id,
    document_type: documentType,
    original_name: `${documentType}-${id}.pdf`,
    mime_type: 'application/pdf',
    size_bytes: 100,
    status,
    review_remarks: null,
    created_at: '2026-01-01T00:00:00Z',
  };
}

describe('getCurrentEnterpriseDocuments', () => {
  it('uses the highest-id upload as current for each document type', () => {
    const docs = [
      document(8, 'registration_certificate', 'accepted'),
      document(4, 'business_license', 'pending'),
      document(12, 'registration_certificate', 'rejected'),
    ];

    expect(getCurrentEnterpriseDocuments(docs)).toEqual([
      docs[2],
      docs[1],
    ]);
  });
});

describe('getRequiredEnterpriseDocumentTypes', () => {
  it('adapts required document types to the identifiers provided', () => {
    expect(getRequiredEnterpriseDocumentTypes({
      business_license_number: null,
      tax_identification_number: null,
    })).toEqual(['registration_certificate']);

    expect(getRequiredEnterpriseDocumentTypes({
      business_license_number: 'LIC-2026-001',
      tax_identification_number: 'TIN-2026-001',
    })).toEqual(['registration_certificate', 'business_license', 'tin_certificate']);
  });

  it('does not require identifier documents when their values contain only whitespace', () => {
    expect(getRequiredEnterpriseDocumentTypes({
      business_license_number: '  ',
      tax_identification_number: '',
    })).toEqual(['registration_certificate']);
  });
});

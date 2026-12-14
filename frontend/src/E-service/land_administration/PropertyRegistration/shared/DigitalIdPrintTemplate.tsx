import React, { useMemo } from 'react';

interface DigitalIdentity {
  id: string;
  resident_id_number: string;
  template_code: string;
  person?: {
    first_name: string;
    middle_name?: string;
    last_name?: string;
  };
  issued_at?: string;
  expires_at?: string;
  qr_image_path?: string;
  jurisdiction_name?: string;
}

interface DigitalIdPrintTemplateProps {
  digitalIdentity: DigitalIdentity;
  side?: 'front' | 'back' | 'both';
}

// Template configuration mapping template_code to design properties
const TEMPLATE_CONFIGS: Record<string, any> = {
  'residential_owner_occupant_v1': {
    accentColor: '#059669',
    backgroundColor: '#f0fdf4',
    textColor: '#0d2137',
    layout: 'residential',
    category: 'residential',
  },
  'residential_family_member_v1': {
    accentColor: '#059669',
    backgroundColor: '#f0fdf4',
    textColor: '#0d2137',
    layout: 'residential',
    category: 'residential',
  },
  'residential_tenant_v1': {
    accentColor: '#059669',
    backgroundColor: '#f0fdf4',
    textColor: '#0d2137',
    layout: 'residential',
    category: 'residential',
  },
  'residential_worker_v1': {
    accentColor: '#059669',
    backgroundColor: '#f0fdf4',
    textColor: '#0d2137',
    layout: 'residential',
    category: 'residential',
  },
  'institutional_owner_occupant_v1': {
    accentColor: '#1a56db',
    backgroundColor: '#eff6ff',
    textColor: '#0d2137',
    layout: 'institutional',
    category: 'institutional',
  },
  'institutional_representative_v1': {
    accentColor: '#1a56db',
    backgroundColor: '#eff6ff',
    textColor: '#0d2137',
    layout: 'institutional',
    category: 'institutional',
  },
};

// Get template config with fallback to default
const getTemplateConfig = (templateCode: string) => {
  if (TEMPLATE_CONFIGS[templateCode]) {
    return TEMPLATE_CONFIGS[templateCode];
  }

  // Extract category from template_code (format: {category}_{residency_type}_v{version})
  const parts = templateCode.split('_');
  const category = parts[0] || 'residential';

  // Default configs based on category
  if (category === 'institutional') {
    return {
      accentColor: '#1a56db',
      backgroundColor: '#eff6ff',
      textColor: '#0d2137',
      layout: 'institutional',
      category: 'institutional',
    };
  }

  return {
    accentColor: '#059669',
    backgroundColor: '#f0fdf4',
    textColor: '#0d2137',
    layout: 'residential',
    category: 'residential',
  };
};

// Format date as DD/MM/YYYY
const formatDate = (dateString?: string): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return '—';
  }
};

// Get full name with fallback
const getFullName = (person?: any): string => {
  if (!person) return '—';
  const parts = [person.first_name, person.middle_name, person.last_name].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : '—';
};

// Front side of the card
const FrontSide: React.FC<{
  config: any;
  digitalIdentity: DigitalIdentity;
  fullName: string;
  issueDate: string;
  expiryDate: string;
  jurisdictionName: string;
  idNumber: string;
}> = ({
  config,
  digitalIdentity,
  fullName,
  issueDate,
  expiryDate,
  jurisdictionName,
  idNumber,
}) => (
  <div
    className="w-full h-full rounded-sm shadow-lg overflow-hidden flex flex-col"
    style={{
      width: '105mm',
      height: '148mm',
      backgroundColor: config.backgroundColor,
      color: config.textColor,
      fontSize: '10pt',
    }}
  >
    {/* Header with accent color */}
    <div
      className="px-4 py-3 text-white font-bold text-center"
      style={{ backgroundColor: config.accentColor }}
    >
      <div className="text-xs uppercase tracking-wider font-black">
        Digital ID
      </div>
    </div>

    {/* Main content area */}
    <div className="flex-1 px-4 py-3 flex flex-col justify-between">
      {/* Top section: Name and ID */}
      <div>
        <div className="mb-3">
          <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">
            Name
          </div>
          <div className="font-bold text-sm leading-tight">
            {fullName}
          </div>
        </div>

        <div className="mb-3">
          <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">
            ID Number
          </div>
          <div className="font-mono font-bold text-xs">
            {idNumber}
          </div>
        </div>
      </div>

      {/* Middle section: QR Code */}
      <div className="flex justify-center my-2">
        {digitalIdentity.qr_image_path ? (
          <img
            src={digitalIdentity.qr_image_path}
            alt="QR Code"
            className="w-16 h-16 border border-gray-300"
          />
        ) : (
          <div
            className="w-16 h-16 border-2 border-dashed flex items-center justify-center"
            style={{ borderColor: config.accentColor }}
          >
            <div className="text-center text-xs font-bold">QR Code</div>
          </div>
        )}
      </div>

      {/* Bottom section: Dates and jurisdiction */}
      <div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-0.5">
              Issue
            </div>
            <div className="font-mono text-xs font-bold">
              {issueDate}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-0.5">
              Expiry
            </div>
            <div className="font-mono text-xs font-bold">
              {expiryDate}
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-0.5">
            Jurisdiction
          </div>
          <div className="text-xs font-bold">
            {jurisdictionName}
          </div>
        </div>
      </div>
    </div>

    {/* Footer with accent color */}
    <div
      className="px-4 py-2 text-white text-center text-xs font-bold"
      style={{ backgroundColor: config.accentColor }}
    >
      <div className="opacity-90">VERIFIED & APPROVED</div>
    </div>
  </div>
);

// Back side of the card
const BackSide: React.FC<{
  config: any;
  jurisdictionName: string;
}> = ({ config, jurisdictionName }) => (
  <div
    className="w-full h-full rounded-sm shadow-lg overflow-hidden flex flex-col"
    style={{
      width: '105mm',
      height: '148mm',
      backgroundColor: config.backgroundColor,
      color: config.textColor,
      fontSize: '10pt',
    }}
  >
    {/* Header with accent color */}
    <div
      className="px-4 py-3 text-white font-bold text-center"
      style={{ backgroundColor: config.accentColor }}
    >
      <div className="text-xs uppercase tracking-wider font-black">
        Terms & Conditions
      </div>
    </div>

    {/* Main content area */}
    <div className="flex-1 px-4 py-4 flex flex-col justify-between overflow-hidden">
      {/* Terms section */}
      <div>
        <div className="text-xs font-bold mb-2 uppercase tracking-wider">
          Validity & Usage
        </div>
        <div className="text-xs leading-relaxed text-justify">
          <p className="mb-2">
            This Digital ID is valid for 5 years from the issue date. It serves as proof of residency and may be used for property-related matters and official transactions.
          </p>
          <p className="mb-2">
            The holder must present this card upon request by authorized officials. Loss or damage should be reported immediately to the Land Administration Office.
          </p>
          <p className="text-xs">
            This credential is non-transferable and remains the property of the issuing jurisdiction.
          </p>
        </div>
      </div>

      {/* Issuer and security info */}
      <div>
        <div className="text-xs font-bold mb-1 uppercase tracking-wider">
          Issued By
        </div>
        <div className="text-xs font-bold mb-3">
          {jurisdictionName} Land Administration Office
        </div>

        <div className="text-xs font-bold mb-1 uppercase tracking-wider">
          Security Features
        </div>
        <div className="text-xs leading-relaxed">
          <div>• Unique QR Code</div>
          <div>• Serial Number Verification</div>
          <div>• Digital Signature</div>
        </div>
      </div>
    </div>

    {/* Footer with accent color */}
    <div
      className="px-4 py-2 text-white text-center text-xs font-bold"
      style={{ backgroundColor: config.accentColor }}
    >
      <div className="opacity-90">OFFICIAL DOCUMENT</div>
    </div>
  </div>
);

export default function DigitalIdPrintTemplate({
  digitalIdentity,
  side = 'both',
}: DigitalIdPrintTemplateProps) {
  const config = useMemo(
    () => getTemplateConfig(digitalIdentity.template_code),
    [digitalIdentity.template_code]
  );

  const fullName = getFullName(digitalIdentity.person);
  const issueDate = formatDate(digitalIdentity.issued_at);
  const expiryDate = formatDate(digitalIdentity.expires_at);
  const jurisdictionName = digitalIdentity.jurisdiction_name || '—';
  const idNumber = digitalIdentity.resident_id_number || '—';

  return (
    <div className="bg-white p-4">
      <style>{`
        @media print {
          body {
            margin: 0;
            padding: 0;
            background: white;
          }
          .print-container {
            margin: 0;
            padding: 0;
          }
          .card-page {
            page-break-after: always;
            margin: 0;
            padding: 0;
          }
          .card-page:last-child {
            page-break-after: avoid;
          }
        }
      `}</style>

      <div className="print-container">
        {/* Front side */}
        {(side === 'front' || side === 'both') && (
          <div className="card-page mb-4 flex justify-center">
            <FrontSide
              config={config}
              digitalIdentity={digitalIdentity}
              fullName={fullName}
              issueDate={issueDate}
              expiryDate={expiryDate}
              jurisdictionName={jurisdictionName}
              idNumber={idNumber}
            />
          </div>
        )}

        {/* Back side */}
        {(side === 'back' || side === 'both') && (
          <div className="card-page flex justify-center">
            <BackSide config={config} jurisdictionName={jurisdictionName} />
          </div>
        )}
      </div>
    </div>
  );
}

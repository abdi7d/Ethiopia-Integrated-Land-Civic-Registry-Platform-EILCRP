/**
 * SecondaryResidentForm — Sprint 7 rewrite
 *
 * Member-type-aware form. Fields change based on selected membership type.
 * Each type shows ONLY the relevant fields — no generic catch-all.
 *
 * Residency link: every member (all categories) can optionally link a
 * residential digital ID from this city, or provide out-of-city details.
 * - Local resident: enter residential ID → auto-fill from DB, update person
 * - Out-of-city: enter kebele ID + city (no ID required)
 *
 * Digital IDs: issued by admin per type after approval.
 * Verification: admin side sees all submitted fields per type.
 */
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X, ArrowLeft, MapPin, User, CheckCircle2, AlertCircle, Loader2, Home, Camera, FileText, Upload } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiPortal from '../../../../api-portal';
import api from '../../../../api';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';
import type { AllowedMembershipType } from '@/store/usePortalAuthStore';

// ─── Membership-type-specific field config ────────────────────────────────────
// Each type defines which extra fields to show beyond the core identity block.
interface TypeFieldDef {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  mono?: boolean;
}

const TYPE_FIELDS: Record<string, TypeFieldDef[]> = {
  // Educational — students
  student: [
    { key: 'student_id',  label: 'Student ID',         placeholder: 'e.g. STU-2026-001', mono: true },
    { key: 'grade',       label: 'Grade / Year Level',  placeholder: 'e.g. Grade 10, Year 2' },
    { key: 'section',     label: 'Section / Class',     placeholder: 'e.g. Section A' },
    { key: 'department',  label: 'Department / Faculty',placeholder: 'e.g. Natural Science' },
  ],
  pupil: [
    { key: 'student_id', label: 'Pupil ID',   placeholder: 'e.g. PUP-001', mono: true },
    { key: 'grade',      label: 'Grade',       placeholder: 'e.g. Grade 4' },
    { key: 'section',    label: 'Section',     placeholder: 'e.g. A' },
  ],
  // Educational — staff
  teacher: [
    { key: 'employee_id', label: 'Staff / Employee ID', placeholder: 'e.g. EMP-2026-012', mono: true },
    { key: 'department',  label: 'Department / Subject', placeholder: 'e.g. Mathematics' },
    { key: 'position',    label: 'Role / Title',         placeholder: 'e.g. Senior Teacher' },
  ],
  staff: [
    { key: 'staff_id',   label: 'Staff ID',   placeholder: 'e.g. STF-001', mono: true },
    { key: 'department', label: 'Department', placeholder: 'e.g. Administration' },
    { key: 'position',   label: 'Position',   placeholder: 'e.g. Secretary' },
  ],
  // Commercial / Government / Industrial
  employee: [
    { key: 'employee_id', label: 'Employee ID', placeholder: 'e.g. EMP-001', mono: true },
    { key: 'department',  label: 'Department',  placeholder: 'e.g. Finance' },
    { key: 'position',    label: 'Position / Role', placeholder: 'e.g. Accountant' },
  ],
  manager: [
    { key: 'employee_id', label: 'Employee ID', placeholder: 'e.g. MGR-001', mono: true },
    { key: 'department',  label: 'Department',  placeholder: 'e.g. Operations' },
    { key: 'position',    label: 'Position',    placeholder: 'e.g. Operations Manager' },
  ],
  worker: [
    { key: 'employee_id', label: 'Worker ID',  placeholder: 'e.g. WRK-001', mono: true },
    { key: 'position',    label: 'Job Role',   placeholder: 'e.g. Machine Operator' },
  ],
  // Healthcare
  doctor: [
    { key: 'staff_id',        label: 'Medical Staff ID',    placeholder: 'e.g. DOC-001', mono: true },
    { key: 'specialization',  label: 'Specialization',      placeholder: 'e.g. Pediatrics' },
    { key: 'license_number',  label: 'Medical License No.', placeholder: 'e.g. MED-2026-123', mono: true },
    { key: 'department',      label: 'Department / Ward',   placeholder: 'e.g. Outpatient' },
  ],
  nurse: [
    { key: 'staff_id',   label: 'Staff ID',   placeholder: 'e.g. NRS-001', mono: true },
    { key: 'department', label: 'Ward / Unit', placeholder: 'e.g. ICU' },
    { key: 'position',   label: 'Role',        placeholder: 'e.g. Senior Nurse' },
  ],
  // Religious
  clergy: [
    { key: 'staff_id',  label: 'Registry ID', placeholder: 'e.g. CLR-001', mono: true },
    { key: 'position',  label: 'Title / Role', placeholder: 'e.g. Deacon' },
  ],
  // Residential — family types (no extra fields, just relationship)
  family_member: [],
  spouse:        [],
  child:         [],
  relative:      [],
  tenant:        [],
  domestic_worker: [],
  caretaker:     [],
};

// Which types are "family/residential" types that need relationship field
const FAMILY_TYPES = new Set(['family_member', 'spouse', 'child', 'relative', 'domestic_worker', 'caretaker']);

// Which categories require residency context (link/out-of-city)
// ALL categories — residential needs "same household/local" link, others need local or commuter
const NEEDS_RESIDENCY_CONTEXT = true; // shown for all

// ─── Default member entry factory ────────────────────────────────────────────
const emptyMember = (type: string) => ({
  // Core identity (always shown)
  first_name: '', middle_name: '', last_name: '',
  membership_type: type,
  gender: 'male' as const,
  date_of_birth: '',
  phone: '', email: '',
  nationality: 'Ethiopian',
  marital_status: 'single',
  occupation: '',
  fayda_fin: '',
  // Family-type only
  relationship: '',
  // Type-specific extras (populated dynamically)
  student_id: '', employee_id: '', staff_id: '',
  department: '', grade: '', section: '',
  position: '', specialization: '', license_number: '',
  // Residency link
  is_local_resident: false,         // true = has local residential ID
  attached_resident_id: '',         // local: ET-RS-xxx
  // Out-of-city fallback
  city_name: '', sub_city: '', kebele_name: '', kebele_id_number: '', birth_place: '',
  // File uploads (not sent to server directly; handled via FormData)
  _photo: null as File | null,
  _id_card: null as File | null,
  // UI only
  _lookup_loading: false,
  _lookup_result: null as { valid: boolean; message: string } | null,
});

type MemberEntry = ReturnType<typeof emptyMember>;

// ─── Residency link sub-block ─────────────────────────────────────────────────
function ResidencyLinkBlock({
  member, index, category, update,
}: {
  member: MemberEntry; index: number; category: string;
  update: (i: number, field: keyof MemberEntry, val: any) => void;
}) {
  const inputCls = "w-full px-3 py-2 border border-gray-300 rounded-lg text-[13px] outline-none focus:ring-2 focus:ring-[#1a56db] focus:border-transparent";
  const labelCls = "block text-[11px] font-bold text-gray-600 mb-1";
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleResidentIdChange = (val: string) => {
    update(index, 'attached_resident_id', val);
    update(index, '_lookup_result', null);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (val.trim().length < 4) return;

    timerRef.current = setTimeout(async () => {
      update(index, '_lookup_loading', true);
      try {
        const { data } = await api.get(`/admin/digital-identities/lookup/${encodeURIComponent(val.trim())}`);
        if (data.valid && data.person) {
          const p = data.person;
          update(index, 'first_name',    p.first_name   || member.first_name);
          update(index, 'middle_name',   p.middle_name  || member.middle_name);
          update(index, 'last_name',     p.last_name    || member.last_name);
          update(index, 'gender',        p.gender       || member.gender);
          update(index, 'date_of_birth', p.date_of_birth|| member.date_of_birth);
          update(index, 'phone',         p.phone        || member.phone);
          update(index, 'fayda_fin',     p.fayda_fin    || member.fayda_fin);
          update(index, 'nationality',   p.nationality  || member.nationality);
          update(index, 'marital_status',p.marital_status || member.marital_status);
          update(index, 'occupation',    p.occupation   || member.occupation);
          const fullName = [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(' ');
          update(index, '_lookup_result', { valid: true, message: `✓ Found: ${fullName}` });
        } else {
          update(index, '_lookup_result', { valid: false, message: 'No active digital ID found with this number.' });
        }
      } catch {
        update(index, '_lookup_result', { valid: false, message: 'Could not look up this ID number.' });
      } finally {
        update(index, '_lookup_loading', false);
      }
    }, 600);
  };

  const isResidential = category === 'residential';
  const localLabel    = isResidential
    ? 'This member is a local resident of this city (has a Residential Digital ID)'
    : 'This person is a local resident of this city (has a Residential Digital ID)';

  return (
    <div className="border border-blue-100 rounded-xl bg-blue-50/40 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Home size={14} className="text-blue-600 shrink-0" />
        <h4 className="text-[11px] font-black text-blue-800 uppercase tracking-wider">
          Residency Identity
        </h4>
        <span className="ml-auto text-[9px] font-bold text-blue-600 bg-blue-100 border border-blue-200 px-1.5 py-0.5 rounded">
          Optional
        </span>
      </div>

      <label className="flex items-start gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={member.is_local_resident}
          onChange={e => {
            update(index, 'is_local_resident', e.target.checked);
            if (!e.target.checked) {
              update(index, 'attached_resident_id', '');
              update(index, '_lookup_result', null);
            }
          }}
          className="w-4 h-4 mt-0.5 accent-emerald-600 shrink-0"
        />
        <span className="text-[12px] font-semibold text-slate-700 leading-tight">{localLabel}</span>
      </label>

      {member.is_local_resident ? (
        <div className="space-y-1.5">
          <label className={labelCls}>Residential Digital ID Number</label>
          <div className="relative">
            <input
              type="text"
              value={member.attached_resident_id}
              onChange={e => handleResidentIdChange(e.target.value)}
              placeholder="e.g. ET-RS-2026-OW-000001"
              className={`${inputCls} font-mono border-emerald-300 focus:ring-emerald-500 pr-9`}
            />
            {member._lookup_loading && (
              <Loader2 size={14} className="animate-spin absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-600" />
            )}
          </div>
          {member._lookup_result && (
            <p className={`text-[11px] font-bold flex items-center gap-1.5 ${member._lookup_result.valid ? 'text-emerald-700' : 'text-red-600'}`}>
              {member._lookup_result.valid
                ? <CheckCircle2 size={12} />
                : <AlertCircle size={12} />}
              {member._lookup_result.message}
            </p>
          )}
          {!member._lookup_result && !member._lookup_loading && member.attached_resident_id.length < 4 && (
            <p className="text-[10px] text-emerald-600">
              Enter the ID from their residential digital ID card — fields will auto-fill.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-[11px] text-slate-500">
            If this person is from outside this city, provide their home city details for verification purposes.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>City / Town</label>
              <input type="text" value={member.city_name}
                onChange={e => update(index, 'city_name', e.target.value)}
                placeholder="e.g. Addis Ababa" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Sub-City / Woreda</label>
              <input type="text" value={member.sub_city}
                onChange={e => update(index, 'sub_city', e.target.value)}
                placeholder="e.g. Bole" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Kebele Name</label>
              <input type="text" value={member.kebele_name}
                onChange={e => update(index, 'kebele_name', e.target.value)}
                placeholder="Kebele name" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Kebele ID Number</label>
              <input type="text" value={member.kebele_id_number}
                onChange={e => update(index, 'kebele_id_number', e.target.value)}
                placeholder="Kebele-issued ID" className={`${inputCls} font-mono`} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Photo upload sub-block ──────────────────────────────────────────────────
function PhotoUploadBlock({
  member, index, onUpdate,
}: {
  member: MemberEntry; index: number;
  onUpdate: (i: number, f: keyof MemberEntry, v: any) => void;
}) {
  const previewUrl = member._photo ? URL.createObjectURL(member._photo) : null;
  const idPreviewUrl = member._id_card ? URL.createObjectURL(member._id_card) : null;

  return (
    <div className="border border-slate-200 rounded-xl bg-slate-50 p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Camera size={14} className="text-slate-500 shrink-0" />
        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Identity Documents</h4>
        <span className="ml-auto text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">Required for ID issuance</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Passport-style photo */}
        <div>
          <label className="block text-[11px] font-bold text-gray-600 mb-1.5">
            <Camera size={11} className="inline mr-1 -mt-0.5" /> Member Photo *
          </label>
          <label className="relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-lg bg-white cursor-pointer hover:border-[#1a56db] transition-colors overflow-hidden">
            {previewUrl ? (
              <img src={previewUrl} alt="Photo preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center">
                <Upload size={20} className="text-slate-300 mx-auto mb-1" />
                <p className="text-[10px] font-bold text-slate-400">Upload Photo</p>
                <p className="text-[9px] text-slate-300">JPG, PNG max 5MB</p>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/jpg"
              className="sr-only"
              onChange={e => onUpdate(index, '_photo', e.target.files?.[0] ?? null)}
            />
          </label>
          {member._photo && (
            <button type="button" onClick={() => onUpdate(index, '_photo', null)}
              className="text-[10px] text-red-500 font-bold mt-1 hover:underline">
              × Remove
            </button>
          )}
        </div>

        {/* ID card scan */}
        <div>
          <label className="block text-[11px] font-bold text-gray-600 mb-1.5">
            <FileText size={11} className="inline mr-1 -mt-0.5" /> ID Card / Document
          </label>
          <label className="relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-lg bg-white cursor-pointer hover:border-[#1a56db] transition-colors overflow-hidden">
            {idPreviewUrl ? (
              member._id_card!.type === 'application/pdf' ? (
                <div className="text-center">
                  <FileText size={24} className="text-blue-400 mx-auto mb-1" />
                  <p className="text-[10px] font-bold text-blue-600 truncate max-w-[120px]">{member._id_card!.name}</p>
                </div>
              ) : (
                <img src={idPreviewUrl} alt="ID preview" className="w-full h-full object-cover" />
              )
            ) : (
              <div className="text-center">
                <Upload size={20} className="text-slate-300 mx-auto mb-1" />
                <p className="text-[10px] font-bold text-slate-400">Upload ID Card</p>
                <p className="text-[9px] text-slate-300">JPG, PNG, PDF max 5MB</p>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/jpg,application/pdf"
              className="sr-only"
              onChange={e => onUpdate(index, '_id_card', e.target.files?.[0] ?? null)}
            />
          </label>
          {member._id_card && (
            <button type="button" onClick={() => onUpdate(index, '_id_card', null)}
              className="text-[10px] text-red-500 font-bold mt-1 hover:underline">
              × Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Single member card ───────────────────────────────────────────────────────
function MemberCard({
  member, index, category, allowedTypes, canRemove, labels,
  onUpdate, onRemove,
}: {
  member: MemberEntry; index: number; category: string;
  allowedTypes: AllowedMembershipType[];
  canRemove: boolean; labels: any;
  onUpdate: (i: number, f: keyof MemberEntry, v: any) => void;
  onRemove: () => void;
}) {
  const inputCls = "w-full px-3 py-2 border border-gray-300 rounded-lg text-[13px] outline-none focus:ring-2 focus:ring-[#1a56db] focus:border-transparent";
  const labelCls = "block text-[11px] font-bold text-gray-600 mb-1";

  const typeFields = TYPE_FIELDS[member.membership_type] ?? [];
  const isFamily   = FAMILY_TYPES.has(member.membership_type);
  const isTenant   = member.membership_type === 'tenant';

  // Type label
  const typeInfo = allowedTypes.find(t => t.resident_type === member.membership_type);
  const generatesId = typeInfo?.generates_digital_id ?? false;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-[#0d2137]">
        <div className="flex items-center gap-2">
          <User size={14} className="text-white/70" />
          <span className="text-[12px] font-black text-white uppercase tracking-wide">
            {labels?.members_label?.replace(/s$/, '') ?? 'Member'} {index + 1}
          </span>
          {generatesId && (
            <span className="text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded ml-1">
              Digital ID will be issued
            </span>
          )}
        </div>
        {canRemove && (
          <button type="button" onClick={onRemove}
            className="p-1 hover:bg-red-500/20 rounded text-white/60 hover:text-red-300">
            <X size={14} />
          </button>
        )}
      </div>

      <div className="p-5 space-y-5">
        {/* ── Member Type selector ───────────────────────────────────────── */}
        <div>
          <label className={labelCls}>Member Type *</label>
          <select
            value={member.membership_type}
            required
            onChange={e => onUpdate(index, 'membership_type', e.target.value)}
            className={`${inputCls} bg-white`}
          >
            {allowedTypes.length > 0
              ? allowedTypes.map(t => (
                  <option key={t.resident_type} value={t.resident_type}>
                    {t.resident_type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                    {t.generates_digital_id ? ' ✦ Digital ID' : ''}
                  </option>
                ))
              : <option value={member.membership_type}>{member.membership_type}</option>
            }
          </select>
          {generatesId && (
            <p className="text-[10px] text-emerald-600 mt-1">
              A digital ID will be issued for this member type after admin approval.
            </p>
          )}
        </div>

        {/* ── Core identity ─────────────────────────────────────────────── */}
        <div>
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Personal Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>First Name *</label>
              <input type="text" value={member.first_name} required
                onChange={e => onUpdate(index, 'first_name', e.target.value)}
                className={inputCls} placeholder="First name" />
            </div>
            <div>
              <label className={labelCls}>Middle Name</label>
              <input type="text" value={member.middle_name}
                onChange={e => onUpdate(index, 'middle_name', e.target.value)}
                className={inputCls} placeholder="Father's name" />
            </div>
            <div>
              <label className={labelCls}>Last Name</label>
              <input type="text" value={member.last_name}
                onChange={e => onUpdate(index, 'last_name', e.target.value)}
                className={inputCls} placeholder="Grandfather's name" />
            </div>
            <div>
              <label className={labelCls}>Gender *</label>
              <select value={member.gender} required
                onChange={e => onUpdate(index, 'gender', e.target.value)} className={`${inputCls} bg-white`}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Date of Birth *</label>
              <input type="date" value={member.date_of_birth} required
                onChange={e => onUpdate(index, 'date_of_birth', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Nationality *</label>
              <input type="text" value={member.nationality} required
                onChange={e => onUpdate(index, 'nationality', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Marital Status *</label>
              <select value={member.marital_status} required
                onChange={e => onUpdate(index, 'marital_status', e.target.value)} className={`${inputCls} bg-white`}>
                <option value="single">Single</option>
                <option value="married">Married</option>
                <option value="divorced">Divorced</option>
                <option value="widowed">Widowed</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input type="tel" value={member.phone}
                onChange={e => onUpdate(index, 'phone', e.target.value)}
                className={inputCls} placeholder="+251 9XX XXX XXX" />
            </div>
            <div>
              <label className={labelCls}>Fayda FIN</label>
              <input type="text" value={member.fayda_fin}
                onChange={e => onUpdate(index, 'fayda_fin', e.target.value)}
                className={`${inputCls} font-mono`} placeholder="National ID (optional)" />
            </div>
          </div>

          {/* Relationship — family types only */}
          {isFamily && (
            <div className="mt-3">
              <label className={labelCls}>Relationship to Primary Member *</label>
              <input type="text" value={member.relationship} required
                onChange={e => onUpdate(index, 'relationship', e.target.value)}
                placeholder="e.g. Son, Daughter, Sibling, Spouse"
                className={inputCls} />
            </div>
          )}
        </div>

        {/* ── Type-specific fields ───────────────────────────────────────── */}
        {typeFields.length > 0 && (
          <div>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
              {member.membership_type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} Details
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {typeFields.map(f => (
                <div key={f.key}>
                  <label className={labelCls}>
                    {f.label}{f.required ? ' *' : ''}
                  </label>
                  <input
                    type="text"
                    value={(member as any)[f.key] ?? ''}
                    required={f.required}
                    onChange={e => onUpdate(index, f.key as keyof MemberEntry, e.target.value)}
                    placeholder={f.placeholder}
                    className={f.mono ? `${inputCls} font-mono` : inputCls}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Residency identity link (all types) ───────────────────────── */}
        <ResidencyLinkBlock
          member={member}
          index={index}
          category={category}
          update={onUpdate}
        />

        {/* ── Photo & ID card upload ──────────────────────────────────────── */}
        <PhotoUploadBlock member={member} index={index} onUpdate={onUpdate} />
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function SecondaryResidentForm() {
  const navigate   = useNavigate();
  const store      = usePortalAuthStore();
  const propertyId = store.propertyId;
  const category   = store.category ?? 'residential';
  const labels     = store.labels;

  // Allowed types — from store or live fetch
  const storedTypes = store.allowed_membership_types?.filter(t => !t.is_primary_role) ?? [];
  const { data: dashData } = useQuery({
    queryKey: ['portal-dashboard-types', propertyId],
    queryFn: async () => {
      const { data } = await apiPortal.get('/property-portal/me');
      return data?.data ?? data;
    },
    enabled: !!propertyId && storedTypes.length === 0,
    staleTime: 60_000,
  });
  const liveTypes = ((dashData?.allowed_membership_types ?? []) as AllowedMembershipType[]).filter(t => !t.is_primary_role);
  const allowedTypes: AllowedMembershipType[] = storedTypes.length > 0 ? storedTypes : liveTypes;
  const defaultType = allowedTypes[0]?.resident_type ?? (category === 'residential' ? 'family_member' : 'student');

  const [members, setMembers] = useState<MemberEntry[]>([emptyMember(defaultType)]);
  const [loading,  setLoading] = useState(false);

  // When allowed types load and members still have the placeholder type, update
  useEffect(() => {
    if (allowedTypes.length > 0 && members[0]?.membership_type !== allowedTypes[0].resident_type) {
      setMembers(prev => prev.map((m, i) =>
        i === 0 ? { ...m, membership_type: allowedTypes[0].resident_type } : m
      ));
    }
  }, [allowedTypes.length]);

  const add    = () => setMembers(prev => [...prev, emptyMember(defaultType)]);
  const remove = (i: number) => members.length > 1 && setMembers(prev => prev.filter((_, idx) => idx !== i));
  const update = (i: number, field: keyof MemberEntry, val: any) =>
    setMembers(prev => prev.map((m, idx) => idx === i ? { ...m, [field]: val } : m));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      for (const m of members) {
        if (!m.first_name.trim()) {
          toast.error('First name is required for all members');
          setLoading(false); return;
        }
        if (!m.date_of_birth) {
          toast.error('Date of birth is required');
          setLoading(false); return;
        }
        if (FAMILY_TYPES.has(m.membership_type) && !m.relationship.trim()) {
          toast.error(`Relationship is required for ${m.membership_type.replace(/_/g, ' ')}`);
          setLoading(false); return;
        }
      }

      // Build multipart FormData — files need indexed field names like residents[0][photo]
      const formData = new FormData();
      members.forEach((m, i) => {
        const { _lookup_loading, _lookup_result, _photo, _id_card, ...rest } = m;
        const resident: Record<string, any> = {
          ...rest,
          type: m.membership_type,
          attached_resident_id: m.is_local_resident && m.attached_resident_id ? m.attached_resident_id : '',
          is_local_resident:    m.is_local_resident ? 'yes' : 'no',
          city_name:        !m.is_local_resident ? m.city_name        : '',
          sub_city:         !m.is_local_resident ? m.sub_city         : '',
          kebele_name:      !m.is_local_resident ? m.kebele_name      : '',
          kebele_id_number: !m.is_local_resident ? m.kebele_id_number : '',
          birth_place:      m.birth_place,
        };
        Object.entries(resident).forEach(([key, val]) => {
          if (val !== undefined && val !== null) {
            formData.append(`residents[${i}][${key}]`, String(val));
          }
        });
        if (_photo)   formData.append(`residents[${i}][photo]`,   _photo,   _photo.name);
        if (_id_card) formData.append(`residents[${i}][id_card]`, _id_card, _id_card.name);
      });

      await apiPortal.post(
        `/property-portal/properties/${propertyId}/residents`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      toast.success(`${members.length} registration${members.length > 1 ? 's' : ''} submitted for admin review`);
      navigate(`/la/property-portal/${category}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Failed to submit registrations');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] p-5">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button type="button" onClick={() => navigate(-1)}
            className="p-2 hover:bg-slate-100 rounded-lg">
            <ArrowLeft size={18} className="text-slate-500" />
          </button>
          <div>
            <h1 className="text-xl font-black text-[#0d2137]">
              {labels?.add_member_label ?? 'Register Member'}
            </h1>
            <p className="text-[12px] text-slate-400 mt-0.5">
              {store.category_name} · Submit for admin verification
            </p>
          </div>
        </div>

        {/* Info banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-5 flex items-start gap-3">
          <MapPin size={15} className="text-blue-600 mt-0.5 shrink-0" />
          <div className="text-[11.5px] text-blue-800 leading-relaxed">
            <strong>How residency linking works:</strong> If the member lives in this city and has a Residential Digital ID,
            check the box and enter their ID — their information will auto-fill.
            If they're from another city, you can optionally provide their kebele details.
            Linking helps the government maintain a complete national registry.
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {members.map((member, index) => (
            <MemberCard
              key={index}
              member={member}
              index={index}
              category={category}
              allowedTypes={allowedTypes}
              canRemove={members.length > 1}
              labels={labels}
              onUpdate={update}
              onRemove={() => remove(index)}
            />
          ))}

          {/* Add another */}
          <button type="button" onClick={add}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-[#1a56db] text-[#1a56db] rounded-xl hover:bg-blue-50 font-bold text-sm transition-colors">
            <Plus size={16} /> Add Another {labels?.members_label?.replace(/s$/, '') ?? 'Member'}
          </button>

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold text-[13px]">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 px-6 py-3 bg-[#1a56db] text-white rounded-xl hover:bg-[#1648c0] disabled:opacity-50 font-bold text-[13px] flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading
                ? 'Submitting...'
                : `Submit ${members.length > 1 ? `${members.length} Registrations` : 'Registration'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

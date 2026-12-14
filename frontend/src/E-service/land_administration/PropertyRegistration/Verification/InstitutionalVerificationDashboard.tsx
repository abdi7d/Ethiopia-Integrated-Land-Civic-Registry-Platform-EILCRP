import * as React from 'react';
import { useInstitutionalPending, useApproveInstitutional } from '../../../../hooks/useVerification';
import { 
  Building2, CheckCircle2, ShieldCheck, RefreshCw, 
  ArrowLeft, FileText, User, IdCard, Phone, 
  MapPin, Check, AlertCircle, Copy, Printer 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useSystemRoot } from '../../../../hooks/useSystemSettings';

import { Breadcrumb, type BreadcrumbItem } from '@/components/common/Breadcrumb';

const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || "http://localhost:8002";

export default function InstitutionalVerificationDashboard() {
  const { data: queueData, isLoading: queueLoading, refetch: refetchQueue } = useInstitutionalPending();
  const approveMutation = useApproveInstitutional();
  const { data: systemRoot } = useSystemRoot();

  const [selectedProperty, setSelectedProperty] = React.useState<any | null>(null);
  const [comments, setComments] = React.useState('');
  const [credentials, setCredentials] = React.useState<{ username: string; pin: string } | null>(null);

  const properties = queueData?.properties || [];
  const selectedReq = selectedProperty?.resident_requests?.[0];
  const selectedOwnerData = selectedReq?.request_data;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Dashboard", code: "dash", onClick: () => setSelectedProperty(null) },
    { label: "Institutional Verifications", code: "verifications" },
    { 
      label: "Institutional Crosscheck Hub", 
      code: "queue", 
      onClick: selectedProperty ? () => setSelectedProperty(null) : undefined,
      isLast: !selectedProperty
    },
    ...(selectedProperty ? [{ label: `Property #${selectedProperty.id}`, code: "detail", isLast: true }] : [])
  ];

  const handleApprove = async () => {
    if (!selectedProperty) return;
    try {
      const res = await approveMutation.mutateAsync({
        propertyId: selectedProperty.id,
        comments
      });
      if (res?.credentials) {
        setCredentials(res.credentials);
      }
      refetchQueue();
    } catch (e) {
      // Handled by react-query onError
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Credentials copied!");
  };

  return (
    <div className="w-full max-w-full space-y-4 font-sans text-app-dark pb-20">
      
      {/* Breadcrumb */}
      <Breadcrumb 
        items={breadcrumbs} 
        onBack={selectedProperty ? () => setSelectedProperty(null) : undefined}
      />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-app-muted/20 pb-3">
        <div>
          <h1 className="text-[14px] font-black text-app-dark tracking-wider uppercase flex items-center gap-2">
            <Building2 size={18} className="text-app-accent" /> Institutional Verification Office
          </h1>
          <p className="text-[11px] text-app-muted font-medium mt-0.5">
            Review and verify government, educational, and commercial properties. Approving generates multi-role Institutional Digital IDs and credentials.
          </p>
        </div>
        {!selectedProperty && (
          <button 
            onClick={() => refetchQueue()} 
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10.5px] font-black uppercase tracking-wider text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 transition-all rounded-none cursor-pointer"
          >
            <RefreshCw size={12} className={approveMutation.isPending ? "animate-spin" : ""} /> Refresh Queue
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!selectedProperty ? (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-app-muted/30 p-4 flex items-center gap-4 shadow-xs rounded-none">
                <div className="w-10 h-10 bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200 shrink-0 rounded-none">
                  <Building2 size={20} />
                </div>
                <div>
                  <p className="text-[9px] font-black text-app-muted uppercase tracking-widest">Pending Institutions</p>
                  <p className="text-[22px] font-black text-app-dark tracking-tight leading-none mt-1">{properties.length}</p>
                </div>
              </div>
              
              <div className="bg-white border border-app-muted/30 p-4 flex items-center gap-4 shadow-xs rounded-none">
                <div className="w-10 h-10 bg-slate-100 text-app-dark flex items-center justify-center border border-app-muted/30 shrink-0 rounded-none">
                  <IdCard size={20} />
                </div>
                <div>
                  <p className="text-[9px] font-black text-app-muted uppercase tracking-widest">Local Residents Linked</p>
                  <p className="text-[22px] font-black text-app-dark tracking-tight leading-none mt-1">
                    {properties.filter((p: any) => {
                      const ownerData = p.resident_requests?.[0]?.request_data;
                      return ownerData?.attached_resident_id ? true : (ownerData?.is_local_resident === 'yes');
                    }).length}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-app-muted/30 p-4 flex items-center gap-4 shadow-xs rounded-none">
                <div className="w-10 h-10 bg-emerald-50 text-app-success flex items-center justify-center border border-emerald-200 shrink-0 rounded-none">
                  <RefreshCw size={20} />
                </div>
                <div>
                  <p className="text-[9px] font-black text-app-muted uppercase tracking-widest">External Commuters</p>
                  <p className="text-[22px] font-black text-app-dark tracking-tight leading-none mt-1">
                    {properties.filter((p: any) => {
                      const ownerData = p.resident_requests?.[0]?.request_data;
                      const isLocal = ownerData?.attached_resident_id ? true : (ownerData?.is_local_resident === 'yes');
                      return !isLocal;
                    }).length}
                  </p>
                </div>
              </div>
            </div>

            {/* Verification Queue Grid */}
            <div className="bg-white border border-app-muted/30 shadow-xs rounded-none">
              <div className="px-5 py-4 border-b border-app-muted/20 bg-slate-50 flex items-center justify-between">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-app-dark">Verification Pending Queue</h3>
                <span className="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 font-bold uppercase tracking-wider rounded-none">
                  {properties.length} Awaiting Review
                </span>
              </div>

              {queueLoading ? (
                <div className="p-16 text-center text-app-muted font-medium text-[13px]">
                  Loading institutional queue...
                </div>
              ) : properties.length === 0 ? (
                <div className="p-16 text-center text-app-muted italic text-[12px]">
                  ✓ All institutional properties have been verified. Queue is clean!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#cbd5e1] text-app-dark border-b border-app-muted text-[9.5px] font-black uppercase tracking-wider">
                        <th className="p-4">Property Code</th>
                        <th className="p-4">Institution Type</th>
                        <th className="p-4">Principal / Representative</th>
                        <th className="p-4">Residency Context</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf2f4]">
                      {properties.map((prop: any) => {
                        const ownerReq = prop.resident_requests?.[0];
                        const ownerData = ownerReq?.request_data;
                        const isLocal = ownerData?.attached_resident_id 
                          ? true 
                          : (ownerData?.is_local_resident === 'yes' || ownerData?.is_local_resident === true || ownerData?.is_local_resident === 'true');

                        return (
                          <tr key={prop.id} className="hover:bg-slate-50 transition-colors group">
                            <td className="p-4 text-[13px] font-black text-app-dark font-mono">{prop.full_code}</td>
                            <td className="p-4 text-[12px] font-medium text-app-dark">
                              <span className="bg-slate-100 border border-app-muted/30 px-2.5 py-1 text-[11px] font-bold text-app-dark rounded-none">
                                {prop.property_type?.name || 'School / Commercial'}
                              </span>
                            </td>
                            <td className="p-4">
                              {ownerData ? (
                                <div>
                                  <p className="text-[12px] font-bold text-app-dark">
                                    {ownerData.first_name} {ownerData.middle_name} {ownerData.last_name}
                                  </p>
                                  <p className="text-[10px] text-app-muted font-mono">{ownerData.phone || 'No phone'}</p>
                                </div>
                              ) : (
                                <span className="text-[11px] text-app-muted italic">No representative registered</span>
                              )}
                            </td>
                            <td className="p-4">
                              {isLocal ? (
                                <span className="text-[11px] font-black uppercase tracking-wider text-app-success flex items-center gap-1">
                                  ✓ Local Resident (ID Linked)
                                </span>
                              ) : (
                                <span className="text-[11px] font-black uppercase tracking-wider text-amber-700 flex items-center gap-1">
                                  ○ External Commuter ({ownerData?.commuter_home_city || "External"})
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-right">
                              <button 
                                onClick={() => {
                                  setSelectedProperty(prop);
                                  setComments('');
                                }}
                                className="px-4 py-1.5 text-[10px] font-black uppercase tracking-wider bg-app-accent text-white hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer shadow-xs"
                              >
                                Review Application
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="detail"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            {/* Back Button */}
            <button 
              onClick={() => {
                setSelectedProperty(null);
                setCredentials(null);
              }}
              className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-app-dark hover:text-app-accent transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} /> Back to Queue
            </button>

            {/* Split Screen Application Review */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Properties and Principal Details */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* 1. Property Details Card */}
                <div className="bg-white border border-app-muted/30 p-6 space-y-4 shadow-xs rounded-none">
                  <div className="flex items-center justify-between border-b border-app-muted/20 pb-3">
                    <h3 className="text-[12px] font-black uppercase tracking-wider text-app-dark flex items-center gap-2">
                      <Building2 size={16} className="text-app-accent" /> Property Registry Entry
                    </h3>
                    <span className="font-mono text-[12px] font-black text-app-dark bg-slate-100 border border-app-muted/30 px-3 py-1 rounded-none">
                      {selectedProperty.full_code}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-app-muted">Jurisdiction Woreda / Kebele</p>
                      <p className="text-[12px] font-bold text-app-dark mt-1">
                        {selectedProperty.block?.jurisdiction?.name || systemRoot?.name || 'Gelan City'} / Block {selectedProperty.block?.code || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-app-muted">Registry Category & Type</p>
                      <p className="text-[12px] font-bold text-app-dark mt-1">
                        {selectedProperty.property_type?.category?.name || 'Educational'} · {selectedProperty.property_type?.name}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. Principal Registration Card */}
                <div className="bg-white border border-app-muted/30 p-6 space-y-6 shadow-xs rounded-none">
                  <div className="flex items-center justify-between border-b border-app-muted/20 pb-3">
                    <h3 className="text-[12px] font-black uppercase tracking-wider text-app-dark flex items-center gap-2">
                      <User size={16} className="text-app-accent" /> Representative / Principal
                    </h3>
                    
                    {(() => {
                      const isLocalVal = selectedProperty.resident_requests?.[0]?.request_data?.is_local_resident;
                      const attachedId = selectedProperty.resident_requests?.[0]?.request_data?.attached_resident_id;
                      return attachedId ? true : (isLocalVal === 'yes' || isLocalVal === true || isLocalVal === 'true');
                    })() ? (
                      <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-app-success border border-emerald-200 px-2.5 py-1 rounded-none">
                        Local {systemRoot?.name || 'Gelan'} Resident
                      </span>
                    ) : (
                      <span className="text-[9px] font-black uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-none">
                        Commuter / External
                      </span>
                    )}
                  </div>

                  {selectedProperty.resident_requests?.[0]?.request_data ? (
                    <div className="space-y-6">
                      <div className="flex gap-6 items-start">
                        {/* Biometric Snapshot Mock */}
                        <div className="w-24 h-32 bg-slate-50 border border-app-muted/30 flex flex-col items-center justify-center p-2 text-center text-app-muted shrink-0 rounded-none">
                          {selectedProperty.resident_requests[0].request_data.photo_path ? (
                            <img 
                              src={`${ASSET_BASE}/storage/${selectedProperty.resident_requests[0].request_data.photo_path}`}
                              alt="Biometric Snapshot" 
                              className="w-full h-full object-cover rounded-none" 
                            />
                          ) : (
                            <>
                              <User size={24} className="text-app-muted/40 mb-1" />
                              <span className="text-[8px] uppercase font-bold tracking-tighter">No Photo</span>
                            </>
                          )}
                        </div>

                        {/* Person Telemetry */}
                        <div className="flex-1 grid grid-cols-2 gap-x-6 gap-y-4">
                          <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-app-muted">Full Name</p>
                            <p className="text-[13px] font-black text-app-dark mt-1">
                              {selectedProperty.resident_requests[0].request_data.first_name} {selectedProperty.resident_requests[0].request_data.middle_name} {selectedProperty.resident_requests[0].request_data.last_name}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-app-muted">Fayda FIN</p>
                            <p className="text-[12px] font-bold text-app-dark font-mono mt-1">
                              {selectedProperty.resident_requests[0].request_data.fayda_fin || 'Not Provided'}
                            </p>
                          </div>

                          <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-app-muted">Gender & DOB</p>
                            <p className="text-[12px] font-medium text-app-dark mt-1">
                              {selectedProperty.resident_requests[0].request_data.gender} · {selectedProperty.resident_requests[0].request_data.date_of_birth || 'N/A'}
                            </p>
                          </div>

                          <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-app-muted">Phone</p>
                            <p className="text-[12px] font-medium text-app-dark mt-1">
                              {selectedProperty.resident_requests[0].request_data.phone || 'N/A'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Central Resident Digital ID Alignment & Property Linkage Matrix */}
                      <div className="border-t border-app-muted/20 pt-6 space-y-6">
                        <div className="flex items-center justify-between">
                          <h4 className="text-[11px] font-black uppercase tracking-widest text-app-dark flex items-center gap-2">
                            <ShieldCheck size={16} className="text-app-accent" /> Identity & Residence Verification Matrix
                          </h4>
                          <span className="text-[9px] bg-slate-100 text-app-dark font-black border border-app-muted/30 px-2 py-0.5 font-mono uppercase rounded-none">
                            ID: {selectedOwnerData.attached_resident_id}
                          </span>
                        </div>

                        {selectedOwnerData.is_local_resident === 'yes' ? (
                          selectedReq.linked_residential_identity ? (
                            (() => {
                              const official = selectedReq.linked_residential_identity;
                              const officialPerson = official.person || {};
                              const officialRes = official.residency_record || {};
                              const officialProp = officialRes.property || {};
                              const officialBlock = officialProp.block || {};
                              const officialJur = officialBlock.jurisdiction || {};
                              const officialUnit = officialRes.unit || {};

                              const checkMatch = (val1: string, val2: string) => {
                                return (val1 || '').trim().toLowerCase() === (val2 || '').trim().toLowerCase();
                              };

                              const matches = {
                                firstName: checkMatch(selectedOwnerData.first_name, officialPerson.first_name),
                                middleName: checkMatch(selectedOwnerData.middle_name, officialPerson.middle_name),
                                lastName: checkMatch(selectedOwnerData.last_name, officialPerson.last_name),
                                fayda: checkMatch(selectedOwnerData.fayda_fin, officialPerson.fayda_fin),
                                phone: checkMatch(selectedOwnerData.phone, officialPerson.phone),
                              };

                              const overallMatch = Object.values(matches).every(Boolean);

                              return (
                                <div className="space-y-6">
                                  {/* Biometric Comparison Card */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-slate-50 border border-app-muted/30 p-4 rounded-none flex flex-col items-center">
                                      <span className="text-[9px] font-black uppercase tracking-widest text-app-muted mb-2">Claimed Biometric Snapshot</span>
                                      <div className="w-24 h-32 bg-white border border-app-muted/30 flex items-center justify-center overflow-hidden rounded-none shadow-2xs">
                                        {selectedOwnerData.photo_path ? (
                                          <img 
                                            src={`${ASSET_BASE}/storage/${selectedOwnerData.photo_path}`}
                                            alt="Claimed" 
                                            className="w-full h-full object-cover" 
                                          />
                                        ) : (
                                          <User size={32} className="text-app-muted/40" />
                                        )}
                                      </div>
                                    </div>
                                    <div className="bg-slate-50 border border-app-muted/30 p-4 rounded-none flex flex-col items-center">
                                      <span className="text-[9px] font-black uppercase tracking-widest text-app-muted mb-2">Official Identity Photo</span>
                                      <div className="w-24 h-32 bg-white border border-app-muted/30 flex items-center justify-center overflow-hidden rounded-none shadow-2xs">
                                        {officialPerson.photo_path ? (
                                          <img 
                                            src={`${ASSET_BASE}/storage/${officialPerson.photo_path}`}
                                            alt="Official" 
                                            className="w-full h-full object-cover" 
                                          />
                                        ) : (
                                          <User size={32} className="text-app-muted/40" />
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Data Match Table */}
                                  <div className="border border-app-muted/30 overflow-hidden bg-white shadow-xs rounded-none">
                                    <div className="px-4 py-3 bg-[#cbd5e1] border-b border-app-muted flex items-center justify-between">
                                      <span className="text-[10px] font-black uppercase tracking-wider text-app-dark">Telemetry Comparison</span>
                                      {overallMatch ? (
                                        <span className="text-[9.5px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 uppercase tracking-wide rounded-none">
                                          ✓ Full Match
                                        </span>
                                      ) : (
                                        <span className="text-[9.5px] font-bold bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 uppercase tracking-wide rounded-none">
                                          ⚠ Mismatches Found
                                        </span>
                                      )}
                                    </div>
                                    <div className="divide-y divide-[#edf2f4]">
                                      {/* Row 1: Name */}
                                      <div className="p-3.5 grid grid-cols-12 gap-2 text-[12px] items-center">
                                        <div className="col-span-3 text-app-muted font-bold uppercase text-[9px] tracking-wider">First Name</div>
                                        <div className="col-span-4 font-semibold text-app-dark">{selectedOwnerData.first_name}</div>
                                        <div className="col-span-3 text-app-dark font-medium">{officialPerson.first_name || '—'}</div>
                                        <div className="col-span-2 text-right">
                                          {matches.firstName ? (
                                            <span className="text-app-success font-bold text-[11px] bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-none">Match</span>
                                          ) : (
                                            <span className="text-amber-800 font-bold text-[11px] bg-amber-50 px-2 py-0.5 border border-amber-200 rounded-none">Variance</span>
                                          )}
                                        </div>
                                      </div>
                                      {/* Row 2: Father Name */}
                                      <div className="p-3.5 grid grid-cols-12 gap-2 text-[12px] items-center">
                                        <div className="col-span-3 text-app-muted font-bold uppercase text-[9px] tracking-wider">Father's Name</div>
                                        <div className="col-span-4 font-semibold text-app-dark">{selectedOwnerData.middle_name}</div>
                                        <div className="col-span-3 text-app-dark font-medium">{officialPerson.middle_name || '—'}</div>
                                        <div className="col-span-2 text-right">
                                          {matches.middleName ? (
                                            <span className="text-app-success font-bold text-[11px] bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-none">Match</span>
                                          ) : (
                                            <span className="text-amber-800 font-bold text-[11px] bg-amber-50 px-2 py-0.5 border border-amber-200 rounded-none">Variance</span>
                                          )}
                                        </div>
                                      </div>
                                      {/* Row 3: Grandfather Name */}
                                      <div className="p-3.5 grid grid-cols-12 gap-2 text-[12px] items-center">
                                        <div className="col-span-3 text-app-muted font-bold uppercase text-[9px] tracking-wider">Grandfather's Name</div>
                                        <div className="col-span-4 font-semibold text-app-dark">{selectedOwnerData.last_name}</div>
                                        <div className="col-span-3 text-app-dark font-medium">{officialPerson.last_name || '—'}</div>
                                        <div className="col-span-2 text-right">
                                          {matches.lastName ? (
                                            <span className="text-app-success font-bold text-[11px] bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-none">Match</span>
                                          ) : (
                                            <span className="text-amber-800 font-bold text-[11px] bg-amber-50 px-2 py-0.5 border border-amber-200 rounded-none">Variance</span>
                                          )}
                                        </div>
                                      </div>
                                      {/* Row 4: Fayda ID */}
                                      <div className="p-3.5 grid grid-cols-12 gap-2 text-[12px] items-center">
                                        <div className="col-span-3 text-app-muted font-bold uppercase text-[9px] tracking-wider">Fayda FIN</div>
                                        <div className="col-span-4 font-mono font-bold text-app-dark">{selectedOwnerData.fayda_fin || 'Not provided'}</div>
                                        <div className="col-span-3 font-mono text-app-dark font-semibold">{officialPerson.fayda_fin || '—'}</div>
                                        <div className="col-span-2 text-right">
                                          {matches.fayda ? (
                                            <span className="text-app-success font-bold text-[11px] bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-none">Match</span>
                                          ) : (
                                            <span className="text-amber-800 font-bold text-[11px] bg-amber-50 px-2 py-0.5 border border-amber-200 rounded-none">Variance</span>
                                          )}
                                        </div>
                                      </div>
                                      {/* Row 5: Phone */}
                                      <div className="p-3.5 grid grid-cols-12 gap-2 text-[12px] items-center">
                                        <div className="col-span-3 text-app-muted font-bold uppercase text-[9px] tracking-wider">Phone</div>
                                        <div className="col-span-4 font-semibold text-app-dark">{selectedOwnerData.phone}</div>
                                        <div className="col-span-3 text-app-dark font-medium">{officialPerson.phone || '—'}</div>
                                        <div className="col-span-2 text-right">
                                          {matches.phone ? (
                                            <span className="text-app-success font-bold text-[11px] bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-none">Match</span>
                                          ) : (
                                            <span className="text-amber-800 font-bold text-[11px] bg-amber-50 px-2 py-0.5 border border-amber-200 rounded-none">Variance</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Primary Residential Property Linkage */}
                                  <div className="p-5 bg-slate-50 border border-app-muted/30 rounded-none space-y-4">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-app-dark border-b border-app-muted/20 pb-1.5 block">Linked Primary Residential Property</span>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <span className="text-[9px] font-black uppercase text-app-muted">Jurisdiction & Kebele Address</span>
                                        <p className="text-[12.5px] font-bold text-app-dark mt-1">
                                          {officialJur.name || systemRoot?.name || 'Gelan City'} / Block {officialBlock.code || 'N/A'}
                                        </p>
                                      </div>
                                      <div>
                                        <span className="text-[9px] font-black uppercase text-app-muted">Residential Property Code</span>
                                        <p className="text-[12.5px] font-mono font-bold text-app-dark mt-1">
                                          {officialProp.full_code || 'N/A'}
                                        </p>
                                      </div>
                                      <div>
                                        <span className="text-[9px] font-black uppercase text-app-muted">Residential Unit Number</span>
                                        <p className="text-[12.5px] font-bold text-app-dark mt-1">
                                          Unit {officialUnit.unit_number || 'N/A'}
                                        </p>
                                      </div>
                                      <div>
                                        <span className="text-[9px] font-black uppercase text-app-muted">Registry Occupancy Status</span>
                                        <p className="text-[11px] font-black uppercase text-app-success mt-1 flex items-center gap-1">
                                          <CheckCircle2 size={12} /> {officialRes.residency_type || 'Residential Occupant'}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()
                          ) : (
                            <div className="p-4 bg-amber-50 border border-amber-200 flex gap-3 text-amber-800 rounded-none">
                              <AlertCircle size={18} className="shrink-0 mt-0.5 text-amber-700" />
                              <div>
                                <p className="text-[11px] font-black uppercase">Identity Registry Warning</p>
                                <p className="text-[11px] font-medium leading-relaxed mt-0.5">
                                  The entered Digital ID <strong className="font-mono">{selectedOwnerData.attached_resident_id}</strong> is not registered as an active digital identity in {systemRoot?.name || 'Gelan City'}. Please cross-reference with the Central Resident Digital ID Office.
                                </p>
                              </div>
                            </div>
                          )
                        ) : (
                          <div className="p-4 bg-slate-50 border border-app-muted/30 flex gap-3 rounded-none">
                            <IdCard size={18} className="text-app-dark shrink-0" />
                            <div>
                              <p className="text-[11px] font-black text-app-dark uppercase">Commuter / External Identity Attached</p>
                              <p className="text-[11px] text-app-muted font-medium leading-relaxed mt-0.5">
                                Attached External ID Number: <strong className="font-mono text-app-dark">{selectedOwnerData.external_kebele_id}</strong>.
                                Origin Location: <strong className="font-bold text-app-dark">{selectedOwnerData.commuter_home_city || 'External City'}</strong>.
                                This will classify the individual as a commuter, establishing the transport capacity weight vector.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-app-muted italic text-[12px]">Application payload missing.</p>
                  )}
                </div>
              </div>

              {/* Right Column: Approval Action Panel */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Decision Panel */}
                <div className="bg-white border border-app-muted/30 p-6 space-y-5 shadow-xs rounded-none">
                  <h4 className="text-[12px] font-black uppercase tracking-wider text-app-dark">Decision Center</h4>
                  
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-app-muted uppercase tracking-widest">Office Review Comments</label>
                    <textarea
                      placeholder="Enter verification notes..."
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      rows={3}
                      className="w-full border border-app-muted/30 px-3 py-2 text-[12px] font-medium placeholder:text-app-muted/40 focus:border-app-accent outline-none text-app-dark rounded-none"
                    />
                  </div>

                  {!credentials ? (
                    <button
                      onClick={handleApprove}
                      disabled={approveMutation.isPending}
                      className="w-full py-3 bg-app-accent text-white text-[11px] font-black uppercase tracking-widest hover:bg-app-accent-dark transition-colors shadow-xs disabled:opacity-50 rounded-none cursor-pointer"
                    >
                      {approveMutation.isPending ? "Issuing ID..." : "Verify & Issue Institutional ID"}
                    </button>
                  ) : (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 space-y-4 rounded-none">
                      <div className="flex gap-2 text-emerald-800">
                        <Check size={16} className="shrink-0" />
                        <div>
                          <p className="text-[11px] font-black uppercase">Property Activated Successfully</p>
                          <p className="text-[10px] font-medium leading-relaxed mt-0.5">
                            Institutional portal credentials generated. Provide these to the principal.
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-emerald-100 pt-3">
                        <div>
                          <p className="text-[8px] font-black text-app-success uppercase tracking-widest">Portal Username</p>
                          <div className="flex items-center justify-between bg-white px-3 py-1.5 border border-emerald-100 mt-1 font-mono text-[12px] font-black text-app-dark rounded-none">
                            <span>{credentials.username}</span>
                            <button onClick={() => copyToClipboard(credentials.username)} className="text-app-muted hover:text-app-dark cursor-pointer"><Copy size={12} /></button>
                          </div>
                        </div>
                        
                        <div>
                          <p className="text-[8px] font-black text-app-success uppercase tracking-widest">Portal Security PIN</p>
                          <div className="flex items-center justify-between bg-white px-3 py-1.5 border border-emerald-100 mt-1 font-mono text-[12px] font-black text-app-accent rounded-none">
                            <span>{credentials.pin}</span>
                            <button onClick={() => copyToClipboard(credentials.pin)} className="text-app-muted hover:text-app-accent cursor-pointer"><Copy size={12} /></button>
                          </div>
                        </div>
                      </div>

                      <button 
                        onClick={() => window.print()}
                        className="w-full flex items-center justify-center gap-2 py-2 border border-app-success text-emerald-800 hover:bg-emerald-100/50 text-[10px] font-black uppercase tracking-wider transition-all rounded-none cursor-pointer"
                      >
                        <Printer size={12} /> Print Credentials Receipt
                      </button>
                    </div>
                  )}
                </div>

                {/* Audit Integrity Guard */}
                <div className="bg-app-dark text-white p-6 space-y-4 shadow-xs rounded-none">
                  <h5 className="text-[9px] font-black uppercase tracking-[0.2em] text-app-muted border-b border-white/10 pb-3 font-mono">Government Guard</h5>
                  <div className="flex gap-3">
                    <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-app-light leading-relaxed font-mono">
                      This action will officially issue an **Institutional Identity Card** linked directly to the OIDC Fayda ledger. All changes are logged for municipal auditing.
                    </p>
                  </div>
                </div>

              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

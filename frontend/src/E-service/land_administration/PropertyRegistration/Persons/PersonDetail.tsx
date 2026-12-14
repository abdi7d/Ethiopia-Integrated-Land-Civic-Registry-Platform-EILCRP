import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, MapPin, Home, ShieldCheck, Briefcase, Calendar, Building2, QrCode } from 'lucide-react';
import { usePerson, useIssueDigitalId } from '../../../../hooks/useResidents';
import { motion } from 'framer-motion';

const PersonDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: person, isLoading } = usePerson(Number(id));
    const issueIdMut = useIssueDigitalId();

    if (isLoading) return <div className="p-10 text-center text-slate-400">Loading profile...</div>;
    if (!person) return <div className="p-10 text-center text-slate-400">Person not found.</div>;

    const handleIssueId = () => {
        if (window.confirm('Issue a official digital identity for this resident?')) {
            issueIdMut.mutate(person.id);
        }
    };

    return (
        <div className="p-6 max-w-[1200px] mx-auto">
            <button 
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-slate-500 hover:text-[#1a56db] transition-colors mb-6 text-sm font-semibold"
            >
                <ArrowLeft size={16} /> Back to Registry
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Profile Card */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white border border-slate-200 p-8 text-center shadow-sm">
                        <div className="w-24 h-24 rounded-full bg-slate-50 flex items-center justify-center text-[#1a56db] mx-auto mb-6 border-4 border-white shadow-md">
                            <User size={48} />
                        </div>
                        <h1 className="text-xl font-bold text-[#0d2137]">{person.first_name} {person.middle_name} {person.last_name}</h1>
                        <p className="text-slate-500 text-sm mb-4">Resident ID: {person.digital_identity?.resident_id_number || 'No active ID'}</p>
                        
                        <div className="flex justify-center gap-2 mb-6">
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-green-50 text-green-700 uppercase rounded-full">Active</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-50 text-blue-700 uppercase rounded-full border border-blue-100">Verified</span>
                        </div>

                        {!person.digital_identity && (
                            <button 
                                onClick={handleIssueId}
                                disabled={issueIdMut.isPending}
                                className="w-full py-2.5 bg-[#1a56db] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#1a56db]/90 transition-all shadow-lg shadow-[#1a56db]/20 disabled:opacity-50"
                            >
                                <QrCode size={16} /> Issue Digital ID
                            </button>
                        )}
                        
                        {person.digital_identity && (
                            <div className="p-4 bg-slate-50 border border-slate-100 text-left">
                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Digital ID Token</p>
                                <div className="flex items-center gap-2">
                                    <code className="text-[11px] font-mono text-slate-600 truncate flex-1">{person.digital_identity.qr_token}</code>
                                    <QrCode size={16} className="text-[#1a56db]" />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bg-white border border-slate-200 p-6 shadow-sm">
                        <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-4">Contact Info</h3>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                                    <Phone size={14} />
                                </div>
                                <div>
                                    <p className="text-[13px] font-bold text-[#0d2137]">{person.phone || 'N/A'}</p>
                                    <p className="text-[11px] text-slate-400">Mobile Phone</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                                    <ShieldCheck size={14} />
                                </div>
                                <div>
                                    <p className="text-[13px] font-bold text-[#0d2137]">{person.kebele_id_number || 'N/A'}</p>
                                    <p className="text-[11px] text-slate-400">Official ID</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Active Residency */}
                    <div className="bg-white border border-slate-200 overflow-hidden shadow-sm">
                        <div className="px-6 py-4 bg-[#f8fafc] border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-sm font-bold text-[#0d2137] flex items-center gap-2"><MapPin size={16} /> Active Residency</h3>
                        </div>
                        <div className="p-6">
                            {person.active_residency ? (
                                <div className="flex items-start gap-6">
                                    <div className="p-4 bg-slate-50 border border-slate-100">
                                        <Building2 size={32} className="text-slate-300" />
                                    </div>
                                    <div className="flex-1 grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-[11px] text-slate-400 uppercase font-bold">Property</p>
                                            <p className="text-[14px] font-bold text-[#0d2137]">{person.active_residency.property?.full_code}</p>
                                        </div>
                                        <div>
                                            <p className="text-[11px] text-slate-400 uppercase font-bold">Unit</p>
                                            <p className="text-[14px] font-bold text-[#0d2137]">{person.active_residency.unit?.unit_number || 'Main'}</p>
                                        </div>
                                        <div>
                                            <p className="text-[11px] text-slate-400 uppercase font-bold">Type</p>
                                            <p className="text-[14px] font-bold text-[#1a56db] uppercase">{person.active_residency.residency_type?.replace('_', ' ')}</p>
                                        </div>
                                        <div>
                                            <p className="text-[11px] text-slate-400 uppercase font-bold">Joined</p>
                                            <p className="text-[14px] font-bold text-[#0d2137]">{new Date(person.active_residency.started_at).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-10 text-slate-400 italic">No active residency records found for this person.</div>
                            )}
                        </div>
                    </div>

                    {/* Property Ownership */}
                    <div className="bg-white border border-slate-200 overflow-hidden shadow-sm">
                        <div className="px-6 py-4 bg-[#f8fafc] border-b border-slate-100">
                            <h3 className="text-sm font-bold text-[#0d2137] flex items-center gap-2"><Home size={16} /> Property Ownership</h3>
                        </div>
                        <div className="p-0">
                            {person.ownerships && person.ownerships.length > 0 ? (
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50/50 text-[11px] uppercase text-slate-400 font-bold border-b border-slate-100">
                                        <tr>
                                            <th className="px-6 py-3">Property Code</th>
                                            <th className="px-6 py-3">Type</th>
                                            <th className="px-6 py-3 text-right">Share</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 text-sm">
                                        {person.ownerships.map((own: any) => (
                                            <tr key={own.id} className="hover:bg-slate-50/30 transition-colors">
                                                <td className="px-6 py-4 font-bold text-[#0d2137]">{own.property?.full_code}</td>
                                                <td className="px-6 py-4 text-slate-600 uppercase text-[12px]">{own.ownership_type}</td>
                                                <td className="px-6 py-4 text-right text-[#1a56db] font-bold">{(own.ownership_share * 100).toFixed(0)}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="text-center py-10 text-slate-400 italic">No property ownership records found.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PersonDetail;

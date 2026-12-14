import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, Search, Users, MapPin, Building2, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useHouseholds } from '../../../../hooks/useResidents';
import { motion } from 'framer-motion';

const HouseholdList = () => {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const { data: response, isLoading } = useHouseholds({ search });

    const households = response?.data || [];

    return (
        <div className="p-6 max-w-[1600px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#0d2137]">Households</h1>
                    <p className="text-slate-500 text-sm">Manage active households and their members across the jurisdiction.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            placeholder="Search by code or property..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10 pr-4 py-2 bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a56db]/20 focus:border-[#1a56db] w-64 transition-all"
                        />
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((n) => (
                        <div key={n} className="bg-white p-6 border border-slate-100 animate-pulse h-64" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {households.map((household: any, index: number) => {
                        const head = household.members?.find((m: any) => m.is_head);
                        const memberCount = household.members?.length || 0;

                        return (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                key={household.id}
                                className="bg-white border border-slate-200 hover:border-[#1a56db] transition-all overflow-hidden flex flex-col group shadow-sm hover:shadow-lg"
                            >
                                <div className="p-5 flex-1">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="text-[10px] font-bold px-2 py-0.5 bg-[#f8fafc] text-slate-500 border border-slate-100 uppercase tracking-widest">
                                            Code: {household.household_code || 'PENDING'}
                                        </div>
                                        {household.verified_at && (
                                            <div className="flex items-center gap-1 text-green-600 text-[10px] font-bold uppercase">
                                                <CheckCircle2 size={12} /> Verified
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-start gap-4 mb-6">
                                        <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-[#1a56db] group-hover:bg-[#1a56db] group-hover:text-white transition-colors border border-slate-100">
                                            <Home size={24} />
                                        </div>
                                        <div>
                                            <p className="text-[11px] text-slate-400 uppercase font-bold tracking-tight">Property</p>
                                            <p className="text-[15px] font-bold text-[#0d2137] group-hover:text-[#1a56db] transition-colors">{household.property?.full_code}</p>
                                            <p className="text-[12px] text-slate-500">{household.unit?.unit_number ? `Unit ${household.unit.unit_number}` : 'Main Structure'}</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3 bg-[#f8fafc] p-4 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-slate-500 text-sm">
                                                <Users size={14} />
                                                <span>Household Head</span>
                                            </div>
                                            <span className="text-sm font-bold text-[#0d2137]">{head?.person?.first_name} {head?.person?.last_name || 'Not assigned'}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-slate-500 text-sm">
                                                <Users size={14} />
                                                <span>Total Members</span>
                                            </div>
                                            <span className="text-sm font-bold text-[#0d2137]">{memberCount} Persons</span>
                                        </div>
                                    </div>
                                </div>
                                
                                <button 
                                    onClick={() => navigate(`/la/dashboard/properties/${household.property_id}`)}
                                    className="w-full py-3 bg-white border-t border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-widest hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db] transition-all flex items-center justify-center gap-2"
                                >
                                    Manage Household <ChevronRight size={14} />
                                </button>
                            </motion.div>
                        );
                    })}
                    
                    {households.length === 0 && (
                        <div className="col-span-full py-20 text-center bg-white border border-dashed border-slate-200">
                            <Home size={48} className="mx-auto text-slate-200 mb-4" />
                            <p className="text-slate-500 font-medium">No households found.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default HouseholdList;

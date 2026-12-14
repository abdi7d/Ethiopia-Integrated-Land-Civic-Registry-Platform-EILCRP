import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, ArrowRight, MapPin, Star, CalendarDays, Share2, 
  Printer, Info, ShieldCheck, Globe, Building2, Landmark,
  Compass, ExternalLink, MessageSquare, Phone, Mail
} from 'lucide-react';
import { 
  attractions, heritageSites, investmentZones 
} from './data';

const TourismDetail = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();

  let item: any = null;
  if (type === 'attraction') {
    item = attractions.find(a => a.id === Number(id));
  } else if (type === 'heritage') {
    item = heritageSites.find(h => h.id === Number(id));
  } else if (type === 'investment') {
    item = investmentZones.find(i => i.id === Number(id));
  }

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-surface">
        <div className="text-center">
          <h2 className="text-[20px] font-bold text-brand-navy">Resource Not Found</h2>
          <button 
            onClick={() => navigate('/tourism')}
            className="mt-4 text-brand-navy font-bold flex items-center gap-2 hover:underline mx-auto"
          >
            <ArrowLeft size={16} /> Back to Tourism Portal
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-surface">
      <div className="bg-brand-card border-b border-brand-border py-4">
        <div className="max-w-[1200px] mx-auto px-5 flex items-center justify-between gap-4">
          <button 
            onClick={() => navigate('/tourism')}
            className="flex items-center gap-2 text-[13px] font-bold text-brand-navy hover:text-brand-gold transition-colors"
          >
            <ArrowLeft size={16} /> Back to Portal
          </button>
          <div className="flex items-center gap-3">
            <button className="p-2 text-brand-muted hover:text-brand-navy transition-colors rounded-full hover:bg-brand-surface">
              <Share2 size={16} />
            </button>
            <button className="p-2 text-brand-muted hover:text-brand-navy transition-colors rounded-full hover:bg-brand-surface">
              <Printer size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-5 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-brand-navy text-white text-[10px] font-bold rounded uppercase tracking-wider">
                  {type}
                </span>
                {item.category && (
                  <span className="text-[11px] font-bold text-brand-gold uppercase tracking-widest">
                    {item.category}
                  </span>
                )}
                {item.period && (
                  <span className="text-[11px] font-bold text-brand-gold uppercase tracking-widest">
                    {item.period} Era
                  </span>
                )}
              </div>
              <h1 className="text-[26px] md:text-[32px] font-bold text-brand-navy leading-tight">{item.name}</h1>
              <div className="flex flex-wrap items-center gap-5 text-[13px] text-brand-muted">
                <div className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-brand-gold" />
                  Galan Subcity Central District
                </div>
                {item.rating && (
                  <div className="flex items-center gap-1.5">
                    <Star size={14} className="text-amber-500 fill-amber-500" />
                    {item.rating} Visitor Rating
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <CalendarDays size={14} className="text-brand-muted/50" />
                  Last Updated: May 2025
                </div>
              </div>
            </div>

            <div className="aspect-video relative rounded-[8px] overflow-hidden border border-brand-border shadow-sm">
              <img 
                src={item.image || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1200'} 
                alt={item.name} 
                className="w-full h-full object-cover" 
              />
            </div>

            <div className="space-y-6">
              <div className="bg-brand-card border-l-4 border-brand-gold p-6 rounded-r-[6px] shadow-sm">
                <h3 className="text-[14px] font-bold text-brand-navy uppercase mb-3 flex items-center gap-2">
                  <Info size={16} className="text-brand-gold" /> Overview
                </h3>
                <p className="text-[15px] text-brand-text leading-relaxed font-medium">
                  {item.desc}
                </p>
              </div>

              <div className="prose prose-slate max-w-none">
                <h3 className="text-[18px] font-bold text-brand-navy mb-4">Detailed Information</h3>
                <p className="text-[14.5px] text-brand-muted leading-relaxed whitespace-pre-line">
                  {item.longDesc || 'Full detailed description is being updated by the Galan Tourism Board. Please check back soon for expanded historical records, architectural notes, and visitor guidelines.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                <button className="flex items-center justify-center gap-2 py-3 bg-brand-navy text-white text-[13px] font-bold rounded-[6px] hover:bg-brand-navy/90 transition-all shadow-md group">
                  <Compass size={16} /> Plan a Visit <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <button className="flex items-center justify-center gap-2 py-3 bg-white border border-brand-border text-brand-navy text-[13px] font-bold rounded-[6px] hover:bg-brand-surface transition-all">
                  <Globe size={16} /> Official Website <ExternalLink size={14} />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-brand-card border border-brand-border rounded-[8px] overflow-hidden shadow-sm">
              <div className="bg-brand-navy px-5 py-4">
                <h3 className="text-[14px] font-bold text-white flex items-center gap-2">
                  <ShieldCheck size={16} className="text-brand-gold" /> Official Records
                </h3>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-brand-surface gap-1 sm:gap-4">
                  <span className="text-[12px] text-brand-muted">Registry ID</span>
                  <span className="text-[12px] font-bold text-brand-navy truncate">GLN-TR-{type === 'attraction' ? 'AT' : type === 'heritage' ? 'HS' : 'IZ'}-00{id}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-brand-surface gap-1 sm:gap-4">
                  <span className="text-[12px] text-brand-muted">Authority</span>
                  <span className="text-[12px] font-bold text-brand-navy">Subcity Administration</span>
                </div>
                {item.stats && (
                  <div className="flex items-center justify-between py-2 border-b border-brand-surface">
                    <span className="text-[12px] text-brand-muted">Scale</span>
                    <span className="text-[12px] font-bold text-brand-navy">{item.stats}</span>
                  </div>
                )}
                <div className="flex items-center justify-between py-2">
                  <span className="text-[12px] text-brand-muted">Public Access</span>
                  <span className="text-[12px] font-bold text-success flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-success rounded-full" /> Open
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-brand-surface border border-brand-navy/10 p-5 rounded-[8px] space-y-4">
              <h4 className="text-[13px] font-bold text-brand-navy">Need Assistance?</h4>
              <p className="text-[12px] text-brand-muted leading-relaxed">
                Contact the Galan Tourism Board for group bookings or special inquiries.
              </p>
              <div className="space-y-2">
                <a href="#" className="flex items-center gap-3 text-[12px] text-brand-navy hover:underline">
                  <Phone size={14} className="text-brand-gold" /> +251 11 555 0123
                </a>
                <a href="#" className="flex items-center gap-3 text-[12px] text-brand-navy hover:underline">
                  <Mail size={14} className="text-brand-gold" /> tourism@gelan.gov.et
                </a>
              </div>
              <button className="w-full mt-2 py-2.5 bg-white border border-brand-border text-brand-navy text-[12px] font-bold rounded-[6px] hover:bg-brand-surface transition-colors flex items-center justify-center gap-2">
                <MessageSquare size={14} /> Send Message
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="text-[13px] font-bold text-brand-navy uppercase tracking-wider">Nearby Sites</h4>
              <div className="space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="flex gap-3 p-2 bg-brand-card border border-brand-border rounded-[6px] hover:border-brand-gold transition-colors cursor-pointer group">
                    <div className="w-16 h-12 bg-brand-surface rounded overflow-hidden shrink-0">
                      <img src={`https://images.unsplash.com/photo-${1518391846015 + i}-55a9cc003b25?auto=format&fit=crop&q=80&w=200`} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-brand-navy truncate">Galan Landmark {i}</p>
                      <p className="text-[10px] text-brand-muted mt-0.5">0.5 km away</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourismDetail;

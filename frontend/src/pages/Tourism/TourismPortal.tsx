import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, Camera, Star, Landmark, Compass, History, 
  Target, Play, Eye, Maximize2, Video, ArrowRight,
  Globe, Image as ImageIcon,
  Building2, CalendarDays, Zap, Clock, ExternalLink, Phone
} from 'lucide-react';
import { 
  attractions, heritageSites, culturalCategories, 
  investmentZones, virtualTours, galleryMedia 
} from './data';

const SectionTitle = ({ title, subtitle }: { title: string; subtitle: string }) => (
  <div className="mb-6">
    <h2 className="text-[14px] font-bold text-brand-navy uppercase tracking-wider">{title}</h2>
    <p className="text-[13px] text-brand-muted mt-0.5">{subtitle}</p>
  </div>
);

const TourismPortal = () => {
  const [activeTab, setActiveTab] = useState('attractions');
  const navigate = useNavigate();

  const tabs = [
    { id: 'attractions', label: 'Attractions', icon: MapPin },
    { id: 'heritage', label: 'Heritage', icon: Landmark },
    { id: 'investment', label: 'Investment', icon: Target },
    { id: 'virtual', label: 'Virtual Tours', icon: Globe },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  ];

  const handleDetail = (type: string, id: number | string) => {
    navigate(`/tourism/detail/${type}/${id}`);
  };

  return (
    <div className="min-h-screen bg-brand-surface">
      <div className="bg-brand-card border-b border-brand-border py-6">
        <div className="max-w-[1400px] mx-auto px-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h1 className="text-[22px] font-bold text-brand-navy">Tourism & Culture Portal</h1>
              <p className="text-[13px] text-brand-muted mt-0.5">
                Official guide to Galan Subcity's landmarks, heritage, and investment opportunities.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-card border border-brand-border text-[12px] text-brand-muted font-medium rounded-[6px]">
                <CalendarDays size={13} className="text-brand-muted/40" />
                Updated: May 2025
              </div>
              <button className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-navy text-white text-[12px] font-semibold rounded-[6px] hover:bg-brand-navy/90 transition-colors shadow-sm">
                <Compass size={13} />
                Plan Visit
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 mt-6 border-b border-brand-border/50 overflow-x-auto scrollbar-hide -mx-5 px-5 sm:mx-0 sm:px-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-[12.5px] font-medium transition-all relative ${
                  activeTab === tab.id 
                  ? 'text-brand-navy font-bold' 
                  : 'text-brand-muted hover:text-brand-navy'
                } whitespace-nowrap`}
              >
                <tab.icon size={14} className={activeTab === tab.id ? 'text-brand-gold' : 'text-brand-muted/40'} />
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-navy" 
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-5 py-6">
        <AnimatePresence mode="wait">
          {activeTab === 'attractions' && (
            <motion.div
              key="attractions"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <SectionTitle 
                title="Featured Attractions" 
                subtitle="Discover iconic landmarks and green spaces within the subcity."
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {attractions.map((item) => (
                  <div key={item.id} className="bg-brand-card border border-brand-border overflow-hidden group rounded-[6px]">
                    <div className="h-40 relative">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 shadow-sm">
                        <Star size={10} className="text-amber-500 fill-amber-500" />
                        {item.rating}
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-[10px] font-bold text-brand-gold uppercase tracking-widest">{item.category}</span>
                      </div>
                      <h3 className="text-[14px] font-bold text-brand-text">{item.name}</h3>
                      <p className="text-[12px] text-brand-muted mt-1.5 line-clamp-2 leading-relaxed">{item.desc}</p>
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-brand-surface">
                        <button 
                          onClick={() => handleDetail('attraction', item.id)}
                          className="text-[11px] font-bold text-brand-navy hover:underline flex items-center gap-1"
                        >
                          View Details <ArrowRight size={12} />
                        </button>
                        <MapPin size={12} className="text-brand-muted/30" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'heritage' && (
            <motion.div
              key="heritage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <SectionTitle 
                title="Preservation & Culture" 
                subtitle="Historical landmarks and cultural initiatives of Galan."
              />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 space-y-3">
                  {heritageSites.map((site) => (
                    <div key={site.id} className="bg-brand-card border border-brand-border p-4 flex flex-col sm:flex-row gap-4 items-start rounded-[6px]">
                      <div className="w-10 h-10 bg-brand-surface flex items-center justify-center shrink-0 border border-brand-border">
                        <History size={18} className="text-brand-gold" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="text-[14px] font-bold text-brand-text">{site.name}</h3>
                          <span className="text-[10px] font-bold text-brand-muted">{site.period} Era</span>
                        </div>
                        <p className="text-[12.5px] text-brand-muted leading-relaxed">{site.desc}</p>
                        <div className="flex gap-3 mt-3">
                          <button 
                            onClick={() => handleDetail('heritage', site.id)}
                            className="text-[11px] font-semibold text-brand-gold hover:underline"
                          >
                            Full History
                          </button>
                          <button 
                            onClick={() => setActiveTab('gallery')}
                            className="text-[11px] font-semibold text-brand-gold hover:underline"
                          >
                            Photo Archive
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="bg-brand-card border border-brand-border rounded-[6px] overflow-hidden">
                    <div className="px-4 py-3 border-b border-brand-border bg-brand-surface">
                      <h3 className="text-[12px] font-bold text-brand-navy">Cultural Initiatives</h3>
                    </div>
                    <div className="p-2 space-y-1">
                      {culturalCategories.map((item) => (
                        <button key={item.label} className="w-full flex items-center gap-3 px-3 py-2 rounded hover:bg-brand-surface transition-colors text-left group">
                          <div className="w-8 h-8 rounded flex items-center justify-center shrink-0" style={{ background: item.color }}>
                            <item.icon size={14} style={{ color: item.iconColor }} />
                          </div>
                          <span className="text-[12.5px] font-medium text-brand-text group-hover:text-brand-navy">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-brand-navy p-5 rounded-[6px] text-white">
                    <p className="text-[12px] italic leading-relaxed text-slate-300">
                      "A subcity without a past has no future. We are committed to preserving our digital and physical legacy."
                    </p>
                    <p className="text-[10px] font-bold mt-3 uppercase tracking-widest text-brand-gold">Galan Heritage Board</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'investment' && (
            <motion.div
              key="investment"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <SectionTitle 
                title="Investment Zones" 
                subtitle="Designated areas for high-impact commercial development."
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {investmentZones.map((zone) => (
                  <div key={zone.name} className="bg-brand-card border border-brand-border p-5 rounded-[6px]">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-10 h-10 bg-brand-navy/5 flex items-center justify-center border border-brand-navy/10 rounded">
                        <Building2 size={18} className="text-brand-navy" />
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-brand-muted uppercase">Total Area</p>
                        <p className="text-[14px] font-bold text-brand-navy">{zone.stats}</p>
                      </div>
                    </div>
                    <h3 className="text-[15px] font-bold text-brand-text">{zone.name}</h3>
                    <p className="text-[12.5px] text-brand-muted mt-2 mb-5 leading-relaxed">{zone.desc}</p>
                    <div className="flex items-center justify-between pt-4 border-t border-brand-surface">
                      <span className="px-2 py-0.5 bg-brand-surface text-brand-muted text-[10px] font-bold rounded">{zone.type}</span>
                      <button 
                        onClick={() => handleDetail('investment', zone.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-card border border-brand-border text-[11px] font-bold text-brand-navy hover:bg-brand-surface transition-colors rounded"
                      >
                        Details <ExternalLink size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'virtual' && (
            <motion.div
              key="virtual"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <SectionTitle 
                title="Virtual Expeditions" 
                subtitle="Interactive media and virtual tours of subcity landmarks."
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {virtualTours.map((tour) => (
                  <div key={tour.id} className="bg-brand-card border border-brand-border rounded-[6px] overflow-hidden group">
                    <div className="h-44 relative overflow-hidden">
                      <img src={tour.image} alt={tour.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-brand-navy/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-10 h-10 rounded-full bg-brand-gold text-white flex items-center justify-center shadow-lg">
                          <Play size={16} className="fill-white" />
                        </div>
                      </div>
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="px-1.5 py-0.5 bg-black/60 backdrop-blur text-white text-[9px] font-bold rounded uppercase">{tour.category}</span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="text-[14px] font-bold text-brand-text">{tour.name}</h3>
                      <div className="flex items-center justify-between mt-3 text-[11px] text-brand-muted">
                        <span className="flex items-center gap-1.5"><Clock size={12} /> {tour.length}</span>
                        <span className="flex items-center gap-1.5"><Eye size={12} /> {tour.viewers} views</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-brand-card border border-brand-border p-4 rounded-[6px] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-brand-surface flex items-center justify-center rounded">
                    <Phone size={14} className="text-brand-gold" />
                  </div>
                  <div>
                    <h4 className="text-[12.5px] font-bold text-brand-navy">Visitor Support Hotline</h4>
                    <p className="text-[11px] text-brand-muted">Call us at +251 11 555 0123 for travel assistance.</p>
                  </div>
                </div>
                <button className="text-[11px] font-bold text-brand-navy hover:underline">
                  Contact Support
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === 'gallery' && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <SectionTitle 
                title="Media Gallery" 
                subtitle="Curated visual assets showcasing the essence of Galan."
              />
              <div className="columns-1 md:columns-2 lg:columns-3 gap-4 space-y-4">
                {galleryMedia.map((item) => (
                  <div key={item.id} className="relative bg-brand-card border border-brand-border rounded-[6px] overflow-hidden group cursor-pointer break-inside-avoid">
                    <img src={item.url} alt={item.category} className="w-full h-auto" />
                    <div className="absolute inset-0 bg-brand-navy/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                      <div className="w-9 h-9 rounded bg-white flex items-center justify-center text-brand-navy mb-2">
                        {item.type === 'video' ? <Video size={16} /> : <Maximize2 size={16} />}
                      </div>
                      <span className="text-white text-[10px] font-bold uppercase tracking-widest">{item.category}</span>
                    </div>
                    {item.type === 'video' && (
                      <div className="absolute top-3 left-3 p-1.5 bg-brand-navy rounded-sm text-white">
                        <Video size={12} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TourismPortal;

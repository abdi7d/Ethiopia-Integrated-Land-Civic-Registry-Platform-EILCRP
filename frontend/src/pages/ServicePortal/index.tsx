import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, LayoutGrid, ArrowRight, Clock, X,
  Briefcase, FileText, Hammer, Zap, Car, Users, MapPin, Building2,
  Phone, ImageOff,
  Gauge, Lock, Headphones, CreditCard, UserCheck, CarFront,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { usePublicCategories } from '../../hooks/public/usePublicCategories';
import { usePublicServices } from '../../hooks/public/usePublicServices';
import { usePublicServiceStore } from '../../store/usePublicServiceStore';
import { Pagination } from '../../components/ui/Pagination';
import { ViewToggle } from '../../components/ui/ViewToggle';
import { NAVY, GOLD } from '@/styles/theme';

// ─── Constants ────────────────────────────────────────────────────────────────
const PER_PAGE = 12;

// ─── Category icon resolver ───────────────────────────────────────────────────
const getCategoryIcon = (catName: string): React.ReactNode => {
  const n = catName.toLowerCase();
  if (n.includes('business') || n.includes('economy')) return <Briefcase size={18} />;
  if (n.includes('civil') || n.includes('registry')) return <FileText size={18} />;
  if (n.includes('land') || n.includes('property') || n.includes('construction')) return <MapPin size={18} />;
  if (n.includes('utilities') || n.includes('billing')) return <Zap size={18} />;
  if (n.includes('transport')) return <Car size={18} />;
  if (n.includes('employment')) return <Users size={18} />;
  if (n.includes('environment')) return <Hammer size={18} />;
  return <Building2 size={18} />;
};

// ─── Animation variants ───────────────────────────────────────────────────────
const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ─── Category icon component ──────────────────────────────────────────────────
interface CategoryIconProps {
  iconUrl: string | null;
  name: string;
  active?: boolean;
}

const CategoryIcon = ({ iconUrl, name, active = false }: CategoryIconProps) => {
  const [imgError, setImgError] = useState(false);
  const icon = getCategoryIcon(name);

  if (iconUrl && !imgError) {
    return (
      <div className="w-7 h-7 rounded overflow-hidden shrink-0">
        <img src={iconUrl} alt={name} className="w-full h-full object-cover" onError={() => setImgError(true)} />
      </div>
    );
  }

  return (
    <div
      className="w-7 h-7 rounded flex items-center justify-center shrink-0 transition-colors"
      style={{ backgroundColor: active ? NAVY : '#EFF6FF', color: active ? '#fff' : NAVY }}
    >
      {icon}
    </div>
  );
};

// ─── Service card icon ────────────────────────────────────────────────────────
const ServiceCatIcon = ({ iconUrl, name }: { iconUrl: string | null; name: string }) => {
  const [imgError, setImgError] = useState(false);
  const icon = getCategoryIcon(name);

  if (iconUrl && !imgError) {
    return (
      <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
        <img src={iconUrl} alt={name} className="w-full h-full object-cover" onError={() => setImgError(true)} />
      </div>
    );
  }

  return (
    <div className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 bg-blue-50" style={{ color: NAVY }}>
      {icon}
    </div>
  );
};

// ─── Skeleton ─────────────────────────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-4 animate-pulse">
    <div className="flex items-center gap-3">
      <div className="w-12 h-12 rounded-lg bg-slate-100" />
      <div className="flex-1">
        <div className="h-3 w-24 bg-slate-100 rounded mb-2" />
        <div className="h-4 w-32 bg-slate-100 rounded" />
      </div>
    </div>
    <div className="h-3 w-full bg-slate-100 rounded" />
    <div className="h-3 w-5/6 bg-slate-100 rounded" />
    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
      <div className="h-3 w-20 bg-slate-100 rounded" />
      <div className="h-3 w-16 bg-slate-100 rounded" />
    </div>
    <div className="h-9 w-full bg-slate-100 rounded-lg" />
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────
const ServicePortal = () => {
  const navigate = useNavigate();
  const [localSearch, setLocalSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const selectedCategoryId = usePublicServiceStore((s) => s.selectedCategoryId);
  const setSelectedCategory = usePublicServiceStore((s) => s.setSelectedCategory);
  const searchTerm          = usePublicServiceStore((s) => s.searchTerm);
  const setSearchTerm       = usePublicServiceStore((s) => s.setSearchTerm);
  const viewMode            = usePublicServiceStore((s) => s.viewMode);
  const setViewMode         = usePublicServiceStore((s) => s.setViewMode);

  const { data: categories, isLoading: isLoadingCats } = usePublicCategories();
  const { data: servicesData, isLoading: isLoadingSvcs, isFetching } = usePublicServices({
    categoryId: selectedCategoryId ?? undefined,
    search: searchTerm || undefined,
    page: currentPage,
    per_page: PER_PAGE,
  });

  const services = servicesData?.data ?? [];
  const meta = servicesData?.meta;

  const handleSearch = () => {
    setCurrentPage(1);
    setSearchTerm(localSearch);
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };
  const handleCategorySelect = (id: number | null) => {
    setSelectedCategory(id);
    setSearchTerm('');
    setLocalSearch('');
    setCurrentPage(1);
  };
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeCategory = selectedCategoryId ? categories?.find((c) => c.id === selectedCategoryId) : null;
  const sectionTitle = searchTerm ? `Results for "${searchTerm}"` : activeCategory ? activeCategory.name : 'Popular Services';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── HERO SECTION ─────────────────────────────────────────────────── */}
      <section className="bg-[#0d1f3c] relative overflow-hidden border-b border-slate-800">
        {/* Building illustration — animated */}
        <div className="absolute right-0 top-0 bottom-0 w-[46%] pointer-events-none hidden lg:block">
          {/* Left fade so text stays readable */}
          <div
            className="absolute inset-0 z-10"
            style={{
              background: 'linear-gradient(to right, #0d1f3c 0%, #0d1f3ce0 20%, #0d1f3c80 50%, transparent 80%)',
            }}
          />
          {/* Bottom vignette */}
          <div
            className="absolute bottom-0 left-0 right-0 h-16 z-10"
            style={{ background: 'linear-gradient(to top, #0d1f3c 0%, transparent 100%)' }}
          />
          {/* Entrance + continuous float */}
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.img
              src="/building.png"
              alt=""
              className="absolute right-0 top-0 bottom-0 w-full h-full object-contain object-right-bottom"
              style={{
                opacity: 0.38,
                filter: 'brightness(2.0) contrast(0.88) grayscale(10%)',
              }}
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 8, ease: 'easeInOut', repeat: Infinity, repeatType: 'loop' }}
            />
          </motion.div>
        </div>

        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5 relative z-10">
          <div className="max-w-2xl">
            <motion.p
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="text-[11px] font-semibold uppercase tracking-[0.15em] mb-2 text-white/60"
            >
              Galan City E-Services Portal
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="text-[28px] md:text-[34px] font-bold text-white mb-2 leading-[1.2] tracking-tight"
            >
              Government Services<br />Online Portal
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.16 }}
              className="text-[14px] text-white/70 mb-5 leading-relaxed max-w-xl"
            >
              Access government services and permits securely online. Available 24/7 for your convenience.
            </motion.p>

            {/* Search bar */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.22 }}
              className="flex items-stretch bg-white rounded overflow-hidden max-w-2xl border border-slate-200"
            >
              <div className="flex items-center pl-4 pr-3">
                <Search size={17} className="text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Search for services, permits, or requirements..."
                className="flex-grow py-3 px-1 bg-transparent outline-none text-[#003049] text-[14px] placeholder:text-slate-400"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button
                onClick={handleSearch}
                className="px-7 py-3 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: GOLD }}
              >
                Search
              </button>
            </motion.div>

            {/* Quick Access */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.3 }}
              className="mt-4"
            >
              <p className="text-[11px] font-medium uppercase tracking-wider text-white/50 mb-2">Quick Access</p>
              <div className="flex items-center gap-2 flex-wrap">
                {[
                  { icon: <Briefcase size={14} />, label: 'Business Permits', tag: 'Business Permit' },
                  { icon: <CreditCard size={14} />, label: 'Pay Bills', tag: 'Pay Bills' },
                  { icon: <UserCheck size={14} />, label: 'Civil Registry', tag: 'Birth Certificate' },
                  { icon: <CarFront size={14} />, label: 'Vehicle Registration', tag: 'Vehicle Registration' },
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setLocalSearch(item.tag);
                      setSearchTerm(item.tag);
                      setCurrentPage(1);
                    }}
                    className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded text-[13px] font-medium text-white/90 transition-colors"
                  >
                    <span className="text-white/70">{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* ── SIDEBAR ──────────────────────────────────────────────────── */}
          <aside className="w-full lg:w-64 shrink-0">
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden sticky top-28">
              {/* Simplified header */}
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-[#0d1f3c] flex items-center justify-center">
                    <LayoutGrid size={14} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-[#003049]">Service Categories</p>
                    <p className="text-[11px] text-slate-500">Browse by category</p>
                  </div>
                </div>
              </div>

              <nav className="py-1">
                <button
                  onClick={() => handleCategorySelect(null)}
                  className={cn(
                    'w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors text-[13px] border-l-2',
                    selectedCategoryId === null && !searchTerm
                      ? 'bg-slate-50 font-semibold text-[#0d1f3c] border-[#0d1f3c]'
                      : 'text-slate-600 hover:bg-slate-50 border-transparent',
                  )}
                >
                  <LayoutGrid size={14} className="shrink-0" />
                  <span className="flex-1">All Services</span>
                </button>

                {isLoadingCats
                  ? Array.from({ length: 7 }).map((_, i) => (
                      <div key={i} className="px-5 py-2.5 flex items-center gap-3 animate-pulse">
                        <div className="w-6 h-6 bg-slate-100 rounded" />
                        <div className="h-3 bg-slate-100 rounded flex-1" />
                        <div className="h-3 w-5 bg-slate-100 rounded" />
                      </div>
                    ))
                  : categories?.map((cat) => {
                      const isActive = selectedCategoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => handleCategorySelect(cat.id)}
                          className={cn(
                            'w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors text-[13px] border-l-2',
                            isActive
                              ? 'bg-slate-50 font-semibold text-[#0d1f3c] border-[#0d1f3c]'
                              : 'text-slate-600 hover:bg-slate-50 border-transparent',
                          )}
                        >
                          <CategoryIcon iconUrl={cat.icon_url} name={cat.name} active={isActive} />
                          <span className="flex-1 truncate">{cat.name}</span>
                          {cat.services_count !== undefined && (
                            <span className={cn(
                              'text-[10px] font-semibold min-w-[18px] text-center px-1 py-0.5 rounded shrink-0',
                              isActive
                                ? 'bg-[#0d1f3c] text-white'
                                : 'bg-slate-100 text-slate-400'
                            )}>
                              {cat.services_count}
                            </span>
                          )}
                        </button>
                      );
                    })}
              </nav>

              <div className="px-5 py-4 bg-slate-50 border-t border-slate-200">
                <p className="text-[13px] font-bold text-[#003049] mb-1">Need Assistance?</p>
                <p className="text-[12px] text-slate-500 mb-3 leading-relaxed">
                  Support available Mon–Fri, 8 AM–5 PM
                </p>
                <a
                  href="tel:+251"
                  className="flex items-center gap-2 text-[13px] font-semibold text-[#0d1f3c] hover:text-[#1a3a5c] transition-colors"
                >
                  <Phone size={13} />
                  Contact Support
                </a>
              </div>
            </div>
          </aside>

          {/* ── SERVICE GRID ─────────────────────────────────────────────── */}
          <div className="flex-grow min-w-0">
            <div className="flex items-center justify-between mb-7">
              <div>
                <h2 className="text-[22px] font-bold text-[#003049] tracking-tight">{sectionTitle}</h2>
                {!isLoadingSvcs && !isFetching && meta && (
                  <p className="text-[14px] text-slate-500 mt-1.5">
                    {meta.total} service{meta.total !== 1 ? 's' : ''} available
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                {/* Active filter badge + clear button */}
                {(searchTerm || selectedCategoryId) && (
                  <div className="flex items-center gap-1.5 border border-slate-200 rounded px-2.5 py-1.5">
                    <span className="text-[12px] text-slate-500 font-medium">
                      {searchTerm
                        ? <><span className="text-slate-400">Search:</span> <span className="font-semibold text-slate-700">"{searchTerm}"</span></>
                        : <><span className="text-slate-400">Category:</span> <span className="font-semibold text-slate-700">{activeCategory?.name}</span></>
                      }
                    </span>
                    <button
                      onClick={() => handleCategorySelect(null)}
                      aria-label="Clear filter"
                      className="flex items-center gap-1 text-red-500 hover:text-red-600 transition-colors ml-1 font-semibold text-[11px]"
                    >
                      <X size={12} strokeWidth={2.5} />
                      Clear
                    </button>
                  </div>
                )}
                <ViewToggle value={viewMode} onChange={setViewMode} />
              </div>
            </div>

            {isLoadingSvcs || isFetching ? (
              <div className={cn('grid gap-5', viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1')}>
                {Array.from({ length: PER_PAGE }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : services.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 rounded bg-slate-100 flex items-center justify-center mb-4">
                  <ImageOff size={26} className="text-slate-300" />
                </div>
                <p className="text-[16px] font-bold text-slate-700">No services found</p>
                <p className="text-[14px] text-slate-500 mt-2 max-w-sm">Try adjusting your search or browse all available services.</p>
                <button onClick={() => handleCategorySelect(null)} className="mt-6 text-[14px] font-semibold text-[#0d1f3c] hover:text-[#1a3a5c] transition-colors">
                  View all services
                </button>
              </div>
            ) : (
              <>
                <motion.div
                  key={`${selectedCategoryId}-${searchTerm}-${currentPage}`}
                  variants={staggerContainer}
                  initial="hidden"
                  animate="show"
                  className={cn(
                    'grid gap-5',
                    viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'
                  )}
                >
                  {services.map((service) => {
                    const catIconUrl = service.category?.icon_url ?? null;

                    if (viewMode === 'list') {
                      // LIST VIEW
                      return (
                        <motion.article
                          variants={cardVariants}
                          key={service.id}
                          onClick={() => navigate(`/e-services/${service.slug}`)}
                          className="bg-white border border-slate-200 rounded-lg p-6 cursor-pointer hover:border-slate-300 transition-colors group flex flex-row gap-6 items-center relative overflow-hidden"
                        >
                          {/* Building watermark - more visible */}
                          <div className="absolute right-0 top-0 bottom-0 w-48 pointer-events-none overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-l from-slate-100/60 to-transparent" />
                            <img 
                              src="/building.png" 
                              alt="" 
                              className="absolute right-0 top-1/2 -translate-y-1/2 w-40 h-40 object-contain opacity-[0.18]"
                              style={{ filter: 'grayscale(100%) brightness(0.4)' }}
                            />
                          </div>

                          {/* Icon */}
                          <div className="shrink-0 relative z-10">
                            <ServiceCatIcon iconUrl={catIconUrl} name={service.category?.name ?? ''} />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0 relative z-10">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                              {service.category?.name ?? 'General'}
                            </p>
                            <h3 className="text-[17px] font-bold text-[#003049] leading-snug mb-1.5 line-clamp-1">
                              {service.name}
                            </h3>
                            <p className="text-[14px] text-slate-600 leading-relaxed line-clamp-1">
                              {service.summary || service.description || 'Apply for this government service online.'}
                            </p>
                          </div>

                          {/* Meta & CTA */}
                          <div className="flex items-center gap-6 shrink-0 relative z-10">
                            <div className="flex flex-col items-center gap-1 px-4 border-l border-slate-200">
                              <Clock size={15} className="text-slate-400" />
                              <span className="text-[13px] font-semibold text-slate-600">
                                {service.days_min != null && service.days_max != null ? `${service.days_min}–${service.days_max}d` : 'Instant'}
                              </span>
                            </div>
                            <div className="flex flex-col items-center gap-1 px-4 border-l border-slate-200">
                              <span className="text-[11px] text-slate-400 uppercase tracking-wider">Fee</span>
                              <span className="text-[14px] font-bold text-slate-700">{service.fee ? `${service.fee} ETB` : 'Free'}</span>
                            </div>
                            <button
                              className="px-6 py-3 rounded text-[14px] font-semibold transition-opacity flex items-center gap-2 text-white hover:opacity-90 bg-[#0d1f3c]"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/e-services/${service.slug}`);
                              }}
                            >
                              Apply <ArrowRight size={15} />
                            </button>
                          </div>
                        </motion.article>
                      );
                    }

                      // GRID VIEW
                    return (
                      <motion.article
                        variants={cardVariants}
                        key={service.id}
                        onClick={() => navigate(`/e-services/${service.slug}`)}
                        className="bg-white border border-slate-200 rounded-lg p-6 cursor-pointer hover:border-slate-300 transition-colors group flex flex-col h-full relative overflow-hidden"
                      >
                        {/* Building watermark - more visible */}
                        <div className="absolute right-0 top-0 bottom-0 w-48 pointer-events-none overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-l from-slate-100/60 to-transparent" />
                          <img 
                            src="/building.png" 
                            alt="" 
                            className="absolute right-0 top-1/2 -translate-y-1/2 w-40 h-40 object-contain opacity-[0.18]"
                            style={{ filter: 'grayscale(100%) brightness(0.4)' }}
                          />
                        </div>

                        {/* Header */}
                        <div className="flex items-start gap-4 mb-4 relative z-10">
                          <ServiceCatIcon iconUrl={catIconUrl} name={service.category?.name ?? ''} />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                              {service.category?.name ?? 'General'}
                            </p>
                            <h3 className="text-[16px] font-bold text-[#003049] leading-snug line-clamp-2">
                              {service.name}
                            </h3>
                          </div>
                        </div>

                        {/* Description */}
                        <p className="text-[14px] text-slate-600 leading-relaxed line-clamp-2 mb-6 relative z-10">
                          {service.summary || service.description || 'Apply for this government service online.'}
                        </p>

                        {/* Meta info */}
                        <div className="mt-auto relative z-10">
                          <div className="flex items-center justify-between text-[13px] text-slate-500 pb-4 mb-4 border-t border-slate-200 pt-4">
                            <span className="flex items-center gap-1.5">
                              <Clock size={14} className="text-slate-400" />
                              {service.days_min != null && service.days_max != null ? `${service.days_min}–${service.days_max} days` : 'Instant'}
                            </span>
                            <span className="font-bold text-slate-700">{service.fee ? `${service.fee} ETB` : 'Free'}</span>
                          </div>

                          {/* CTA button */}
                          <button
                            className="w-full py-3 rounded text-[14px] font-semibold transition-opacity flex items-center justify-center gap-2 text-white hover:opacity-90 bg-[#0d1f3c]"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/e-services/${service.slug}`);
                            }}
                          >
                            Apply Now
                            <ArrowRight size={15} />
                          </button>
                        </div>
                      </motion.article>
                    );
                  })}
                </motion.div>

                {meta && (
                  <Pagination
                    currentPage={meta.current_page}
                    lastPage={meta.last_page}
                    total={meta.total}
                    from={meta.from}
                    to={meta.to}
                    itemLabel="services"
                    onPageChange={handlePageChange}
                    className="mt-12"
                  />
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── STATS SECTION ────────────────────────────────────────────────── */}
      <section className="bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {[
              { icon: <LayoutGrid size={20} />, value: `${meta?.total || 9}+`, label: 'Services Available' },
              { icon: <Gauge size={20} />, value: 'Fast', label: 'Quick Processing' },
              { icon: <Lock size={20} />, value: 'Secure', label: 'Data Protection' },
              { icon: <Headphones size={20} />, value: '24/7', label: 'Online Access' },
            ].map((stat, i) => (
              <motion.div 
                key={i} 
                variants={fadeIn} 
                className="flex items-center gap-3 bg-white border border-slate-200 rounded-lg p-5"
              >
                <div className="w-11 h-11 rounded-lg bg-blue-50 text-[#0d1f3c] flex items-center justify-center shrink-0">
                  {stat.icon}
                </div>
                <div>
                  <p className="text-[18px] font-bold text-[#003049] leading-none mb-1">{stat.value}</p>
                  <p className="text-[12px] text-slate-500 leading-tight">{stat.label}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default ServicePortal;

import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { news } from '../../../services/mockData';

const TourismPreview = () => {
  // Helper to parse date strings like "2026-04-20"
  const parseDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      day: date.getDate().toString(),
      month: months[date.getMonth()]
    };
  };

  return (
    <section className="py-8 md:py-10 bg-white overflow-hidden w-full">
      <div className="w-full px-6 md:px-16 lg:px-24 relative">
        <div className="flex flex-col md:flex-row justify-between items-end mb-6 gap-4">
          <div className="max-w-2xl">
            <h2 className="text-2xl md:text-3xl font-display font-black text-[#003049] mb-2 tracking-tight">
              Explore <span className="text-brand-gold">Galan</span>
            </h2>
            <p className="text-slate-500 text-sm md:text-base leading-relaxed">
              Stay updated with the latest events, announcements, and cultural highlights from across our vibrant subcity.
            </p>
          </div>
          <Link
            to="/news"
            className="px-6 py-3 bg-[#0d1f3c] text-white rounded-xl font-display font-black text-xs hover:bg-brand-gold transition-all shadow-lg shadow-slate-200 shrink-0 flex items-center gap-2"
          >
            Portal News <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {news.map((item, i) => {
            const { day, month } = parseDate(item.date);
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                className="group relative h-[280px] rounded-[1.5rem] overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 bg-slate-100"
              >
                {/* Image */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"></div>

                {/* Date Badge */}
                {/* <div className="absolute top-4 left-4 w-12 h-12 bg-red-600 flex flex-col items-center justify-center text-white rounded-lg shadow-lg group-hover:scale-110 transition-transform duration-300 z-20">
                      <span className="text-lg font-black leading-none">{day}</span>
                      <span className="text-[8px] font-bold uppercase tracking-widest mt-1">{month}</span>
                   </div> */}

                {/* Content */}
                <div className="absolute bottom-4 left-4 right-4 text-white z-20">
                  <h3 className="text-lg font-display font-black mb-1 leading-tight tracking-tight group-hover:text-brand-gold transition-colors line-clamp-2">
                    {item.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-brand-gold group-hover:translate-x-2 transition-transform">
                    Read More <ArrowUpRight size={12} />
                  </div>
                </div>

                {/* Hover Overlay Link */}
                <Link
                  to={`/news/${item.id}`}
                  className="absolute inset-0 z-30"
                  aria-label={`Read ${item.title}`}
                />
              </motion.div>
            );
          })}
        </div>

        {/* Navigation Arrows (Decorative/Functional for Carousel) */}
        <div className="flex justify-center gap-4 mt-8 lg:hidden">
          <button className="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-900 hover:text-white transition-all shadow-sm">
            <ChevronLeft size={18} />
          </button>
          <button className="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-900 hover:text-white transition-all shadow-sm">
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Desktop Absolute Arrows */}
        <div className="hidden lg:block">
          <button className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-brand-navy hover:bg-brand-navy hover:text-white transition-all shadow-xl z-20">
            <ChevronLeft size={20} />
          </button>
          <button className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-brand-navy hover:bg-brand-navy hover:text-white transition-all shadow-xl z-20">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </section>
  );
};

export default TourismPreview;

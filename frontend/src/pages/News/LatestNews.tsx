import { motion } from 'framer-motion';
import { Calendar, ArrowRight, Search } from 'lucide-react';
import { news } from '../../services/mockData';

const LatestNews = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="flex flex-col lg:flex-row justify-between items-end mb-16 gap-8">
           <div className="max-w-2xl">
              <h1 className="text-5xl font-display font-black text-[#003049] mb-4">Latest News</h1>
              <p className="text-slate-500 text-lg">Stay updated with the most recent developments, projects, and events in Galan Subcity.</p>
           </div>
           <div className="flex bg-white rounded-2xl p-2 border border-slate-100 shadow-sm w-full lg:w-auto">
             <div className="relative flex-grow">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search news..."
                  className="pl-10 pr-4 py-2 bg-transparent border-none focus:outline-none text-sm w-full lg:w-64"
                />
             </div>
             <button className="px-6 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">Filter</button>
          </div>
        </div>

        {/* Featured News */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative rounded-[3.5rem] overflow-hidden shadow-2xl mb-16 h-[500px] group cursor-pointer"
        >
           <img src={news[0].image} alt={news[0].title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000" />
           <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/20 to-transparent"></div>
           <div className="absolute bottom-12 left-12 right-12">
              <div className="flex items-center gap-4 mb-4">
                 <span className="px-4 py-1.5 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full">{news[0].category}</span>
                 <span className="text-red-100/80 text-xs font-bold flex items-center gap-2">
                    <Calendar size={14} /> {news[0].date}
                 </span>
              </div>
              <h2 className="text-4xl md:text-5xl font-display font-black text-white mb-6 max-w-4xl">{news[0].title}</h2>
              <div className="flex items-center gap-2 text-white font-bold group-hover:gap-4 transition-all">
                 Read Full Article
                 <ArrowRight size={20} />
              </div>
           </div>
        </motion.div>

        {/* News Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {news.slice(1).map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              viewport={{ once: true }}
              className="group bg-white rounded-[2.5rem] overflow-hidden border border-slate-100 shadow-sm hover:shadow-2xl transition-all"
            >
              <div className="h-56 relative overflow-hidden">
                 <img src={item.image} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                 <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 bg-white/90 backdrop-blur-md rounded-lg text-[10px] font-black uppercase tracking-widest text-[#003049]">{item.category}</span>
                 </div>
              </div>
              <div className="p-8">
                 <div className="flex items-center gap-2 text-slate-400 text-[10px] font-black uppercase tracking-widest mb-4">
                    <Calendar size={14} /> {item.date}
                 </div>
                 <h3 className="text-xl font-bold text-[#003049] mb-4 group-hover:text-red-600 transition-colors line-clamp-2">{item.title}</h3>
                 <p className="text-slate-500 text-sm leading-relaxed mb-6 line-clamp-3">{item.excerpt}</p>
                 <hr className="border-slate-50 mb-6" />
                 <button className="flex items-center gap-2 text-red-600 font-bold text-sm group-hover:gap-3 transition-all">
                    Read More
                    <ArrowRight size={16} />
                 </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LatestNews;

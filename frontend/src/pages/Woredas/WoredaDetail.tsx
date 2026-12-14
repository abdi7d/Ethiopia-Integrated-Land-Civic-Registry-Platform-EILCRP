import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, User, Share2, Facebook, Twitter, Linkedin, MessageCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

const WoredaDetail = () => {
  const { id } = useParams();

  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <Link to="/woredas" className="inline-flex items-center gap-2 text-slate-500 hover:text-primary-600 transition-colors font-bold mb-8 group">
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          Back to Woredas
        </Link>

        <article className="max-w-4xl mx-auto overflow-hidden">
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
           >
              <span className="inline-block px-4 py-1.5 bg-primary-100 text-primary-700 text-xs font-black uppercase tracking-widest rounded-full mb-6">
                Woreda Administration
              </span>
              <h1 className="text-4xl md:text-6xl font-black text-[#003049] mb-8 leading-tight tracking-tight">Woreda {id}: Hub of Community Excellence</h1>
              
              <div className="flex flex-wrap items-center justify-between gap-6 py-8 border-y border-slate-100 mb-12">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-slate-200 overflow-hidden">
                       <img src={`https://i.pravatar.cc/100?u=woreda${id}`} alt="mayor" />
                    </div>
                    <div>
                       <p className="text-sm font-black text-[#003049] leading-none mb-1">Hon. Mayor of Woreda {id}</p>
                       <p className="text-xs text-slate-400 font-medium">Chief Administrator • Oct 2026</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest mr-2">Share:</span>
                    {[Facebook, Twitter, Linkedin].map((Icon, i) => (
                      <button key={i} className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-primary-600 hover:border-primary-600 transition-all">
                        <Icon size={16} />
                      </button>
                    ))}
                 </div>
              </div>

              <div className="rounded-[4rem] overflow-hidden mb-16 h-[500px] shadow-2xl">
                 <img src={`https://images.unsplash.com/photo-1519337265831-281ec6cc8514?auto=format&fit=crop&q=80&w=1200&u=${id}`} alt="Hero" className="w-full h-full object-cover" />
              </div>

              <div className="prose prose-slate lg:prose-xl mx-auto space-y-8 text-slate-600 leading-bold">
                 <p className="text-xl italic font-medium text-[#003049] border-l-4 border-primary-500 pl-8">
                    "Woreda {id} is dedicated to providing efficient services and fostering a vibrant community for all residents."
                 </p>
                 <p>
                    As part of the Galan Subcity development plan, Woreda {id} has undergone significant transformation. From digital service integration to improved infrastructure, we are committed to making our woreda a model of excellence.
                 </p>
                 <h3 className="text-3xl font-black text-[#003049] mt-12">Key Services & Highlights</h3>
                 <p>
                    Residents can now access all administrative services through our localized portals. We have streamlined processes for business registration, residential permits, and community feedback.
                 </p>
                 <div className="grid grid-cols-2 gap-8 py-8">
                    <img src={`https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=600&u=${id}a`} className="rounded-3xl shadow-lg" alt="detail" />
                    <img src={`https://images.unsplash.com/photo-1503387762-592dea58ef21?auto=format&fit=crop&q=80&w=600&u=${id}b`} className="rounded-3xl shadow-lg" alt="detail" />
                 </div>
                 <p>
                    Join us in our upcoming community forums to discuss the future of Woreda {id}. Your voice is essential in shaping our development priorities.
                 </p>
              </div>

              <div className="mt-20 pt-12 border-t border-slate-100 flex justify-between items-center bg-white p-8 rounded-[3rem] shadow-sm">
                 <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                       <MessageCircle size={28} />
                    </div>
                    <div>
                       <h4 className="font-bold text-[#003049]">Have a Question?</h4>
                       <p className="text-sm text-slate-500">Contact the Woreda {id} administrative office.</p>
                    </div>
                 </div>
                 <button className="btn btn-primary px-8">Contact Office</button>
              </div>
           </motion.div>
        </article>
      </div>
    </div>
  );
};

export default WoredaDetail;

import React from 'react';
import { motion } from 'framer-motion';
import { Hammer, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BlankPage = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-12 shadow-premium border-t-4 border-brand-gold max-w-lg mx-auto"
        >
          <div className="w-16 h-16 bg-brand-navy/5 flex items-center justify-center rounded-full mx-auto mb-6">
            <Hammer size={32} className="text-brand-gold" />
          </div>
          <h1 className="text-3xl font-black text-brand-navy uppercase tracking-tight mb-4">
            Under Construction
          </h1>
          <p className="text-slate-500 font-medium leading-relaxed mb-8">
            This page is currently being developed for future implementation. Please check back later.
          </p>
          <button 
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-3 bg-brand-navy text-white text-[11px] font-black px-8 py-4 uppercase tracking-[0.2em] hover:bg-brand-gold hover:text-brand-navy transition-colors"
          >
            <ArrowLeft size={14} /> Go Back
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default BlankPage;

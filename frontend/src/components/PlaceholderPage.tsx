import { motion } from 'framer-motion';

const PlaceholderPage = ({ title }: { title: string }) => {
  return (
    <div className="pt-32 pb-20 bg-slate-50 min-h-screen flex items-center justify-center">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        <h1 className="text-4xl font-black text-app-dark mb-4">{title}</h1>
        <p className="text-slate-500">Implementation in progress. Stay tuned for the smart subcity experience.</p>
      </motion.div>
    </div>
  );
};

export default PlaceholderPage;

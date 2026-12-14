import { motion } from 'framer-motion';
import Hero from './components/Hero';
import QuickServices from './components/QuickServices';
import Announcements from './components/Announcements';
import SectorHighlights from './components/SectorHighlights';
import TourismPreview from './components/TourismPreview';
import CTABanner from './components/CTABanner';

const Home = () => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="overflow-hidden"
    >
      <Hero />
      <QuickServices />
      {/* <Announcements /> */}
      <SectorHighlights />
      <TourismPreview />
      <CTABanner />
    </motion.div>
  );
};

export default Home;

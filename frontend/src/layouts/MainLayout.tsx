import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AIChatWidget from '../components/AIChatWidget';
import Breadcrumbs from '../components/Breadcrumbs';

const MainLayout = () => {
  const location = useLocation();
  const hideFooter = false; // Show footer on all pages

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      {/* Mobile: 56px (main bar only). Desktop: 88px (32px utility + 56px main) */}
      <div className="pt-14 lg:pt-[88px] flex flex-col flex-1">
        <Breadcrumbs />
        <main className="flex-grow">
          <Outlet />
        </main>
      </div>
      {!hideFooter && <Footer />}
      <AIChatWidget />
    </div>
  );
};

export default MainLayout;

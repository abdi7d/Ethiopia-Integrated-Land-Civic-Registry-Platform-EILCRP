import { Routes, Route, Navigate } from 'react-router-dom';
// import MainLayout from '../layouts/MainLayout';
// import DashboardLayout from '../layouts/DashboardLayout';
// import PublicProtectedRoute from '../components/auth/PublicProtectedRoute';
import { RouteErrorBoundary } from '../components/RouteErrorBoundary';

// Public auth pages
// import LoginPage from '../pages/Auth/LoginPage';
// import RegisterPage from '../pages/Auth/RegisterPage';

// Pages
// import Home from '../pages/Home';
// import SectorHub from '../pages/SectorHub';
// import SectorDetailComponent from '../pages/SectorHub/SectorView';
// import ServicePortal from '../pages/ServicePortal';
// import ServiceDetail from '../pages/ServicePortal/ServiceDetail';
// import UserDashboard from '../pages/UserDashboard';
// import Applications from '../pages/UserDashboard/Applications';
// import Messages from '../pages/UserDashboard/Messages';
// import Notifications from '../pages/UserDashboard/Notifications';

// Application pages
// import Apply from '../pages/Applications/Apply';
// import ApplicationList from '../pages/Applications/ApplicationList';
// import ApplicationDetail from '../pages/Applications/ApplicationDetail';

// About
// import About from '../pages/About';

// Administration
// import Leadership from '../pages/Administration/Leadership';

// import BlankPage from '../pages/BlankPage';

// News
// import LatestNews from '../pages/News/LatestNews';
// import Announcements from '../pages/News/Announcements';
// import PressReleases from '../pages/News/PressReleases';
// import EmergencyNotices from '../pages/News/EmergencyNotices';


// import TourismPortal from '../pages/Tourism/TourismPortal';
// import TourismDetail from '../pages/Tourism/TourismDetail';

// Investor
// import Opportunities from '../pages/Investor/Opportunities';
// import Registration from '../pages/Investor/Registration';
// import LandDevelopment from '../pages/Investor/LandDevelopment';
// import Partnerships from '../pages/Investor/Partnerships';

// Others
// import ContactPage from '../pages/Contact/ContactPage';
// import WoredaListing from '../pages/Woredas/WoredaListing';
// import WoredaDetail from '../pages/Woredas/WoredaDetail';
import Laroute from './e-service/Laroute';
import FaydaCallbackPage from '../pages/FaydaCallbackPage';

const AppRoutes = () => {
  return (
    <Routes>
      {/* ── Fayda National ID eKYC OIDC Callback ───────────────────────────── */}
      <Route path="/fayda/callback" element={<FaydaCallbackPage />} />

      {/* ── Admin e-service — unchanged ──────────────────────────────────── */}
      <Route path="/la/*" element={<Laroute />} />

      {/* ── Public auth pages — own layout, outside MainLayout ───────────── */}
      {/* 
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      */}

      {/* ── Public site ──────────────────────────────────────────────────── */}
      {/* 
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Home />} />

        About
        <Route path="about" element={<About />} />

        Administration
        <Route path="administration">
          <Route index element={<Navigate to="leadership" replace />} />
          <Route path="leadership" element={<Leadership />} />
        </Route>

        Sectors
        <Route path="sectors">
          <Route index element={<SectorHub />} />
          <Route path=":id" element={<SectorDetailComponent />} />
        </Route>

        E-Services
        <Route path="e-services">
          <Route index element={<ServicePortal />} />
          <Route path=":slug" element={<ServiceDetail />} />
          <Route path=":slug/apply" element={<Apply />} />
        </Route>

        News
        <Route path="news">
          <Route index element={<Navigate to="latest" replace />} />
          <Route path="latest" element={<LatestNews />} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="press" element={<PressReleases />} />
          <Route path="emergency" element={<EmergencyNotices />} />
        </Route>

        Woredas
        <Route path="woredas" element={<WoredaListing />} />
        <Route path="woredas/:id" element={<WoredaDetail />} />

        <Route path="tourism" element={<TourismPortal />} />
        <Route path="tourism/detail/:type/:id" element={<TourismDetail />} />

        Investor
        <Route path="investor">
          <Route index element={<Navigate to="opportunities" replace />} />
          <Route path="opportunities" element={<Opportunities />} />
          <Route path="registration" element={<Registration />} />
          <Route path="land" element={<LandDevelopment />} />
          <Route path="partnerships" element={<Partnerships />} />
        </Route>

        Contact
        <Route path="contact" element={<ContactPage />} />

        District
        <Route path="district/:id" element={<District />} />

        Blank Page
        <Route path="blank" element={<BlankPage />} />
      </Route>
      */}

      {/* Redirect root to admin dashboard */}
      <Route path="/" element={<Navigate to="/la" replace />} />

      {/* ── Citizen dashboard — protected by PublicProtectedRoute ─────────── */}
      {/* 
      <Route element={<PublicProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<RouteErrorBoundary><UserDashboard /></RouteErrorBoundary>} />
          <Route path="applications" element={<RouteErrorBoundary><ApplicationList /></RouteErrorBoundary>} />
          <Route path="applications/:id" element={<RouteErrorBoundary><ApplicationDetail /></RouteErrorBoundary>} />
          <Route path="messages" element={<RouteErrorBoundary><Messages /></RouteErrorBoundary>} />
          <Route path="notifications" element={<RouteErrorBoundary><Notifications /></RouteErrorBoundary>} />
          <Route path="profile" element={<RouteErrorBoundary><UserDashboard /></RouteErrorBoundary>} />
          <Route path="settings" element={<RouteErrorBoundary><UserDashboard /></RouteErrorBoundary>} />
        </Route>
      </Route>
      */}
    </Routes>
  );
};

export default AppRoutes;

import { useParams, Link } from 'react-router-dom';
import { sectors } from '../../../services/mockData';
import { AlertCircle } from 'lucide-react';

// --- UNIQUE SECTOR PAGE IMPORTS ---

// Social Services
import HealthPage from '../sectors/SocialServices/Health';
import EducationPage from '../sectors/SocialServices/Education';
import CHUOPage from '../sectors/SocialServices/CHUO';
import WomenYouthPage from '../sectors/SocialServices/WomenYouth';
import CultureCommunicationPage from '../sectors/SocialServices/CultureCommunication';

// Justice & Safety
import PolicePage from '../sectors/JusticeSafety/Police';
import CourtPage from '../sectors/JusticeSafety/Court';
import AttorneyGeneralPage from '../sectors/JusticeSafety/AttorneyGeneral';
import SecurityMilitiaPage from '../sectors/JusticeSafety/SecurityMilitia';
import MilitiaPage from '../sectors/JusticeSafety/Militia';

// Governance
import AdministrationPage from '../sectors/Governance/Administration';
import FinancePlanningPage from '../sectors/Governance/FinancePlanning';
import PublicServiceHRPage from '../sectors/Governance/PublicServiceHR';
import SelfSufficiencyPage from '../sectors/Governance/SelfSufficiency';

// Economic & Infrastructure
import RevenuePage from '../sectors/EconomicDevelopment/Revenue';
import ScienceTechPage from '../sectors/EconomicDevelopment/ScienceTech';
import LandConstructionPage from '../sectors/EconomicDevelopment/LandConstruction';
import TradePage from '../sectors/EconomicDevelopment/Trade';
import ProcurementHousingPage from '../sectors/EconomicDevelopment/ProcurementHousing';
import WaterMineralsPage from '../sectors/EconomicDevelopment/WaterMinerals';
import RoadTransportPage from '../sectors/EconomicDevelopment/RoadTransport';
import AgricultureEnvironmentPage from '../sectors/EconomicDevelopment/AgricultureEnvironment';

// Fallback
import GenericSectorPage from './GenericSectorPage';

const SectorDetail = () => {
  const { id } = useParams();
  const sector = sectors.find(s => s.id === id);

  if (!sector) {
    return (
      <div className="pt-48 pb-32 text-center min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <div className="w-24 h-24 rounded-3xl bg-rose-50 text-rose-500 flex items-center justify-center mb-8">
          <AlertCircle size={48} />
        </div>
        <h1 className="text-4xl font-black text-[#003049] mb-4">Sector Not Found</h1>
        <p className="text-slate-500 mb-8 max-w-md mx-auto">
          The department or subsector you are looking for does not exist or has been moved.
        </p>
        <Link to="/sectors" className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all">
          Back to Directory
        </Link>
      </div>
    );
  }

  // Routing Switch for All 22 Unique Pages
  switch (id) {
    // Social
    case 'health': return <HealthPage />;
    case 'education': return <EducationPage />;
    case 'chuo': return <CHUOPage />;
    case 'women-youth': return <WomenYouthPage />;
    case 'culture-communication': return <CultureCommunicationPage />;

    // Justice
    case 'police': return <PolicePage />;
    case 'court': return <CourtPage />;
    case 'attorney-general': return <AttorneyGeneralPage />;
    case 'security-militia': return <SecurityMilitiaPage />;
    case 'militia': return <MilitiaPage />;

    // Governance
    case 'administration': return <AdministrationPage />;
    case 'finance-planning': return <FinancePlanningPage />;
    case 'public-service-hr': return <PublicServiceHRPage />;
    case 'self-sufficiency': return <SelfSufficiencyPage />;

    // Economic
    case 'revenue': return <RevenuePage />;
    case 'science-tech': return <ScienceTechPage />;
    case 'land-construction': return <LandConstructionPage />;
    case 'trade': return <TradePage />;
    case 'procurement-housing': return <ProcurementHousingPage />;
    case 'water-minerals': return <WaterMineralsPage />;
    case 'road-transport': return <RoadTransportPage />;
    case 'agriculture-environment': return <AgricultureEnvironmentPage />;

    default:
      return <GenericSectorPage sector={sector} />;
  }
};

export default SectorDetail;

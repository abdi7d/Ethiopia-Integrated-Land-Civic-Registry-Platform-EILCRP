import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const Breadcrumbs = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  // Pages that manage their own breadcrumbs / headers — suppress the global one
  const suppressedPrefixes = ['/e-services'];
  if (suppressedPrefixes.some((p) => location.pathname.startsWith(p))) return null;

  if (pathnames.length === 0) return null;

  return (
    <nav className="bg-white border-b border-slate-100 py-2.5">
      <div className="container-custom">
        <ul className="flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
          <li>
            <Link to="/" className="hover:text-primary-600 transition-colors flex items-center gap-1 font-medium">
              <Home size={13} />
              Home
            </Link>
          </li>

          {pathnames.map((name, index) => {
            const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
            const isLast = index === pathnames.length - 1;
            const displayName = name.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());

            return (
              <li key={name} className="flex items-center gap-1.5">
                <ChevronRight size={11} className="text-slate-300" />
                {isLast ? (
                  <span className="text-app-dark font-semibold">{displayName}</span>
                ) : (
                  <Link to={routeTo} className="hover:text-primary-600 transition-colors font-medium">
                    {displayName}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
};

export default Breadcrumbs;

import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import {
  Facebook, Twitter, Instagram, Linkedin,
  Mail, Phone, MapPin, Globe,
} from 'lucide-react';

// ─── Design tokens ────────────────────────────────────────────────────────────
const NAVY = '#0d1f3c';
const GOLD = '#c39849';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const footerRef   = useRef<HTMLElement>(null);
  const isInView    = useInView(footerRef, { once: true, margin: '-80px' });

  const columns = [
    {
      heading: 'About Subcity',
      links: [
        { name: 'Overview',                 path: '/about/overview' },
        { name: "Mayor's Message",          path: '/about/mayor' },
        { name: 'Vision & Mission',         path: '/about/vision' },
        { name: 'Organizational Structure', path: '/about/structure' },
        { name: 'History & Background',     path: '/about/history' },
      ],
    },
    {
      heading: 'Digital Services',
      links: [
        { name: 'Business Licenses',   path: '/e-services' },
        { name: 'Building Permits',    path: '/e-services' },
        { name: 'Civil Registry',      path: '/e-services' },
        { name: 'Investor Portal',     path: '/investor' },
        { name: 'Tourism & Culture', path: '/tourism' },
      ],
    },
    {
      heading: 'News & Updates',
      links: [
        { name: 'Latest News',       path: '/news/latest' },
        { name: 'Announcements',     path: '/news/announcements' },
        { name: 'Press Releases',    path: '/news/press' },
        { name: 'Emergency Notices', path: '/news/emergency' },
      ],
    },
  ];

  return (
    <footer ref={footerRef} style={{ backgroundColor: NAVY }} className="text-white relative overflow-hidden">

      {/* ── Building watermark — animated ──────────────────────────────────── */}
      <div className="absolute right-0 bottom-0 top-0 w-[44%] pointer-events-none select-none hidden lg:block">
        {/* Left-to-right navy fade so text stays readable */}
        <div
          className="absolute inset-0 z-10"
          style={{
            background: `linear-gradient(to right, ${NAVY} 0%, ${NAVY}e0 18%, ${NAVY}80 45%, transparent 75%)`,
          }}
        />

        {/* Entrance slide-up + fade-in */}
        <motion.div
          className="absolute inset-0 flex items-end justify-end"
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Continuous slow float */}
          <motion.img
            src="/building.png"
            alt=""
            className="w-full h-full object-contain object-right-bottom"
            style={{
              opacity: 0.32,
              filter: 'brightness(2.2) contrast(0.85) grayscale(15%)',
            }}
            animate={{ y: [0, -10, 0] }}
            transition={{
              duration: 7,
              ease: 'easeInOut',
              repeat: Infinity,
              repeatType: 'loop',
            }}
          />
        </motion.div>

        {/* Subtle bottom vignette to ground the building */}
        <div
          className="absolute bottom-0 left-0 right-0 h-24 z-10"
          style={{
            background: `linear-gradient(to top, ${NAVY} 0%, transparent 100%)`,
          }}
        />
      </div>

      {/* ── Main content ───────────────────────────────────────────────────── */}
      <div className="relative z-20 max-w-7xl mx-auto px-6 lg:px-8 pt-14 pb-8">

        {/* Top section: brand + columns + contact */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-10 border-b border-white/10">

          {/* Brand column */}
          <div className="lg:col-span-2 space-y-6 pr-0 lg:pr-8">
            {/* Logo — white version */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-14 h-14 rounded-lg overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src="/gelan_logo.png"
                  alt="Galan Subcity"
                  className="w-12 h-12 object-contain brightness-0 invert"
                />
              </div>
              <div className="leading-none">
                <div className="font-extrabold text-[15px] text-white tracking-tight">
                  GALAN SUBCITY
                </div>
                <div className="text-[9px] uppercase tracking-[0.2em] text-white/50 font-semibold mt-0.5">
                  City Administration
                </div>
              </div>
            </Link>

            <p className="text-[13px] text-white/55 leading-relaxed max-w-xs">
              The official digital portal of Galan Subcity Government — providing accessible, transparent, and efficient public services to all citizens.
            </p>

            {/* Contact info */}
            <div className="space-y-2.5">
              {[
                { icon: <MapPin size={13} />, text: 'Main Subcity Hall, Galan, Ethiopia' },
                { icon: <Phone size={13} />,  text: '+251 112 345 678', href: 'tel:+251112345678' },
                { icon: <Mail size={13} />,   text: 'info@galancity.gov.et', href: 'mailto:info@galancity.gov.et' },
              ].map((item, i) => (
                item.href ? (
                  <a
                    key={i}
                    href={item.href}
                    className="flex items-center gap-2.5 text-[12px] text-white/55 hover:text-white transition-colors"
                  >
                    <span style={{ color: GOLD }}>{item.icon}</span>
                    {item.text}
                  </a>
                ) : (
                  <div key={i} className="flex items-center gap-2.5 text-[12px] text-white/55">
                    <span style={{ color: GOLD }}>{item.icon}</span>
                    {item.text}
                  </div>
                )
              ))}
            </div>

            {/* Social links */}
            <div className="flex items-center gap-2.5 pt-1">
              {[Facebook, Twitter, Instagram, Linkedin].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-8 h-8 rounded border border-white/15 flex items-center justify-center text-white/40 hover:text-white hover:border-white/40 transition-all"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Nav columns */}
          {columns.map((col) => (
            <div key={col.heading}>
              <h4
                className="text-[11px] font-bold uppercase tracking-widest mb-5 pb-2 border-b"
                style={{ color: GOLD, borderColor: `${GOLD}33` }}
              >
                {col.heading}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.path}
                      className="text-[13px] text-white/55 hover:text-white transition-colors leading-snug"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <p className="text-[11px] text-white/40 font-medium">
              © {currentYear} Galan Subcity Government. All rights reserved.
            </p>
          </div>

          <div className="flex items-center gap-6">
            {[
              { name: 'Privacy Policy', path: '/privacy' },
              { name: 'Terms of Service', path: '/terms' },
              { name: 'Contact Us', path: '/contact' },
            ].map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className="text-[11px] text-white/40 hover:text-white/70 transition-colors font-medium"
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-[10px] text-white/30 font-medium">
            <Globe size={11} className="text-white/30" />
            Official Government Portal
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

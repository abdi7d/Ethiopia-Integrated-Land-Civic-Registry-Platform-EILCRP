import { useParams, Link } from 'react-router-dom';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect } from 'react';

const Counter = ({ value }: { value: string }) => {
  const count = useMotionValue(0);
  // Clean the value to get the number and the suffix (like '+' or ' km²')
  const numericPart = parseInt(value.replace(/[^0-9]/g, '')) || 0;
  const suffix = value.replace(/[0-9,]/g, '');

  const rounded = useTransform(count, (latest) => {
    const formatted = Math.round(latest).toLocaleString();
    return formatted + suffix;
  });

  useEffect(() => {
    const controls = animate(count, numericPart, {
      duration: 2,
      ease: [0.16, 1, 0.3, 1], // Custom ease for premium feel
      delay: 0.5
    });
    return controls.stop;
  }, [numericPart, count]);

  return <motion.span>{rounded}</motion.span>;
};
import { useTranslation } from 'react-i18next';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: false },
  transition: { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
});

interface DistrictData {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  population: string;
  area: string;
  woredas: number;
  kebeles: number;
  heroImage: string;
  highlights: { title: string; value: string; icon: string }[];
  services: string[];
  offices: { name: string; phone: string }[];
  projects: { title: string; status: string; progress: number }[];
}

const DISTRICTS: Record<string, DistrictData> = {
  'aanaa-galaan': {
    name: 'Aanaa Galaan',
    slug: 'aanaa-galaan',
    tagline: 'The Heart of Commerce & Community',
    description: 'Aanaa Galaan is one of the most vibrant and economically active districts in Sheger City. Known for its thriving marketplaces, diverse communities, and rapidly modernizing infrastructure, it serves as a key commercial hub connecting the eastern and central zones of the city.',
    population: '18,000+',
    area: '38 km²',
    woredas: 2,
    kebeles: 8,
    heroImage: '/city-2.jpg',
    highlights: [
      { title: 'Schools', value: '45+', icon: 'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z' },
      { title: 'Health Centers', value: '12', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' },
      // { title: 'Green Spaces', value: '18', icon: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z' },
      // { title: 'Markets', value: '6', icon: 'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z' },
    ],
    services: ['Resident ID & Registration', 'Property Tax & Land Services', 'Business Licensing', 'Birth & Marriage Certificates', 'Local Court Services', 'Community Policing', 'Waste Management', 'Road Maintenance Requests'],
    offices: [
      { name: 'Aanaa Galaan Main Office', phone: '+251 11 234 5678' },
      { name: 'Land Administration', phone: '+251 11 234 5679' },
      { name: 'Revenue Collection', phone: '+251 11 234 5680' },
    ],
    projects: [
      { title: 'Market Modernization Phase II', status: 'In Progress', progress: 65 },
      { title: 'Road Expansion — Galaan Avenue', status: 'In Progress', progress: 40 },
      { title: 'Community Health Center', status: 'Completed', progress: 100 },
      { title: 'Digital Service Kiosk Rollout', status: 'Planning', progress: 15 },
    ],
  },
  'aanaa-andoodee': {
    name: 'Aanaa Andoodee',
    slug: 'aanaa-andoodee',
    tagline: 'Gateway to Green Living',
    description: 'Aanaa Andoodee is celebrated for its lush green landscapes, eco-parks, and sustainable urban planning initiatives. This district is at the forefront of Sheger City\'s environmental preservation efforts, blending modern residential development with nature conservation.',
    population: '25,000+',
    area: '45 km²',
    woredas: 4,
    kebeles: 20,
    heroImage: '/city-4.jpg',
    highlights: [
      { title: 'Schools', value: '22+', icon: 'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z' },
      { title: 'Health Centers', value: '8', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' },
      { title: 'Eco-Parks', value: '24', icon: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z' },
      { title: 'Libraries', value: '5', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
    ],
    services: ['Resident ID & Registration', 'Environmental Permits', 'Property Tax & Land Services', 'Birth & Marriage Certificates', 'Parks & Recreation Booking', 'Community Events', 'Agricultural Support', 'Water & Sanitation'],
    offices: [
      { name: 'Aanaa Andoodee Main Office', phone: '+251 11 345 6789' },
      { name: 'Environmental Affairs', phone: '+251 11 345 6790' },
      { name: 'Community Development', phone: '+251 11 345 6791' },
    ],
    projects: [
      { title: 'Andoodee Eco-Park Expansion', status: 'In Progress', progress: 72 },
      { title: 'Solar Street Lighting Project', status: 'In Progress', progress: 55 },
      { title: 'Community Library & Youth Center', status: 'Planning', progress: 20 },
      { title: 'Organic Farm Initiative', status: 'Completed', progress: 100 },
    ],
  },
  'aanaa-siidaa-awaash': {
    name: 'Aanaa Siidaa Awaash',
    slug: 'aanaa-siidaa-awaash',
    tagline: 'Where Innovation Meets Heritage',
    description: 'Aanaa Siidaa Awaash is a dynamic district known for its unique blend of historical landmarks and cutting-edge development. Positioned along the Awaash corridor, it benefits from strategic transportation links and is rapidly emerging as a tech and innovation hub within Sheger City.',
    population: '28,000+',
    area: '50 km²',
    woredas: 4,
    kebeles: 12,
    heroImage: '/city-3.jpg',
    highlights: [
      { title: 'Schools', value: '28+', icon: 'M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z' },
      { title: 'Health Centers', value: '6', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' },
      { title: 'Tech Hubs', value: '3', icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
      { title: 'Heritage Sites', value: '7', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
    ],
    services: ['Resident ID & Registration', 'Tech Startup Licensing', 'Property Tax & Land Services', 'Birth & Marriage Certificates', 'Tourism & Heritage Permits', 'Transportation Services', 'Innovation Grants', 'Cultural Event Coordination'],
    offices: [
      { name: 'Aanaa Siidaa Awaash Main Office', phone: '+251 11 456 7890' },
      { name: 'Innovation & Technology', phone: '+251 11 456 7891' },
      { name: 'Heritage & Tourism', phone: '+251 11 456 7892' },
    ],
    projects: [
      { title: 'Awaash Tech Innovation Campus', status: 'In Progress', progress: 35 },
      { title: 'Heritage Walkway Restoration', status: 'In Progress', progress: 80 },
      { title: 'Smart Transit Hub', status: 'Planning', progress: 10 },
      { title: 'Community Sports Complex', status: 'Completed', progress: 100 },
    ],
  },
};

const District = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const district = id ? DISTRICTS[id] : null;

  if (!district) {
    return (
      <div className="bg-brand-surface min-h-screen">
        <section className="relative bg-brand-navy text-white overflow-hidden min-h-[40vh] flex items-center">
          <div className="absolute inset-0 bg-[url('/city-1.jpg')] bg-cover bg-center opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-navy/95 via-brand-navy/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-transparent to-brand-navy/40" />
          <div className="relative z-10 container-custom py-24 w-full text-center">
            <motion.h1 {...fadeUp(0.2)} className="text-[26px] sm:text-[34px] font-display font-black mb-4">District Not Found</motion.h1>
            <motion.p {...fadeUp(0.3)} className="text-white/70 text-[14px] mb-8">The district you're looking for doesn't exist.</motion.p>
            <Link to="/" className="inline-flex items-center gap-2 px-6 py-3 bg-brand-navy text-white font-black rounded-full hover:bg-brand-navy-light transition-all">&larr; Back to Home</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-brand-surface min-h-screen">
      {/* Hero */}
      <section className="relative bg-brand-navy text-white overflow-hidden min-h-[55vh] flex items-center">
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: `url('${district.heroImage}')` }} />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-navy/95 via-brand-navy/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-transparent to-brand-navy/30" />
        <div className="relative z-10 container-custom py-10 w-full">
          <motion.h1 {...fadeUp(0.2)} className="text-[26px] sm:text-[34px] font-display font-bold leading-[40.8px] tracking-tight mb-3">{district.name}</motion.h1>
          <motion.p {...fadeUp(0.3)} className="text-brand-gold text-[16px] sm:text-[16px] font-medium mb-4">{district.tagline}</motion.p>
          <motion.p {...fadeUp(0.4)} className="text-white/70 text-[14px] sm:text-[14px] max-w-2xl leading-relaxed mb-12">{district.description}</motion.p>

          {/* Unified District Metrics */}
          <div className="flex flex-wrap justify-start gap-10 md:gap-x-16 md:gap-y-10">
            {[
              { title: 'Population', value: district.population, icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
              { title: 'Area', value: district.area, icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 4L9 7' },
              // { title: 'Woredas', value: String(district.woredas), icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
              { title: 'Kebeles', value: String(district.kebeles), icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
              ...district.highlights
            ].map((h, i) => (
              <motion.div
                key={h.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="flex items-center gap-5 group cursor-default"
              >
                <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-brand-gold group-hover:bg-brand-gold group-hover:text-brand-navy transition-all duration-500 shadow-sm border border-white/5">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={h.icon} /></svg>
                </div>
                <div className="flex flex-col">
                  <span className="text-[28px] font-display font-bold text-white leading-none">
                    <Counter value={h.value} />
                  </span>
                  <span className="text-[11px] font-bold text-white/60 uppercase tracking-[0.2em] mt-1">{h.title}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Services & Projects */}
      <section className="bg-brand-card border-y border-brand-border">
        <div className="container-custom py-16 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            {/* Services */}
            <motion.div {...fadeUp(0)}>
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-brand-navy mb-3">What We Offer</p>
              <h2 className="text-[22px] sm:text-[26px] font-display font-bold text-brand-text mb-8">Available Services</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {district.services.map((s, i) => (
                  <motion.div key={s} {...fadeUp(i * 0.05)} className="flex items-center gap-3 bg-brand-surface rounded-xl px-5 py-4 border border-brand-border hover:border-brand-navy/20 hover:bg-brand-navy/5 transition-all group">
                    <div className="w-8 h-8 bg-brand-navy/10 text-brand-navy rounded-lg flex items-center justify-center shrink-0 group-hover:bg-brand-navy group-hover:text-white transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <span className="text-[13px] font-bold text-brand-text">{s}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Projects */}
            <motion.div {...fadeUp(0.1)}>
              <p className="text-[11px] font-black uppercase tracking-[0.3em] text-brand-navy mb-3">Development</p>
              <h2 className="text-[22px] sm:text-[26px] font-display font-black text-brand-text mb-8">Active Projects</h2>
              <div className="space-y-5">
                {district.projects.map((p, i) => (
                  <motion.div key={p.title} {...fadeUp(i * 0.08)} className="bg-brand-surface rounded-2xl border border-brand-border p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-[14px] text-brand-text">{p.title}</h4>
                      <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-wider rounded-full ${p.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : p.status === 'In Progress' ? 'bg-brand-navy/10 text-brand-navy' : 'bg-brand-gold/10 text-brand-gold'}`}>{p.status}</span>
                    </div>
                    <div className="w-full bg-brand-border rounded-full h-2.5">
                      <motion.div initial={{ width: 0 }} whileInView={{ width: `${p.progress}%` }} viewport={{ once: false }} transition={{ duration: 1.2, delay: i * 0.1 }} className={`h-2.5 rounded-full ${p.status === 'Completed' ? 'bg-emerald-500' : p.status === 'In Progress' ? 'bg-brand-navy' : 'bg-brand-gold'}`} />
                    </div>
                    <p className="text-[11px] text-brand-muted mt-2 font-bold">{p.progress}% complete</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="bg-brand-surface border-t border-brand-border">
        <div className="container-custom py-16 md:py-24">
          <motion.div {...fadeUp(0)}>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-brand-navy mb-3">Get in Touch</p>
            <h2 className="text-[22px] sm:text-[26px] font-display font-bold text-brand-text mb-12">District Contact Registry</h2>

            <div className="max-w-3xl mx-auto border-t border-brand-border text-left">
              {district.offices.map((office, i) => (
                <motion.div
                  key={office.name}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-6 border-b border-brand-border group transition-all hover:bg-brand-navy/[0.02] px-4 -mx-4 rounded-lg"
                >
                  <span className="text-[13px] font-display font-bold text-brand-muted uppercase tracking-[0.2em] mb-3 sm:mb-0 group-hover:text-brand-navy transition-colors">
                    {office.name}
                  </span>

                  <div className="flex items-center gap-8">
                    <a
                      href={`tel:${office.phone}`}
                      className="text-[16px] sm:text-[18px] font-display font-bold text-brand-text group-hover:text-brand-gold transition-all duration-300 flex items-center gap-3"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-gold scale-0 group-hover:scale-100 transition-transform duration-300" />
                      {office.phone}
                    </a>

                    <div className="hidden md:flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-all duration-500">
                      <span className="h-px w-8 bg-brand-border" />
                      <span className="text-[9px] font-bold uppercase tracking-widest text-brand-muted">Official Line</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default District;

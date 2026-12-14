import { ShieldCheck, FileCheck, Landmark, Globe, ExternalLink, Mail } from 'lucide-react';

const Registration = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-2xl mb-8 font-black text-xs uppercase tracking-widest border border-emerald-100">
               <ShieldCheck size={18} />
               Fast-Track Registration
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-[#003049] mb-6 tracking-tight leading-tight">Launch Your Business <br /> in <span className="text-primary-600">48 Hours.</span></h1>
            <p className="text-slate-500 text-xl max-w-2xl mx-auto leading-relaxed">
              Galan Subcity's digital registration portal simplifies complex procedures. Start your journey today with our seamless online system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
             {[
               { icon: FileCheck, title: 'Check Availability', desc: 'Scan the subcity registry for your business name.' },
               { icon: Landmark, title: 'Select Legal Form', desc: 'From solo ventures to large corporations.' },
               { icon: Globe, title: 'Digital Signature', desc: 'Sign all documents virtually via the portal.' },
             ].map((step, i) => (
                <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm text-center group hover:shadow-xl transition-all">
                   <div className="w-14 h-14 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-6 group-hover:bg-primary-600 group-hover:text-white transition-all transform group-hover:rotate-6">
                      <step.icon size={28} />
                   </div>
                   <h3 className="font-bold text-[#003049] mb-2">{step.title}</h3>
                   <p className="text-xs text-slate-500">{step.desc}</p>
                </div>
             ))}
          </div>

          {/* Form Selector */}
          <div className="bg-white rounded-[3.5rem] p-12 lg:p-16 shadow-2xl border border-slate-100 relative overflow-hidden">
             <div className="relative z-10">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 mb-12">
                   <div>
                      <h2 className="text-3xl font-black text-[#003049] mb-2 uppercase italic tracking-tight">Registration Wizard</h2>
                      <p className="text-slate-500 font-medium">Select your entity type to view requirements.</p>
                   </div>
                   <div className="flex gap-2">
                      <button className="btn bg-primary-600 text-white font-black px-6 text-sm">LLC</button>
                      <button className="btn bg-slate-50 text-slate-400 font-bold px-6 text-sm">Sole Prop</button>
                      <button className="btn bg-slate-50 text-slate-400 font-bold px-6 text-sm">Branch</button>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                   <div className="space-y-8">
                      <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest pl-2">Required Documents</h4>
                      <ul className="space-y-4">
                         {['Scanned National ID / Passport', 'Lease Agreement / Land Title', 'Signed Resolution Document', 'Director Certificates', 'TIN Certificate Copy'].map(doc => (
                           <li key={doc} className="flex items-center gap-3 text-slate-700 font-bold text-sm">
                              <div className="w-5 h-5 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                 <FileCheck size={12} />
                              </div>
                              {doc}
                           </li>
                         ))}
                      </ul>
                   </div>
                   <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-6">
                      <h4 className="text-sm font-black text-[#003049] uppercase tracking-widest">Fees & Timeline</h4>
                      <div className="flex justify-between items-center py-4 border-b border-white">
                         <span className="text-xs font-bold text-slate-500">Government Fee</span>
                         <span className="font-black text-[#003049]">2,500 ETB</span>
                      </div>
                      <div className="flex justify-between items-center py-4 border-b border-white">
                         <span className="text-xs font-bold text-slate-500">Service Fee</span>
                         <span className="font-black text-[#003049]">Free (Digital)</span>
                      </div>
                      <div className="flex justify-between items-center py-4">
                         <span className="text-xs font-bold text-slate-500">Estimated Duration</span>
                         <span className="text-primary-600 font-black">2 Business Days</span>
                      </div>
                      <button className="w-full btn btn-primary py-4 font-black shadow-lg">
                        Proceed to Portal
                        <ExternalLink size={18} />
                      </button>
                   </div>
                </div>
             </div>
             <div className="absolute top-0 right-0 w-64 h-64 bg-primary-50 rounded-full blur-[100px] -mr-32 -mt-32"></div>
          </div>

          {/* Support */}
          <div className="mt-20 flex flex-col md:flex-row items-center justify-between gap-8 p-10 bg-slate-900 rounded-[3rem] text-white">
             <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                   <Mail size={32} className="text-primary-400" />
                </div>
                <div>
                   <h3 className="text-xl font-bold">Need assistance?</h3>
                   <p className="text-slate-400 text-sm">Our investor support team is available for 1-on-1 guidance.</p>
                </div>
             </div>
             <button className="btn btn-secondary bg-white text-[#003049] px-8">Contact Support</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Registration;

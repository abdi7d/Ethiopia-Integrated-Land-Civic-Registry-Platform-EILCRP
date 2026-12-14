import { Inbox, Send, Search } from 'lucide-react';

const Messages = () => {
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-8">
        <div>
           <h1 className="text-3xl font-black text-[#003049] mb-2 uppercase italic tracking-tight">Citizen Inbox</h1>
           <p className="text-slate-500 font-medium">Direct communication channel with Galan Subcity administration.</p>
        </div>
        <div className="flex gap-3">
           <button className="btn btn-primary px-6 py-3 text-xs font-black">Compose New</button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
         <div className="flex flex-grow items-center justify-center p-12 text-center">
            <div>
               <div className="w-24 h-24 rounded-[2rem] bg-slate-50 text-slate-200 flex items-center justify-center mx-auto mb-8 shadow-inner">
                  <Inbox size={48} />
               </div>
               <h3 className="text-2xl font-black text-[#003049] mb-2 uppercase italic">No Active Conversations</h3>
               <p className="text-slate-400 max-w-sm mx-auto font-medium">
                  Start a new conversation to report an issue, request support, or provide feedback.
               </p>
               <div className="flex justify-center gap-4 mt-10">
                  <button className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-50 text-indigo-600 font-bold hover:bg-indigo-100 transition-all">
                     <Search size={18} /> Archive
                  </button>
                  <button className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-all">
                     <Send size={18} /> New Chat
                  </button>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
};

export default Messages;

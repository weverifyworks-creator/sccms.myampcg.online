
import React from 'react';

interface CreditsModalProps {
  onClose: () => void;
}

const CreditsModal: React.FC<CreditsModalProps> = ({ onClose }) => {
  const currentYear = new Date().getFullYear();

  return (
    <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl border-t-[16px] border-slate-900 animate-fade-in-fast flex flex-col relative overflow-hidden max-h-[90vh] overflow-y-auto">
      <button 
        onClick={onClose} 
        className="absolute top-8 right-8 text-slate-300 hover:text-red-500 text-5xl font-thin leading-none transition-colors z-50"
      >
        &times;
      </button>

      <div className="p-12 overflow-y-auto custom-scrollbar flex-1">
        <div className="text-center mb-10">
          <video 
            src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
            autoPlay 
            loop 
            muted 
            playsInline
            className="h-24 mx-auto mb-6 grayscale hover:grayscale-0 transition-all duration-700 drop-shadow-xl rounded-xl" 
          />
          <h2 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.5em] mb-2">Intellectual Property & Credits</h2>
          <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">System Origins</h3>
        </div>

        <div className="space-y-10">
          <section className="bg-slate-50 p-8 rounded-[2rem] border-2 border-slate-100 shadow-sm transition-all hover:shadow-xl hover:border-indigo-100 group">
            <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-indigo-600 rounded-full"></span>
              Architect & Engineer
            </h4>
            <div className="space-y-2">
              <p className="text-2xl font-black text-slate-900 uppercase tracking-tight group-hover:text-indigo-900 transition-colors">A.M.L Penn</p>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Concept Creator • Principal Software Engineer</p>
            </div>
          </section>

          <section className="bg-slate-900 p-8 rounded-[2rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4">Executive Leadership</h4>
            <div className="space-y-4">
              <div>
                <p className="text-xl font-black uppercase tracking-tight">CEO of AMP Compliance & Audit Partners</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">(AMPCAP)</p>
              </div>
              <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
                <a 
                  href="https://www.myampcaps.com" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex items-center gap-3 text-sm font-bold text-blue-400 hover:text-white transition-colors"
                >
                  <span className="text-lg">🌐</span> www.myampcaps.com
                </a>
                <a 
                  href="mailto:helpdesk@myampcg.online" 
                  className="flex items-center gap-3 text-sm font-bold text-blue-400 hover:text-white transition-colors"
                >
                  <span className="text-lg">📧</span> helpdesk@myampcg.online
                </a>
              </div>
            </div>
          </section>

          <section className="px-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Legal Notice</h4>
            <p className="text-xs text-slate-500 leading-relaxed font-medium italic text-justify">
              This administrative environment, its proprietary logic, custom data topology, and specialized compliance modules are the exclusive intellectual property of AMPCAP. Unauthorized reproduction, distribution, or reverse engineering of the portal framework is strictly prohibited under international copyright laws.
            </p>
          </section>
        </div>
      </div>

      <footer className="p-8 bg-slate-50 border-t flex justify-between items-center flex-shrink-0 shadow-inner">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
          &copy; {currentYear} AMPCG Foundation of Companies
        </p>
        <div className="flex gap-4">
            <button 
                onClick={onClose}
                className="py-4 px-12 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:bg-black active:scale-95 transition-all uppercase tracking-widest text-[10px]"
            >
                Return to Portal
            </button>
        </div>
      </footer>
    </div>
  );
};

export default CreditsModal;

import React from 'react';

interface ChangeLogEntry {
  version: string;
  date: string;
  title: string;
  items: string[];
  type: 'fix' | 'feature' | 'architectural';
}

const updates: ChangeLogEntry[] = [
  {
    version: 'v11.46.3',
    date: 'Jan 25, 2026',
    title: 'Temporal Integrity & UI Optimization',
    type: 'architectural',
    items: [
      'De-provisioned "Initializing Portal" splash screen for near-instant session entry.',
      'Audited external asset links to resolve "SignatureDoesNotMatch" S3 errors.',
      'Implemented System Changelog module for administrative oversight.',
      'Consolidated Top Header branding for improved pixel-density on high-res displays.'
    ]
  },
  {
    version: 'v11.46.2',
    date: 'Jan 24, 2026',
    title: 'Stability & Rendering Logic Fix',
    type: 'fix',
    items: [
      'Resolved Minified React Error #310: Identified and corrected infinite re-render loop in Task Automation.',
      'Fixed critical variable collision: Removed duplicate "approvedPayoutItems" declaration in App.tsx.',
      'Stabilized Operational Timestamp calculation in DataContext hooks.',
      'Enhanced null-safety for "state" objects during high-latency sync cycles.'
    ]
  },
  {
    version: 'v11.46.1',
    date: 'Jan 23, 2026',
    title: 'SubsidySync & Fiscal Enhancements',
    type: 'feature',
    items: [
      'Integrated AI-powered TIC validation logic via Gemini Flash.',
      'Automated Welcome Packet generation (PDF) for LIHTC onboarding.',
      'Added Vendor Invoice AP Ledger for fiscal strategy reconciliation.',
      'Synchronized Monday Payroll Audit automation logic.'
    ]
  }
];

interface SystemChangelogProps {
  onClose: () => void;
}

const SystemChangelog: React.FC<SystemChangelogProps> = ({ onClose }) => {
  return (
    <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl border-t-[14px] border-slate-900 h-[80vh] flex flex-col overflow-hidden animate-fade-in-fast max-h-[90vh] overflow-y-auto">
      <header className="p-8 border-b bg-slate-50 flex justify-between items-center flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-slate-900 text-white p-3 rounded-2xl font-black text-xs shadow-lg">UPDATES</div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">System Summary</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Operational Changelog & Patch Notes</p>
          </div>
        </div>
        <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-6xl font-thin leading-none transition-colors">&times;</button>
      </header>

      <div className="flex-1 overflow-y-auto p-10 space-y-12 custom-scrollbar bg-white">
        {updates.map((update, idx) => (
          <div key={update.version} className="relative pl-12 border-l-2 border-slate-100 last:border-0 pb-2">
            <div className={`absolute left-[-9px] top-0 w-4 h-4 rounded-full border-4 border-white shadow-md ${
              update.type === 'fix' ? 'bg-rose-500' : update.type === 'feature' ? 'bg-emerald-500' : 'bg-indigo-600'
            }`}></div>
            
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{update.date}</span>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{update.title}</h3>
              </div>
              <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest">{update.version}</span>
            </div>

            <ul className="space-y-3">
              {update.items.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-600 font-medium leading-relaxed">
                  <span className="text-slate-300 mt-1.5">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <footer className="p-6 bg-slate-50 border-t text-center">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.5em]">Consolidated Compliance Architecture v11.46.3</p>
      </footer>
    </div>
  );
};

export default SystemChangelog;
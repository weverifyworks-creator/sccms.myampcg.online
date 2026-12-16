import React from 'react';
import { MonthlyCloseReport } from '../types';

interface MonthlyCloseHistoryProps {
  onClose: () => void;
  reports: MonthlyCloseReport[];
  onViewReport: (reportId: string) => void;
}

const MonthlyCloseHistory: React.FC<MonthlyCloseHistoryProps> = ({ onClose, reports, onViewReport }) => {
  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl border-t-[12px] border-slate-900 h-[80vh] flex flex-col overflow-hidden animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
      <header className="p-8 border-b flex justify-between items-center bg-slate-50 flex-shrink-0 shadow-sm">
        <div>
          <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tighter leading-none">Close Out Archive</h1>
          <p className="text-[10px] text-blue-600 font-bold uppercase tracking-[0.3em] mt-1.5">Historical Institutional Reconciliation Records</p>
        </div>
        <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-5xl font-thin leading-none transition-colors">&times;</button>
      </header>

      <div className="flex-1 overflow-y-auto p-10 custom-scrollbar bg-slate-50/30">
        {reports.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...reports].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(report => (
              <button 
                key={report.id} 
                onClick={() => onViewReport(report.id)}
                className="p-8 bg-white border-2 rounded-[2.5rem] border-slate-100 shadow-sm flex flex-col gap-4 text-left transition-all hover:shadow-2xl hover:border-indigo-400 hover:-translate-y-1 group max-h-[90vh] overflow-y-auto"
              >
                <div className="flex justify-between items-start w-full">
                  <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center font-black group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-inner">
                    📊
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${report.status === 'Completed' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-amber-50 text-amber-600 border border-amber-100'}`}>
                    {report.status}
                  </span>
                </div>
                <div>
                  <h4 className="font-black text-slate-800 uppercase text-lg tracking-tighter leading-none mb-1">{report.month} {report.year}</h4>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">ID: {report.id}</p>
                </div>
                <div className="pt-4 border-t border-slate-50 flex justify-between items-center w-full">
                    <p className="text-[9px] font-black text-slate-400 uppercase">Preparer: {report.submittedBy}</p>
                    <span className="text-indigo-600 font-black text-[10px] uppercase group-hover:translate-x-1 transition-transform">View Report →</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center opacity-20 grayscale py-20">
            <span className="text-9xl mb-8">📑</span>
            <p className="font-black uppercase tracking-[0.5em] text-sm">No History Records Available</p>
          </div>
        )}
      </div>

      <footer className="p-4 bg-slate-900 text-center opacity-50 flex-shrink-0">
          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Authorized Institutional Archive • v11.46 SECURE</p>
      </footer>
    </div>
  );
};

export default MonthlyCloseHistory;
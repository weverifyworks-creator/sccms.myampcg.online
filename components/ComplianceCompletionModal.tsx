import React from 'react';
import { User, Task } from '../types';

interface ComplianceCompletionModalProps {
  user: User;
  systemDate: string;
  tasksCleared: number;
  onClose: () => void;
  onAdvance: () => void;
}

const ComplianceCompletionModal: React.FC<ComplianceCompletionModalProps> = ({ user, systemDate, tasksCleared, onClose, onAdvance }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/90 flex items-center justify-center p-4 z-[8000] backdrop-blur-md animate-fade-in-fast">
      <div className="bg-white rounded-[3.5rem] shadow-2xl w-full max-w-xl border-t-[16px] border-emerald-600 overflow-hidden relative max-h-[90vh] overflow-y-auto">
        {/* Decorative Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[15deg] pointer-events-none opacity-[0.03] select-none">
            <div className="text-[120px] font-black text-emerald-900 border-[20px] border-emerald-900 p-20 rounded-full">CERTIFIED</div>
        </div>

        <div className="p-12 text-center relative z-10">
          <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-inner ring-8 ring-emerald-100/50 animate-bounce-short">
            <span className="text-5xl">✅</span>
          </div>
          
          <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter mb-4 leading-none">Compliance Restored</h2>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mb-10">Operational Integrity Verified for {systemDate}</p>
          
          <div className="grid grid-cols-2 gap-4 mb-10">
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Directives Resolved</p>
                  <p className="text-2xl font-black text-slate-800">{tasksCleared}</p>
              </div>
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Ledger Status</p>
                  <p className="text-xs font-black text-emerald-600 uppercase tracking-tight">Summary Filed</p>
              </div>
          </div>

          <div className="space-y-4">
              <button 
                onClick={onAdvance}
                className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-900/20 hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-xs"
              >
                Advance System Timeline
              </button>
              <button 
                onClick={onClose}
                className="w-full py-4 bg-white text-slate-400 font-black rounded-2xl uppercase tracking-widest text-[9px] hover:text-slate-600 transition-colors"
              >
                Remain in Current Session
              </button>
          </div>
        </div>
        
        <footer className="bg-slate-900 p-6 text-center">
            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">
                AUTHENTICATED BY {user.name.toUpperCase()} • ID: {user.empId} • v11.46 SECURE
            </p>
        </footer>
      </div>
    </div>
  );
};

export default ComplianceCompletionModal;
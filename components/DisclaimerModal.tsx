import React from 'react';
import { User } from '../types';

interface DisclaimerModalProps {
  user: User;
  onAccept: () => void;
}

const DisclaimerModal: React.FC<DisclaimerModalProps> = ({ user, onAccept }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/90 z-[9999] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
      <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl border-t-[16px] border-indigo-600 animate-fade-in-fast flex flex-col max-h-[90vh]">
        <div className="p-10 overflow-y-auto custom-scrollbar flex-1">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner border border-indigo-100">⚖️</div>
            <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-2">Operational Disclaimer</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em]">Mandatory Acknowledgment Required</p>
          </div>

          <div className="space-y-6 text-sm text-slate-600 leading-relaxed font-medium">
            <section className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-3">Professional Conduct & Good Neighbor Standard</h4>
                <p>By accessing this portal, you agree to uphold the "Good Neighbor" Conduct standard, mandating integrity, respect, and fair dealing in all interactions. You acknowledge that your actions within this system are monitored and must align with the foundational principles of AMPCG LLP.</p>
            </section>

            <section className="px-2">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Confidentiality & Data Integrity</h4>
                <p>All data, client information, and internal deliberations encountered within this portal are strictly confidential. Unauthorized disclosure, reproduction, or distribution of this information constitutes a breach of your employment or partnership agreement and may result in immediate termination and legal prosecution.</p>
            </section>

            <section className="px-2">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">System Accuracy & Legal Advice</h4>
                <p>This portal is an administrative tool. While it provides resources for document generation and compliance management, it does not constitute legal or financial advice. All generated documents (Directives, TICs, Invoices, etc.) must be reviewed for accuracy against local and federal regulations before final execution.</p>
            </section>
          </div>
        </div>

        <footer className="p-8 bg-slate-50 border-t flex flex-col items-center gap-6 flex-shrink-0">
            <p className="text-[10px] text-slate-400 text-center italic">
                Acknowledge as <span className="text-slate-800 font-black">{user.name} (ID: {user.empId})</span>
            </p>
            <button 
                onClick={onAccept}
                className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-900/30 hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-[0.3em] text-xs"
            >
                I Accept & Consent to Terms
            </button>
        </footer>
      </div>
    </div>
  );
};

export default DisclaimerModal;
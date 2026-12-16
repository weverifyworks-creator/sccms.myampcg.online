import React from 'react';
import { User } from '../types';

interface TrainingHubProps {
    onClose: () => void;
    currentUser: User;
    records: any[];
}

const TrainingHub: React.FC<TrainingHubProps> = ({ onClose, currentUser, records }) => {
    return (
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                <div>
                    <h2 className="text-2xl font-black uppercase tracking-tight">AMPCAP Academy</h2>
                    <p className="text-indigo-100 text-sm">Professional Development & Training Hub</p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                    ✕
                </button>
            </div>
            <div className="flex-1 p-8 overflow-y-auto bg-slate-50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm max-h-[90vh] overflow-y-auto">
                        <h3 className="font-bold text-slate-800 mb-2">Compliance 101</h3>
                        <p className="text-sm text-slate-500 mb-4">Essential training for all AMP agents.</p>
                        <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold uppercase tracking-wide">Start Module</button>
                    </div>
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm opacity-50 max-h-[90vh] overflow-y-auto">
                        <h3 className="font-bold text-slate-800 mb-2">Advanced Auditing</h3>
                        <p className="text-sm text-slate-500 mb-4">Coming Soon: Deep dive into LIHTC compliance.</p>
                        <button disabled className="px-4 py-2 bg-slate-200 text-slate-500 rounded-lg text-xs font-bold uppercase tracking-wide">Locked</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TrainingHub;

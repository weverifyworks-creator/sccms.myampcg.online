import React, { useState } from 'react';
import { ShieldCheck, Search, Building, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';

interface SamGovSyncProps {
    onClose: () => void;
}

export const SamGovSync: React.FC<SamGovSyncProps> = ({ onClose }) => {
    const [uei, setUei] = useState('');
    const [searching, setSearching] = useState(false);
    const [result, setResult] = useState<any>(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!uei) return;
        
        setSearching(true);
        setResult(null);

        // Simulate API call to SAM.gov
        setTimeout(() => {
            setSearching(false);
            setResult({
                legalBusinessName: 'AMP Compliance Group LLC',
                uei: uei,
                cageCode: '8A9B1',
                status: 'Active',
                expirationDate: '2027-05-15',
                purposeOfRegistration: 'All Awards',
                debtSubjectToOffset: 'No'
            });
        }, 2000);
    };

    return (
        <div className="bg-slate-900 rounded-2xl w-full max-w-3xl overflow-hidden border border-slate-700 shadow-2xl flex flex-col">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700">
                        <ShieldCheck className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-white tracking-tight">SAM.gov Validation</h2>
                        <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">System for Award Management</p>
                    </div>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                    <span className="sr-only">Close</span>
                    &times;
                </button>
            </div>

            <div className="p-8">
                <form onSubmit={handleSearch} className="flex gap-4 mb-8">
                    <div className="flex-1 relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-slate-500" />
                        </div>
                        <input
                            type="text"
                            value={uei}
                            onChange={(e) => setUei(e.target.value.toUpperCase())}
                            placeholder="Enter Unique Entity ID (UEI)..."
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono tracking-widest"
                            required
                        />
                    </div>
                    <button 
                        type="submit" 
                        disabled={searching || !uei}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black uppercase tracking-widest text-sm px-8 py-4 rounded-xl transition-colors shadow-lg"
                    >
                        {searching ? 'Validating...' : 'Validate'}
                    </button>
                </form>

                {searching && (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p className="font-medium animate-pulse">Querying SAM.gov Entity Registration API...</p>
                    </div>
                )}

                {result && (
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-slate-800 rounded-xl border border-slate-700 p-6"
                    >
                        <div className="flex justify-between items-start mb-6 pb-6 border-b border-slate-700">
                            <div>
                                <h3 className="text-2xl font-black text-white">{result.legalBusinessName}</h3>
                                <div className="flex items-center gap-2 text-slate-400 mt-1">
                                    <Building className="w-4 h-4" />
                                    <span className="font-mono text-sm">UEI: {result.uei} | CAGE: {result.cageCode}</span>
                                </div>
                            </div>
                            <div className="flex flex-col items-end">
                                <span className={`px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-2 ${
                                    result.status === 'Active' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                }`}>
                                    {result.status === 'Active' ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                                    {result.status}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Expiration Date</label>
                                <div className="font-bold text-white">{result.expirationDate}</div>
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Purpose of Registration</label>
                                <div className="font-bold text-white">{result.purposeOfRegistration}</div>
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Debt Subject to Offset</label>
                                <div className="font-bold text-white">{result.debtSubjectToOffset}</div>
                            </div>
                        </div>
                    </motion.div>
                )}
                
                {!result && !searching && (
                    <div className="text-center py-12 text-slate-500 border-2 border-dashed border-slate-800 rounded-xl">
                        <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
                        <p className="font-medium">Enter a UEI to validate entity status against SAM.gov records.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

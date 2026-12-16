import React, { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle, AlertTriangle, ShieldCheck, Database, Server } from 'lucide-react';
import { motion } from 'motion/react';

interface HudHcsSyncProps {
    onClose: () => void;
}

export const HudHcsSync: React.FC<HudHcsSyncProps> = ({ onClose }) => {
    const [syncing, setSyncing] = useState(false);
    const [lastSync, setLastSync] = useState<string | null>(new Date().toISOString());
    const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
    const [recordsSynced, setRecordsSynced] = useState(0);

    const handleSync = async () => {
        setSyncing(true);
        setSyncStatus('syncing');
        
        // Simulate API call to HUD HCS System
        setTimeout(() => {
            setSyncing(false);
            setSyncStatus('success');
            setLastSync(new Date().toISOString());
            setRecordsSynced(Math.floor(Math.random() * 50) + 10);
        }, 3000);
    };

    return (
        <div className="bg-slate-900 rounded-2xl w-full max-w-2xl overflow-hidden border border-slate-700 shadow-2xl flex flex-col">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center border border-indigo-500/30">
                        <Server className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-white tracking-tight">HUD.gov HCS Sync</h2>
                        <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">Housing Counseling System Integration</p>
                    </div>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                    <span className="sr-only">Close</span>
                    &times;
                </button>
            </div>

            <div className="p-8 flex flex-col items-center">
                <div className="relative mb-8">
                    <motion.div 
                        animate={{ rotate: syncing ? 360 : 0 }} 
                        transition={{ duration: 2, repeat: syncing ? Infinity : 0, ease: "linear" }}
                        className={`w-32 h-32 rounded-full border-4 flex items-center justify-center
                            ${syncStatus === 'success' ? 'border-emerald-500 bg-emerald-500/10' : 
                              syncStatus === 'error' ? 'border-rose-500 bg-rose-500/10' : 
                              'border-indigo-500 bg-indigo-500/10'}`}
                    >
                        {syncStatus === 'success' ? (
                            <CheckCircle className="w-12 h-12 text-emerald-500" />
                        ) : syncStatus === 'error' ? (
                            <AlertTriangle className="w-12 h-12 text-rose-500" />
                        ) : (
                            <RefreshCw className={`w-12 h-12 text-indigo-400 ${syncing ? 'opacity-50' : ''}`} />
                        )}
                    </motion.div>
                    
                    {syncing && (
                        <div className="absolute inset-0 rounded-full border-4 border-t-indigo-400 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                    )}
                </div>

                <div className="text-center mb-8">
                    <h3 className="text-2xl font-black text-white mb-2">
                        {syncStatus === 'syncing' ? 'Syncing with HUD HCS...' : 
                         syncStatus === 'success' ? 'Sync Successful' : 
                         'Ready to Sync'}
                    </h3>
                    <p className="text-slate-400">
                        {syncStatus === 'syncing' ? 'Transmitting counseling records via secure API.' : 
                         syncStatus === 'success' ? `Successfully synchronized ${recordsSynced} records.` : 
                         'Click below to initiate manual data synchronization.'}
                    </p>
                </div>

                <div className="w-full bg-slate-800 rounded-xl p-4 border border-slate-700 mb-8 text-sm">
                    <div className="flex justify-between items-center py-2 border-b border-slate-700">
                        <span className="text-slate-400 font-medium">Last Sync:</span>
                        <span className="text-white font-mono">{lastSync ? new Date(lastSync).toLocaleString() : 'Never'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-700">
                        <span className="text-slate-400 font-medium">Connection Status:</span>
                        <span className="flex items-center gap-2 text-emerald-400 font-bold">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Secure API Active
                        </span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                        <span className="text-slate-400 font-medium">Data Integrity:</span>
                        <span className="flex items-center gap-1 text-slate-300">
                            <ShieldCheck className="w-4 h-4 text-indigo-400" /> Verified
                        </span>
                    </div>
                </div>

                <button 
                    onClick={handleSync} 
                    disabled={syncing}
                    className={`w-full py-4 rounded-xl font-black text-sm uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2
                        ${syncing ? 'bg-indigo-600/50 text-indigo-200 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/20'}`}
                >
                    {syncing ? (
                        <>
                            <RefreshCw className="w-5 h-5 animate-spin" /> Transmitting...
                        </>
                    ) : (
                        <>
                            <Database className="w-5 h-5" /> Start Manual Sync
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

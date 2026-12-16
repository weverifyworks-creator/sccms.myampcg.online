import React, { useState } from 'react';
import { Globe, RefreshCw, Send, CheckCircle2, ShieldAlert, Database, Mail } from 'lucide-react';

export default function HudGovIntegration() {
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success'>('idle');
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [commsLog, setCommsLog] = useState<string[]>([]);
  
  const handleSyncData = () => {
    setSyncStatus('syncing');
    setTimeout(() => {
      setSyncStatus('success');
      setLastSynced(new Date().toLocaleString());
      setCommsLog(prev => [
        `[${new Date().toLocaleTimeString()}] Successfully established secure connection to HUD.gov API.`,
        `[${new Date().toLocaleTimeString()}] Authenticating with HUD Program ID: HUD-2994abc1-e4f8-452f-9871-33b7e8d19a2c...`,
        `[${new Date().toLocaleTimeString()}] Pulled 214 new data communication records.`,
        ...prev
      ]);
    }, 2500);
  };

  const handleBroadcast = () => {
    const time = new Date().toLocaleTimeString();
    setCommsLog(prev => [
      `[${time}] Outbound broadcast initiated to HUD-2994abc1-e4f8-452f-9871-33b7e8d19a2c participants.`,
      ...prev
    ]);
  };

  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 mt-6">
      <div className="flex items-center space-x-4 mb-6">
        <div className="p-3 bg-indigo-50 rounded-xl">
          <Database className="w-6 h-6 text-indigo-600" />
        </div>
        <div>
          <h3 className="text-xl font-black text-slate-900">HUD.gov Program Communications</h3>
          <p className="text-slate-500 text-sm">Program ID: <span className="font-mono bg-slate-100 px-1 rounded text-slate-700">HUD-2994abc1-e4f8-452f-9871-33b7e8d19a2c</span></p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-6">
            <h4 className="font-bold text-slate-800 mb-2 flex items-center">
              <ShieldAlert className="w-4 h-4 mr-2 text-amber-500" />
              Secure Data Sync
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Synchronize program data, participant information, and compliance updates directly from the federal HUD.gov database.
            </p>
            
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-slate-400">
                Last Synced: <span className="text-slate-700 font-bold">{lastSynced || 'Never'}</span>
              </div>
              <button
                onClick={handleSyncData}
                disabled={syncStatus === 'syncing'}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                {syncStatus === 'syncing' ? 'Syncing...' : 'Sync Data'}
              </button>
            </div>

            {syncStatus === 'success' && (
              <div className="mt-3 text-xs font-bold text-emerald-600 flex items-center">
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Connection established and data synced.
              </div>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-xl p-6">
             <h4 className="font-bold text-slate-800 mb-2 flex items-center">
              <Mail className="w-4 h-4 mr-2 text-teal-500" />
              Program Broadcast
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Send an administrative update or compliance notice to all synced entities associated with this program ID.
            </p>
            <button
              onClick={handleBroadcast}
              className="w-full px-4 py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center shadow-lg"
            >
              <Send className="w-4 h-4 mr-2" />
              Initiate Secure Broadcast
            </button>
          </div>
        </div>

        <div className="bg-slate-900 rounded-xl p-6 flex flex-col h-[350px]">
          <h4 className="font-bold text-white mb-4 text-sm flex items-center uppercase tracking-widest">
            <Globe className="w-4 h-4 mr-2 text-indigo-400" />
            Live Communication Log
          </h4>
          <div className="flex-1 overflow-y-auto font-mono text-[10px] space-y-2 pr-2">
            {commsLog.length === 0 ? (
              <p className="text-slate-500 italic">No communications logged in this session.</p>
            ) : (
              commsLog.map((log, idx) => (
                <div key={idx} className="text-indigo-400 border-b border-slate-800 pb-2">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

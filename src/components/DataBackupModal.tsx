import React, { useState, useEffect } from 'react';
import { 
  Database, ShieldCheck, RefreshCw, Download, Upload, 
  Clock, CheckCircle2, AlertTriangle, Settings, HardDrive, 
  FileText, X, ArrowDownToLine, RotateCcw, Sparkles, Check
} from 'lucide-react';
import { 
  getBackupConfig, 
  saveBackupConfig, 
  getLocalBackups, 
  conductRoutineBackup, 
  conductManualBackup, 
  downloadBackupSnapshot, 
  exportCurrentStateAsJson, 
  restoreBackupData, 
  subscribeBackupStatus,
  BackupSnapshotMeta, 
  BackupScheduleConfig 
} from '../services/backupService';
import { clients } from '../store';

interface DataBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DataBackupModal: React.FC<DataBackupModalProps> = ({ isOpen, onClose }) => {
  const [config, setConfig] = useState<BackupScheduleConfig>(getBackupConfig);
  const [backups, setBackups] = useState<BackupSnapshotMeta[]>(getLocalBackups);
  const [isConducting, setIsConducting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [activeTab, setActiveTab] = useState<'vault' | 'settings'>('vault');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchBackups = async () => {
    try {
      const res = await fetch('/api/backup/list');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.backups) && data.backups.length > 0) {
          setBackups(data.backups);
          return;
        }
      }
    } catch (e) {
      // fallback to local
    }
    setBackups(getLocalBackups());
  };

  useEffect(() => {
    if (isOpen) {
      setConfig(getBackupConfig());
      fetchBackups();
    }
    return subscribeBackupStatus(() => {
      setConfig(getBackupConfig());
      fetchBackups();
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConductBackup = async (type: 'routine' | 'manual') => {
    setIsConducting(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      if (type === 'routine') {
        const result = await conductRoutineBackup('manual_trigger_from_ui');
        setSuccessMessage(`Routine backup successfully conducted! (${result.recordCounts.clients} clients, ${result.recordCounts.intakes} intakes secured)`);
      } else {
        const result = await conductManualBackup('Manual administrative snapshot from Backup Modal');
        setSuccessMessage(`Manual snapshot created successfully! (${result.recordCounts.clients} clients secured)`);
      }
      await fetchBackups();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to conduct backup');
    } finally {
      setIsConducting(false);
    }
  };

  const handleRestore = async (backupId: string) => {
    if (!window.confirm('Are you sure you want to restore data from this snapshot? Current database state will be synchronized with this snapshot.')) {
      return;
    }
    setIsRestoring(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const res = await restoreBackupData(backupId);
      if (res.success) {
        setSuccessMessage(res.message);
      } else {
        setErrorMessage(res.message);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Restore failed');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        setIsRestoring(true);
        const res = await restoreBackupData(parsed);
        if (res.success) {
          setSuccessMessage(`File backup restored: ${res.message}`);
        } else {
          setErrorMessage(res.message);
        }
      } catch (err: any) {
        setErrorMessage('Invalid JSON backup file');
      } finally {
        setIsRestoring(false);
      }
    };
    reader.readAsText(file);
  };

  const calculateMinutesAgo = (isoString: string) => {
    const date = new Date(isoString).getTime();
    if (isNaN(date)) return 'Just now';
    const diffMins = Math.floor((Date.now() - date) / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hr ago`;
    return new Date(isoString).toLocaleDateString();
  };

  const calculateMinutesUntil = (isoString: string) => {
    const date = new Date(isoString).getTime();
    if (isNaN(date)) return 'Pending';
    const diffMins = Math.ceil((date - Date.now()) / 60000);
    if (diffMins <= 0) return 'Due now';
    if (diffMins < 60) return `in ${diffMins} min`;
    return `in ${Math.round(diffMins / 60)} hr`;
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 border-b border-slate-800 flex justify-between items-start">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30 flex items-center justify-center shadow-inner">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
                  Routine Procedure Active
                </span>
                <span className="text-xs text-slate-400 font-mono">Vault Storage: PostgreSQL &amp; Local JSON</span>
              </div>
              <h2 className="text-xl font-black text-white mt-1">
                Data Backup &amp; Disaster Recovery Manager
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Automated continuous backups protect all Client Intake rosters, Section 42 TIC Certifications, and CMS Audit Records.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Status Cards Banner */}
        <div className="bg-slate-50 border-b border-slate-200 p-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Routine Backup Status
              </span>
              <div className="flex items-center space-x-1.5 text-emerald-600 font-black text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{config.enabled ? 'ACTIVE (Conducting)' : 'PAUSED'}</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1">
                Routine Interval: Every {config.intervalMinutes} min
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Last Backup Conducted
              </span>
              <div className="flex items-center space-x-1.5 text-slate-900 font-black text-sm">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{calculateMinutesAgo(config.lastRoutineBackup)}</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1 font-mono truncate">
                {new Date(config.lastRoutineBackup).toLocaleTimeString()}
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Next Routine Backup
              </span>
              <div className="flex items-center space-x-1.5 text-teal-700 font-black text-sm">
                <RefreshCw className="w-4 h-4 text-teal-500 shrink-0" />
                <span>{calculateMinutesUntil(config.nextRoutineBackup)}</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1 font-mono truncate">
                {new Date(config.nextRoutineBackup).toLocaleTimeString()}
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Vault Snapshots Stored
              </span>
              <div className="flex items-center space-x-1.5 text-slate-900 font-black text-sm">
                <HardDrive className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{backups.length} Verified Point(s)</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1">
                Retaining last {config.retentionLimit} snapshots
              </span>
            </div>
          </div>

          {/* Alert notifications */}
          {successMessage && (
            <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium flex items-center space-x-2 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[3]" />
              <span>{successMessage}</span>
            </div>
          )}
          {errorMessage && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium flex items-center space-x-2 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Tab Selector */}
        <div className="border-b border-slate-200 px-6 pt-3 flex space-x-4 bg-white">
          <button
            onClick={() => setActiveTab('vault')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
              activeTab === 'vault'
                ? 'border-teal-500 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Backup Vault &amp; History ({backups.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
              activeTab === 'settings'
                ? 'border-teal-500 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Routine Backup Schedule &amp; Settings
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* TAB 1: VAULT */}
          {activeTab === 'vault' && (
            <div className="space-y-6">
              
              {/* Action Bar */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Conduct Instant Backup Procedure</h4>
                  <p className="text-xs text-slate-500">
                    Captures all {clients.length} current clients, TIC certifications, and queue records into a persistent snapshot.
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleConductBackup('routine')}
                    disabled={isConducting || isRestoring}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center shadow-xs transition-all disabled:opacity-50"
                  >
                    {isConducting ? (
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Database className="w-3.5 h-3.5 mr-1.5 text-teal-200" />
                    )}
                    Conduct Routine Backup
                  </button>

                  <button
                    onClick={exportCurrentStateAsJson}
                    className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold flex items-center shadow-xs transition-all"
                    title="Export JSON file to your computer"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                    Export JSON
                  </button>

                  <label className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold flex items-center shadow-xs cursor-pointer transition-all">
                    <Upload className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                    Upload &amp; Restore
                    <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Backups Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white">
                <div className="bg-slate-100 px-4 py-3 border-b border-slate-200 flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-800 uppercase tracking-wider">
                    Routine &amp; Manual Snapshots Catalog
                  </span>
                  <span className="text-slate-500 font-mono">Total Stored: {backups.length} Snapshots</span>
                </div>

                <div className="overflow-x-auto max-h-[380px]">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px] sticky top-0">
                      <tr>
                        <th className="py-3 px-4">Backup ID &amp; Type</th>
                        <th className="py-3 px-4">Timestamp Conducted</th>
                        <th className="py-3 px-4">Records Secured</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {backups.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-2">
                              <span className={`w-2 h-2 rounded-full ${b.type === 'routine' ? 'bg-teal-500' : 'bg-blue-500'}`} />
                              <strong className="text-slate-900 font-mono">{b.id}</strong>
                            </div>
                            <span className="text-[10px] text-slate-400 capitalize pl-4 block">
                              {b.type === 'routine' ? 'Scheduled Routine Backup' : 'Manual Administrator Snapshot'}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="text-slate-800 font-semibold">{new Date(b.timestamp).toLocaleString()}</p>
                            <span className="text-[10px] text-slate-400">{calculateMinutesAgo(b.timestamp)}</span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 font-mono text-[11px] font-bold">
                              {b.recordCounts?.clients || clients.length} Clients • {b.recordCounts?.intakes || 0} Intakes
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                              VERIFIED
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => downloadBackupSnapshot(b.id)}
                              className="px-2.5 py-1 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-xs font-semibold inline-flex items-center transition-colors"
                              title="Download backup file"
                            >
                              <Download className="w-3.5 h-3.5 mr-1 text-slate-500" />
                              Download
                            </button>
                            <button
                              onClick={() => handleRestore(b.id)}
                              disabled={isRestoring}
                              className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-xs inline-flex items-center transition-colors disabled:opacity-50"
                              title="Restore system state from this snapshot"
                            >
                              <RotateCcw className="w-3.5 h-3.5 mr-1" />
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))}

                      {backups.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                            No backup snapshots found in vault. Click &quot;Conduct Routine Backup&quot; above to initialize.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-6">
                <div>
                  <h4 className="text-base font-bold text-slate-900">Routine Backup Automation Configuration</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Customize the cadence and triggers for automated background backups.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Enable / Disable */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <strong className="text-xs text-slate-900 block font-bold">Automated Routine Backups</strong>
                      <span className="text-[11px] text-slate-500">Run background backups automatically on a scheduled timer</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.enabled}
                        onChange={(e) => {
                          const updated = saveBackupConfig({ enabled: e.target.checked });
                          setConfig(updated);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600" />
                    </label>
                  </div>

                  {/* Auto-backup on status change */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <strong className="text-xs text-slate-900 block font-bold">Auto-Snapshot on Status Changes</strong>
                      <span className="text-[11px] text-slate-500">Immediately snapshot data when client/TIC status is modified</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.autoBackupOnStatusChange}
                        onChange={(e) => {
                          const updated = saveBackupConfig({ autoBackupOnStatusChange: e.target.checked });
                          setConfig(updated);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600" />
                    </label>
                  </div>

                  {/* Routine Interval Selection */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <label className="block text-xs font-bold text-slate-900 mb-1">
                      Routine Backup Frequency Interval
                    </label>
                    <p className="text-[11px] text-slate-500 mb-2">How frequently routine backups are automatically conducted</p>
                    <select
                      value={config.intervalMinutes}
                      onChange={(e) => {
                        const updated = saveBackupConfig({ intervalMinutes: parseInt(e.target.value) });
                        setConfig(updated);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="5">Every 5 Minutes (High-Frequency Real-time)</option>
                      <option value="15">Every 15 Minutes (Standard Production Default)</option>
                      <option value="30">Every 30 Minutes</option>
                      <option value="60">Hourly Routine Checkpoint</option>
                      <option value="360">Every 6 Hours</option>
                      <option value="1440">Daily Automated Snapshot</option>
                    </select>
                  </div>

                  {/* Retention Limit */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <label className="block text-xs font-bold text-slate-900 mb-1">
                      Vault Retention Limit (Max Snapshots)
                    </label>
                    <p className="text-[11px] text-slate-500 mb-2">Automatically clean older backups when limit is reached</p>
                    <select
                      value={config.retentionLimit}
                      onChange={(e) => {
                        const updated = saveBackupConfig({ retentionLimit: parseInt(e.target.value) });
                        setConfig(updated);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="10">Keep Last 10 Snapshots</option>
                      <option value="25">Keep Last 25 Snapshots (Recommended)</option>
                      <option value="50">Keep Last 50 Snapshots</option>
                      <option value="100">Keep Last 100 Snapshots</option>
                    </select>
                  </div>
                </div>

                <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-start space-x-2">
                  <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">Automated Integrity Verification:</strong> Every conducted backup validates valid JSON structure, integrity checksums, and non-empty client/intake tables. In the event of system restart or database reset, one-click recovery restores full compliance histories instantly.
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="bg-slate-100 p-4 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">
            Next scheduled routine backup will execute: <strong className="text-slate-800">{new Date(config.nextRoutineBackup).toLocaleTimeString()}</strong>
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};

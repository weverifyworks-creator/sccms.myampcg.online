import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle2, Save, AlertCircle } from 'lucide-react';
import { db, doc, getDoc, setDoc, onSnapshot } from '../src/services/storage';

export function BannerManager() {
  const [bannerSettings, setBannerSettings] = useState({
    isActive: false,
    message: ''
  });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'system', 'banner_settings'), (docSnap: any) => {
      if (docSnap && docSnap.exists()) {
        setBannerSettings(docSnap.data());
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await setDoc(doc(db, 'system', 'banner_settings'), bannerSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400 font-bold">Loading announcement settings...</div>;
  }

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl p-8 max-w-2xl mx-auto">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 border border-amber-100">
          <Bell className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Announcement Banner</h3>
          <p className="text-xs text-slate-500 font-medium">Broadcast alerts and operational notices across the top of all user portals.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <div>
            <span className="text-sm font-black text-slate-900 block">Banner Display Status</span>
            <span className="text-xs text-slate-500">Toggle active broadcast across website headers</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerSettings({ ...bannerSettings, isActive: !bannerSettings.isActive })}
            className={`w-14 h-8 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
              bannerSettings.isActive ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
            }`}
          >
            <div className="bg-white w-6 h-6 rounded-full shadow-md transform transition-transform" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">
            Announcement Message
          </label>
          <textarea
            rows={4}
            value={bannerSettings.message}
            onChange={(e) => setBannerSettings({ ...bannerSettings, message: e.target.value })}
            placeholder="e.g., Notice: Maintenance window scheduled for Sunday 02:00 UTC. System operations will proceed without interruption."
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-sm"
          />
        </div>

        {bannerSettings.isActive && (
          <div className="p-4 bg-slate-900 text-white rounded-2xl text-xs font-semibold flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span><strong>Live Preview:</strong> {bannerSettings.message || '(Empty message)'}</span>
          </div>
        )}

        <div className="flex justify-end items-center space-x-3 pt-4 border-t border-slate-200">
          {saved && (
            <span className="text-xs font-black text-emerald-600 flex items-center">
              <CheckCircle2 className="w-4 h-4 mr-1" />
              Settings saved!
            </span>
          )}
          <button
            type="submit"
            className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-lg flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}

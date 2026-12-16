import React from 'react';
import { User } from '../types';

interface FunctionalLockScreenProps {
  user: User;
  daysPastDue: number;
  onLogout?: () => void;
  onSyncDate?: () => void;
}

const FunctionalLockScreen: React.FC<FunctionalLockScreenProps> = ({ user, daysPastDue, onLogout, onSyncDate }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-md z-[4000] flex flex-col items-center justify-center p-4 text-white text-center">
      <div className="w-full max-w-xl bg-white text-slate-800 rounded-2xl shadow-2xl p-8 border-t-8 border-rose-600">
        <div className="text-6xl mb-4 animate-pulse">🚨</div>
        <h1 className="text-2xl font-black text-rose-700 uppercase tracking-tight mb-2">Portal Functions Suspended</h1>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          The environment system date is <strong className="font-bold text-rose-600">{daysPastDue} days</strong> out of sync. To preserve compliance integrity, access is temporarily locked for your profile.
        </p>
        
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl mb-6 text-xs text-rose-900 font-semibold leading-relaxed">
          Please notify your Compliance Supervisor to advance or synchronize the environment system date.
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {onSyncDate && (
            <button
              onClick={onSyncDate}
              className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
            >
              🔄 Synchronize System Date
            </button>
          )}
          {onLogout && (
            <button
              onClick={onLogout}
              className="w-full sm:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
            >
              🚪 Exit & Log Out
            </button>
          )}
        </div>

        <p className="text-[11px] text-slate-400 font-mono mt-6 pt-4 border-t border-slate-100">
          User: {user.name} ({user.empId}) • Status: Portal Locked
        </p>
      </div>
    </div>
  );
};

export default FunctionalLockScreen;
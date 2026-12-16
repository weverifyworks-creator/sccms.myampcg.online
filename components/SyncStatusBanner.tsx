import React from 'react';

interface SyncStatusBannerProps {
  type: 'yellow' | 'red';
  daysPastDue?: number;
  onAction: () => void;
}

const SyncStatusBanner: React.FC<SyncStatusBannerProps> = ({ type, daysPastDue = 0, onAction }) => {
  const isRed = type === 'red';
  
  if (isRed) return null; // Don't display Advancement Attention Required
  
  const getMessage = () => {
    if (isRed) return 'Date advancement is critically past due. Complete required tasks now.';
    if (daysPastDue > 0) return 'System date is behind. Complete tasks and advance system date soon.';
    return 'Daily performance report pending. Submit report to authorize date advancement.';
  };

  const getTitle = () => {
    if (isRed) return 'Advancement Attention Required';
    if (daysPastDue > 0) return 'Sync Protocol Warning';
    return 'Daily Report Required';
  };
  
  return (
    <div className={`mt-2 p-3 rounded-xl border-2 flex items-center justify-between animate-fade-in-fast shadow-md transition-all ${
        isRed 
        ? 'bg-rose-50 border-rose-200 text-rose-800' 
        : 'bg-amber-50 border-amber-200 text-amber-800'
    }`}>
      <div className="flex items-center gap-3">
        <span className={`text-xl ${isRed ? 'animate-pulse' : ''}`}>{isRed ? '🚨' : '⚠️'}</span>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest leading-none mb-1">
            {getTitle()}
          </p>
          <p className="text-sm font-bold">
            {getMessage()}
          </p>
        </div>
      </div>
      <button 
        onClick={onAction}
        className={`px-6 py-2 rounded-lg font-black uppercase tracking-widest text-[9px] shadow-sm transition-all active:scale-95 ${
            isRed 
            ? 'bg-rose-600 text-white hover:bg-rose-700' 
            : 'bg-amber-500 text-amber-950 hover:bg-amber-600'
        }`}
      >
        Reconcile Now
      </button>
    </div>
  );
};

export default SyncStatusBanner;

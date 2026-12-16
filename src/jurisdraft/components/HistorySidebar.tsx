
import React from 'react';
import { DraftedMotion } from '../types';

interface Props {
  history: DraftedMotion[];
  onSelect: (draft: DraftedMotion) => void;
  activeId?: string;
}

export const HistorySidebar: React.FC<Props> = ({ history, onSelect, activeId }) => {
  if (history.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-4">Draft History</h3>
      <div className="space-y-3">
        {history.map((draft) => (
          <button
            key={draft.id}
            onClick={() => onSelect(draft)}
            className={`w-full text-left p-3 rounded-lg border transition-all ${
              activeId === draft.id 
                ? 'border-indigo-600 bg-indigo-50 shadow-sm' 
                : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <svg className={`w-4 h-4 flex-shrink-0 ${activeId === draft.id ? 'text-indigo-600' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <div className="overflow-hidden">
                <span className={`text-sm font-semibold block truncate ${activeId === draft.id ? 'text-indigo-900' : 'text-slate-700'}`}>
                  {draft.type}
                </span>
                <span className="text-[10px] text-slate-500 block truncate">
                  {draft.content.split('\n')[0].replace(/[#*]/g, '') || 'Untitled'}
                </span>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 font-medium ml-6">
              {new Date(draft.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};


import React from 'react';

interface Props {
  sources: Array<{
    web: {
      uri: string;
      title: string;
    }
  }>;
}

export const GroundingSources: React.FC<Props> = ({ sources }) => {
  return (
    <div className="bg-white/80 backdrop-blur rounded-lg border border-slate-200 p-4 shadow-sm">
      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
        <svg className="w-3 h-3 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
        Legal Research Sources
      </h4>
      <div className="flex flex-wrap gap-2">
        {sources.map((source, idx) => (
          <a
            key={idx}
            href={source.web.uri}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-[10px] font-medium border border-indigo-100 hover:bg-indigo-100 transition-colors flex items-center gap-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            {source.web.title || source.web.uri}
          </a>
        ))}
      </div>
    </div>
  );
};

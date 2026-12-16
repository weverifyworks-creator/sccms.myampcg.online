import React, { useState, useMemo } from 'react';
import { Citation, User } from '../types';

interface CitationLedgerProps {
  onClose: () => void;
  citations: Citation[];
  users: User[];
  onResolve?: (id: string) => void;
}

const severityStyles = {
    'Warning': 'bg-blue-100 text-blue-800',
    'Violation': 'bg-orange-100 text-orange-800 font-bold',
    'Final Notice': 'bg-red-100 text-red-800 font-black animate-pulse',
};

// Complete component implementation to return JSX and fix the 'void' return type error
const CitationLedger: React.FC<CitationLedgerProps> = ({ onClose, citations, users, onResolve }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Open' | 'Resolved'>('All');

  const filteredCitations = useMemo(() => {
    return citations.filter(c => {
      const matchesSearch = c.recipientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'All' || c.status === filterStatus;
      return matchesSearch && matchesStatus;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [citations, searchTerm, filterStatus]);

  return (
    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden border-t-[12px] border-amber-600 animate-fade-in-fast max-h-[90vh] overflow-y-auto">
      <header className="p-8 border-b flex justify-between items-center bg-slate-50 flex-shrink-0">
        <div className="flex items-center gap-5">
            <div className="bg-amber-500 text-white p-3 rounded-2xl font-black text-lg shadow-lg">📜</div>
            <div>
                <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Citation Ledger</h1>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Compliance Monitoring & Violation History</p>
            </div>
        </div>
        <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-4xl font-light leading-none transition-colors">&times;</button>
      </header>

      <div className="p-4 border-b flex flex-col md:flex-row gap-4 bg-white">
          <input 
            type="text" 
            placeholder="Filter citations..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition-all"
          />
          <div className="flex bg-slate-100 p-1 rounded-xl">
              {(['All', 'Open', 'Resolved'] as const).map(s => (
                  <button 
                    key={s} 
                    onClick={() => setFilterStatus(s)}
                    className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${filterStatus === s ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                      {s}
                  </button>
              ))}
          </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {filteredCitations.length > 0 ? (
            <table className="w-full text-sm text-left text-slate-700">
                <thead className="bg-slate-50 border-b sticky top-0 z-10">
                    <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        <th className="p-6">Date Issued</th>
                        <th className="p-6">Recipient</th>
                        <th className="p-6">Category</th>
                        <th className="p-6">Severity</th>
                        <th className="p-6">Status</th>
                        {onResolve && <th className="p-6 text-center">Action</th>}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredCitations.map(citation => (
                        <tr key={citation.id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="p-6 font-mono text-xs text-slate-500">
                                {new Date(citation.timestamp).toLocaleDateString()}<br/>
                                <span className="opacity-50">{new Date(citation.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </td>
                            <td className="p-6">
                                <p className="font-black text-slate-800 uppercase tracking-tight">{citation.recipientName}</p>
                                <p className="text-[10px] text-slate-400 font-medium truncate max-w-[200px]">{citation.recipientAddress}</p>
                            </td>
                            <td className="p-6">
                                <p className="text-xs font-bold text-slate-600">{citation.category}</p>
                                <p className="text-[10px] text-slate-400 italic">Issued By: {citation.issuedByName}</p>
                            </td>
                            <td className="p-6">
                                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${severityStyles[citation.severity]}`}>
                                    {citation.severity}
                                </span>
                            </td>
                            <td className="p-6">
                                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${citation.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                    {citation.status}
                                </span>
                            </td>
                            {onResolve && (
                                <td className="p-6 text-center">
                                    {citation.status === 'Open' ? (
                                        <button 
                                            onClick={() => onResolve(citation.id)}
                                            className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                            title="Mark as Resolved"
                                        >
                                            ✓
                                        </button>
                                    ) : (
                                        <span className="text-emerald-500 font-bold text-[10px] uppercase">Verified</span>
                                    )}
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        ) : (
            <div className="h-full flex flex-col items-center justify-center opacity-20 grayscale py-40">
                <span className="text-9xl mb-8 text-slate-300">📜</span>
                <p className="font-black uppercase tracking-[0.5em] text-sm text-slate-500">No Citations Recorded</p>
            </div>
        )}
      </div>

      <footer className="p-6 bg-slate-50 border-t flex justify-between items-center text-[9px] font-black text-slate-400 uppercase tracking-widest">
           <p>Certified Compliance Ledger • v11.46</p>
           <p>Authorized Personnel Only</p>
      </footer>
    </div>
  );
};

export default CitationLedger;
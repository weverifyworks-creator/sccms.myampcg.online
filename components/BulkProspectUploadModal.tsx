import React, { useState } from 'react';
import { WorkflowItem } from '../types';

interface BulkProspectUploadModalProps {
  onClose: () => void;
  onUpload: (items: WorkflowItem[]) => void;
}

const BulkProspectUploadModal: React.FC<BulkProspectUploadModalProps> = ({ onClose, onUpload }) => {
  const [data, setData] = useState('');

  const handleProcess = () => {
    if (!data.trim()) return;

    const lines = data.split('\n').filter(line => line.trim().length > 0);
    const newItems: WorkflowItem[] = lines.map((line, index) => {
      // Basic heuristic: if it contains an @ it might be an email, otherwise we just use the line as the name
      return {
        id: 'prospect_' + Date.now() + '_' + index,
        title: 'Prospect: ' + line.trim().substring(0, 50),
        type: 'Imported Task',
        submissionDate: new Date().toISOString(),
        status: 'New',
        notes: [{
          timestamp: new Date().toISOString(),
          authorName: 'System',
          note: 'Bulk imported prospect: ' + line.trim()
        }]
      };
    });

    onUpload(newItems);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in-fast">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col">
        <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
          <div>
             <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Bulk Add Prospects</h2>
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Paste emails or names below</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors">&times;</button>
        </div>
        <div className="p-8">
           <textarea
             className="w-full h-64 p-4 bg-slate-50 border rounded-2xl resize-none focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all text-sm font-mono"
             placeholder="john.doe@example.com&#10;jane.smith@example.com"
             value={data}
             onChange={e => setData(e.target.value)}
           />
        </div>
        <div className="p-8 bg-slate-50 border-t flex justify-end gap-4">
           <button onClick={onClose} className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-colors">Cancel</button>
           <button 
             onClick={handleProcess} 
             disabled={!data.trim()}
             className="px-8 py-3 bg-indigo-600 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
           >
             Import Prospects
           </button>
        </div>
      </div>
    </div>
  );
};

export default BulkProspectUploadModal;

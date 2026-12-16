import React, { useState } from 'react';
import { User } from '../types';

interface SystemNotesViewProps {
  currentUser: User;
  notes: string;
  onNotesChange: (notes: string) => void;
  onClose: () => void;
}

const SystemNotesView: React.FC<SystemNotesViewProps> = ({ currentUser, notes, onNotesChange, onClose }) => {
  const [newNote, setNewNote] = useState('');

  const handleSaveNote = (shouldClose: boolean = false) => {
    if (!newNote.trim()) {
        if (shouldClose) onClose();
        return;
    }

    const timestamp = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(',', '');

    const stamp = `[${timestamp} - ${currentUser.empId}]`;
    const newEntry = `${stamp}\n${newNote.trim()}\n\n---\n\n`;

    onNotesChange(newEntry + notes);
    setNewNote('');
    
    if (shouldClose) {
        onClose();
    }
  };

  return (
    <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden border-t-[14px] border-indigo-600 animate-fade-in-fast max-h-[90vh] overflow-y-auto">
        <header className="p-8 border-b flex justify-between items-center bg-white flex-shrink-0 z-10">
            <div className="flex items-center gap-5">
                <div className="bg-indigo-600 text-white p-3 rounded-2xl font-black text-xl shadow-lg">NOTES</div>
                <div>
                    <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">System Notes Ledger</h1>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Consolidated Organization Scratchpad & Record Archive</p>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-5xl font-thin transition-colors leading-none">&times;</button>
            </div>
        </header>

        <div className="flex-1 overflow-hidden grid grid-cols-1 xl:grid-cols-3 gap-0 bg-slate-50">
            {/* Input Panel */}
            <div className="xl:col-span-1 flex flex-col border-r border-slate-200 bg-white">
                <div className="p-8 flex-1 flex flex-col">
                    <h3 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.3em] mb-4 border-b pb-2">Create New Entry</h3>
                    <textarea 
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Log a technical note, client interaction, or system reminder..."
                        className="w-full flex-1 p-6 bg-slate-50 border border-slate-200 rounded-[2rem] font-medium text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none shadow-inner text-sm leading-relaxed"
                    />
                    <div className="grid grid-cols-1 gap-3 mt-6">
                        <button 
                            onClick={() => handleSaveNote(false)}
                            disabled={!newNote.trim()}
                            className="w-full py-4 bg-slate-100 text-slate-600 font-black rounded-2xl border border-slate-200 hover:bg-slate-200 active:scale-95 disabled:opacity-30 disabled:text-slate-400 transition-all uppercase tracking-[0.2em] text-[10px]"
                        >
                            Commit to Archive
                        </button>
                        <button 
                            onClick={() => handleSaveNote(true)}
                            className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-900/20 hover:bg-indigo-700 active:scale-95 disabled:bg-slate-300 disabled:text-slate-400 transition-all uppercase tracking-[0.2em] text-xs"
                        >
                            {newNote.trim() ? 'Commit & Close Ledger' : 'Close Ledger'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Archive Panel */}
            <div className="xl:col-span-2 flex flex-col">
                <div className="p-8 flex-1 flex flex-col overflow-hidden">
                    <div className="flex justify-between items-center mb-4 border-b border-slate-200 pb-2">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Historical Archive</h3>
                        <span className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">Chronological Descending</span>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl border border-slate-800">
                        {notes ? (
                            <pre className="whitespace-pre-wrap font-mono text-[11px] text-emerald-400 leading-relaxed">
                                {notes}
                            </pre>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center opacity-10 grayscale invert">
                                <span className="text-9xl">📝</span>
                                <p className="font-black uppercase tracking-[0.4em] text-sm mt-4">Ledger Empty</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
        
        <footer className="p-4 bg-slate-900 text-center border-t border-white/5">
            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-[0.5em]">AMPCAP INTEGRATED NOTE PERSISTENCE • SECURE ENVIRONMENT • v11.46</p>
        </footer>
    </div>
  );
};

export default SystemNotesView;
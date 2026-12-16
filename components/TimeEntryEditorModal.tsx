
import React, { useState } from 'react';
import { TimeClockEntry, User } from '../types';

interface TimeEntryEditorModalProps {
  user: User;
  targetDate: string;
  entries: TimeClockEntry[];
  onSave: (updatedEntries: TimeClockEntry[]) => void;
  onClose: () => void;
}

const TimeEntryEditorModal: React.FC<TimeEntryEditorModalProps> = ({ user, targetDate, entries, onSave, onClose }) => {
  const [localEntries, setLocalEntries] = useState<TimeClockEntry[]>([...entries]);
  const [entryMode, setEntryMode] = useState<'session' | 'hours'>(entries.length === 0 ? 'hours' : 'session');
  const [manualHours, setManualHours] = useState('8.0');

  const handleUpdateEntry = (id: string, field: 'timeIn' | 'timeOut', value: string) => {
    setLocalEntries(prev => prev.map(e => {
      if (e.id === id) {
        const dateObj = new Date(value);
        if (isNaN(dateObj.getTime())) return e;
        return { ...e, [field]: dateObj.toISOString(), isOverride: true, overrideBy: 'Supervisor', isManualTenure: false };
      }
      return e;
    }));
  };

  const handleAddDirectHours = (specificAmount?: number) => {
    const hours = specificAmount || parseFloat(manualHours);
    if (isNaN(hours) || hours <= 0) return;

    const [y, m, d] = targetDate.split('-').map(Number);
    const start = new Date(y, m-1, d, 9, 0, 0);
    const end = new Date(start.getTime() + (hours * 60 * 60 * 1000));
    
    const newEntry: TimeClockEntry = {
        id: `tc-hours-${Date.now()}-${Math.random()}`,
        userId: user.id,
        date: targetDate,
        timeIn: start.toISOString(),
        timeOut: end.toISOString(),
        isOverride: true,
        overrideBy: 'Supervisor',
        status: 'Approved',
        isManualTenure: true,
        manualDuration: hours
    };
    setLocalEntries([...localEntries, newEntry]);
    setManualHours('8.0');
  };

  const addStandardShift = () => {
    const [y, m, d] = targetDate.split('-').map(Number);
    const start = new Date(y, m-1, d, 9, 0, 0).toISOString();
    const end = new Date(y, m-1, d, 17, 0, 0).toISOString();
    
    const newEntry: TimeClockEntry = {
        id: `tc-man-${Date.now()}-${Math.random()}`,
        userId: user.id,
        date: targetDate,
        timeIn: start,
        timeOut: end,
        isOverride: true,
        overrideBy: 'Supervisor',
        status: 'Approved',
        isManualTenure: false
    };
    setLocalEntries([...localEntries, newEntry]);
  };

  const toLocalISO = (iso?: string | null) => {
    if (!iso) return '';
    const date = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const handleCommitSave = () => {
    // Technical verification of entries before passing to parent
    const sanitizedEntries = localEntries.map(e => ({
        ...e,
        status: 'Approved' as const,
        isOverride: true,
        overrideBy: 'Supervisor'
    }));
    onSave(sanitizedEntries);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 flex items-center justify-center z-[3000] p-4 backdrop-blur-md">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl flex flex-col border-t-8 border-indigo-600 overflow-hidden animate-fade-in-fast max-h-[90vh] overflow-y-auto">
        <header className="p-8 border-b flex justify-between items-center bg-slate-50">
          <div>
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Adjust Tenure: {new Date(targetDate).toLocaleDateString()}</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Agent: {user.name} ({user.empId})</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 text-3xl font-light">&times;</button>
        </header>

        <div className="flex-1 p-8 space-y-6 overflow-y-auto custom-scrollbar">
          <div className="flex bg-slate-100 p-1 rounded-2xl">
            <button 
              onClick={() => setEntryMode('session')}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${entryMode === 'session' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Session Logs (In/Out)
            </button>
            <button 
              onClick={() => setEntryMode('hours')}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${entryMode === 'hours' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Manual Tenure (Direct)
            </button>
          </div>

          {entryMode === 'hours' ? (
             <div className="bg-indigo-50 p-8 rounded-[2rem] border border-indigo-100 space-y-4">
                <div className="flex justify-between items-end">
                    <div>
                        <h4 className="text-[10px] font-black text-indigo-900 uppercase tracking-widest mb-2">Direct Hour Allocation</h4>
                        <div className="flex items-center gap-3">
                            <input 
                                type="number" 
                                step="0.1" 
                                value={manualHours} 
                                onChange={e => setManualHours(e.target.value)}
                                className="w-32 p-4 bg-white border border-indigo-200 rounded-2xl text-2xl font-black text-indigo-700 outline-none"
                            />
                            <span className="text-lg font-black text-indigo-400">Decimal Hrs</span>
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <button onClick={() => handleAddDirectHours(8)} className="py-2 px-6 bg-slate-800 text-white font-black rounded-xl text-[9px] uppercase tracking-widest shadow-md active:scale-95 transition-all">Quick 8.0h</button>
                        <button onClick={() => handleAddDirectHours()} className="py-4 px-8 bg-indigo-600 text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all">Apply Tenure</button>
                    </div>
                </div>
             </div>
          ) : (
            <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100 flex justify-between items-center shadow-inner">
                <div>
                    <p className="text-[10px] font-black text-indigo-900 uppercase tracking-widest">Session Logic Shortcut</p>
                    <p className="text-xs text-indigo-700 font-medium italic">Log a standard 9AM - 5PM operational session.</p>
                </div>
                <button onClick={addStandardShift} className="py-2 px-6 bg-indigo-600 text-white font-black rounded-xl text-[10px] uppercase tracking-widest shadow-md active:scale-95 transition-all">Add 8.0h Shift</button>
            </div>
          )}

          <div className="space-y-4 pt-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b pb-2">Day Log History</h4>
              {localEntries.length > 0 ? localEntries.map(entry => (
                <div key={entry.id} className="p-5 bg-slate-50 border rounded-2xl relative group border-slate-200">
                  {entry.isManualTenure ? (
                    <div className="flex justify-between items-center">
                        <div>
                            <p className="text-[8px] font-black text-amber-600 uppercase tracking-widest mb-1">Manual Tenure Record</p>
                            <p className="text-2xl font-black text-slate-800">{entry.manualDuration?.toFixed(2)} <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Hrs</span></p>
                        </div>
                        <div className="text-right">
                             <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Reference Start</p>
                             <p className="text-xs font-bold text-slate-600 font-mono">{new Date(entry.timeIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Session In</label>
                        <input type="datetime-local" value={toLocalISO(entry.timeIn)} onChange={(e) => handleUpdateEntry(entry.id, 'timeIn', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-xs font-bold font-mono outline-none focus:ring-2 focus:ring-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Session Out</label>
                        <input type="datetime-local" value={toLocalISO(entry.timeOut)} onChange={(e) => handleUpdateEntry(entry.id, 'timeOut', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-xs font-bold font-mono outline-none focus:ring-2 focus:ring-indigo-500" />
                      </div>
                    </div>
                  )}
                  <button onClick={() => setLocalEntries(localEntries.filter(le => le.id !== entry.id))} className="absolute -top-2 -right-2 w-7 h-7 bg-rose-600 text-white rounded-full flex items-center justify-center text-sm shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">&times;</button>
                </div>
              )) : <p className="text-center py-10 text-slate-300 font-bold uppercase tracking-widest text-[10px]">No activity captured.</p>}
          </div>
        </div>

        <footer className="p-8 bg-slate-50 border-t flex justify-end gap-4">
          <button onClick={onClose} className="py-4 px-8 bg-slate-100 text-slate-600 font-black rounded-xl uppercase tracking-widest text-xs">Cancel</button>
          <button onClick={handleCommitSave} className="py-4 px-12 bg-indigo-600 text-white font-black rounded-xl shadow-xl hover:bg-indigo-700 uppercase tracking-widest text-xs">Update Daily Record</button>
        </footer>
      </div>
    </div>
  );
};

export default TimeEntryEditorModal;

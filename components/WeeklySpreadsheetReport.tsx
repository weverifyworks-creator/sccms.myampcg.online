import React, { useMemo, useState } from 'react';
import { TimeClockEntry, User } from '../types';
import TimeEntryEditorModal from './TimeEntryEditorModal';

interface WeeklySpreadsheetReportProps {
  onClose: () => void;
  timeEntries: TimeClockEntry[];
  users: User[];
  currentSystemDate?: string;
  onUpdateTimeClockEntries?: (updatedEntries: TimeClockEntry[]) => void;
  onPreviewStub?: (user: User) => void;
}

const WeeklySpreadsheetReport: React.FC<WeeklySpreadsheetReportProps> = ({ 
  onClose, 
  timeEntries, 
  users, 
  currentSystemDate,
  onUpdateTimeClockEntries,
  onPreviewStub
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(currentSystemDate || new Date().toISOString().split('T')[0]);
  
  const [editorState, setEditorState] = useState<{
    user: User;
    date: string;
    entries: TimeClockEntry[];
  } | null>(null);

  const { spreadsheetData, totals, weekDays } = useMemo(() => {
    // Treat selectedDate as "today" or the reference point
    const today = new Date(selectedDate + 'T12:00:00Z');
    const dayOfWeek = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - dayOfWeek);
    startOfWeek.setHours(0,0,0,0);

    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return d.toISOString().split('T')[0];
    });

    const data = users.map(user => {
      const userEntries = timeEntries.filter(e => e.userId === user.id);
      const dailyHours = weekDays.map(date => {
        const dayEntries = userEntries.filter(e => e.date === date);
        const totalMs = dayEntries.reduce((acc, e) => {
          if (e.isManualTenure && e.manualDuration) {
            return acc + (e.manualDuration * 60 * 60 * 1000);
          }
          if (e.timeOut) {
            return acc + (new Date(e.timeOut).getTime() - new Date(e.timeIn).getTime());
          }
          return acc;
        }, 0);
        return totalMs / (1000 * 60 * 60); // Convert to hours
      });

      const totalHours = dailyHours.reduce((acc, h) => acc + h, 0);
      return {
        user,
        dailyHours,
        totalHours
      };
    });

    const dayTotals = weekDays.map((_, i) => {
      return data.reduce((acc, row) => acc + row.dailyHours[i], 0);
    });

    const grandTotal = dayTotals.reduce((acc, t) => acc + t, 0);

    return { spreadsheetData: data, totals: { dayTotals, grandTotal }, weekDays };
  }, [timeEntries, users, selectedDate]);

  const weekDaysLabels = useMemo(() => {
    const today = new Date(selectedDate + 'T12:00:00Z');
    const dayOfWeek = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - dayOfWeek);
    
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
    });
  }, [selectedDate]);

  const handleOpenEditor = (user: User, date: string) => {
    const entries = timeEntries.filter(e => e.userId === user.id && e.date === date);
    setEditorState({ user, date, entries });
  };

  const handleSaveEditor = (updatedEntries: TimeClockEntry[]) => {
    if (!editorState || !onUpdateTimeClockEntries) return;
    const { user, date } = editorState;
    const otherEntries = timeEntries.filter(e => !(e.userId === user.id && e.date === date));
    onUpdateTimeClockEntries([...otherEntries, ...updatedEntries]);
    setEditorState(null);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl border-t-8 border-indigo-600 max-h-[90vh] flex flex-col overflow-hidden relative">
      <header className="p-6 border-b flex justify-between items-center bg-slate-50">
        <div>
            <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Weekly Labor Spreadsheet</h1>
            <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-widest mt-1">Personnel Tenure Audit & Totals</p>
        </div>
        <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Review Date Range:</label>
                <input 
                    type="date" 
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                    title="Select a system date to review that week's labor spreadsheet"
                />
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-red-500 text-3xl font-light">&times;</button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <table className="w-full border-collapse min-w-[800px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border p-3 text-left text-xs font-black uppercase tracking-widest text-slate-600">Employee</th>
              {weekDaysLabels.map((label, i) => (
                <th key={i} className="border p-3 text-center text-xs font-black uppercase tracking-widest text-slate-600">{label}</th>
              ))}
              <th className="border p-3 text-center text-xs font-black uppercase tracking-widest text-indigo-600 bg-indigo-50">Total</th>
            </tr>
          </thead>
          <tbody>
            {spreadsheetData.map((row, i) => (
              <tr key={i} className="hover:bg-slate-50 transition-colors">
                <td className="border p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-black text-slate-600">
                      {row.user.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-black text-slate-800 uppercase">{row.user.name}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase">{row.user.empId}</p>
                    </div>
                    {onPreviewStub && (
                      <button
                        onClick={() => onPreviewStub(row.user)}
                        className="p-1.5 bg-indigo-50 text-indigo-600 rounded hover:bg-indigo-100 transition-colors ml-auto flex-shrink-0"
                        title="Preview Statement"
                      >
                        📄
                      </button>
                    )}
                  </div>
                </td>
                {row.dailyHours.map((hours, j) => (
                  <td key={j} className="border p-1 text-center font-mono text-xs font-bold text-slate-600">
                    {hours > 0 ? (
                      <button
                        onClick={() => handleOpenEditor(row.user, weekDays[j])}
                        className="w-full h-full py-2 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer text-center font-bold"
                        title="Click to edit/update hours"
                      >
                        {hours.toFixed(2)}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleOpenEditor(row.user, weekDays[j])}
                        className="w-full h-full py-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 hover:font-black rounded-lg transition-colors cursor-pointer text-center font-bold"
                        title="Click to enter manual hours"
                      >
                        (-)
                      </button>
                    )}
                  </td>
                ))}
                <td className="border p-3 text-center font-mono text-xs font-black text-indigo-700 bg-indigo-50/50">
                  {row.totalHours.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-900 text-white">
              <td className="border border-slate-700 p-3 text-xs font-black uppercase tracking-widest">Daily Totals</td>
              {totals.dayTotals.map((total, i) => (
                <td key={i} className="border border-slate-700 p-3 text-center font-mono text-xs font-black">
                  {total.toFixed(2)}
                </td>
              ))}
              <td className="border border-slate-700 p-3 text-center font-mono text-sm font-black bg-indigo-600">
                {totals.grandTotal.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <footer className="p-6 bg-slate-50 border-t flex justify-between items-center">
        <div className="flex items-center gap-4">
            <div className="px-4 py-2 bg-white border rounded-lg shadow-sm">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Weekly Hours</p>
                <p className="text-xl font-black text-indigo-600 leading-none mt-1">{totals.grandTotal.toFixed(2)}</p>
            </div>
        </div>
        <div className="flex gap-3">
            <button onClick={onClose} className="px-6 py-2 bg-slate-200 text-slate-700 rounded-lg font-black uppercase tracking-widest text-[10px] hover:bg-slate-300 transition-all">Close</button>
            <button className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-black uppercase tracking-widest text-[10px] hover:bg-indigo-700 shadow-lg shadow-indigo-900/20 transition-all active:scale-95">Export CSV</button>
        </div>
      </footer>

      {editorState && (
        <TimeEntryEditorModal
          user={editorState.user}
          targetDate={editorState.date}
          entries={editorState.entries}
          onSave={handleSaveEditor}
          onClose={() => setEditorState(null)}
        />
      )}
    </div>
  );
};

export default WeeklySpreadsheetReport;

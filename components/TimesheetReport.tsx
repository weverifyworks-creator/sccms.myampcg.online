
import React, { useMemo } from 'react';
import { TimeClockEntry } from '../types';

interface TimesheetReportProps {
  onClose: () => void;
  timeEntries: TimeClockEntry[];
}

const formatDuration = (milliseconds: number): string => {
    if (milliseconds < 0) milliseconds = 0;
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m`;
};

const TimesheetReport: React.FC<TimesheetReportProps> = ({ onClose, timeEntries }) => {
  const { entriesByDay, weeklyTotal } = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);
    
    const weekEntries = timeEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate >= startOfWeek && entryDate <= endOfWeek;
    });

    const entriesByDay = weekEntries.reduce((acc, entry) => {
      const day = new Date(entry.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
      if (!acc[day]) {
        acc[day] = [];
      }
      acc[day].push(entry);
      return acc;
    }, {} as Record<string, TimeClockEntry[]>);

    let weeklyTotalMs = 0;
    (Object.values(entriesByDay) as TimeClockEntry[][]).forEach(dayEntries => {
        dayEntries.forEach(entry => {
            if(entry.timeOut) {
                weeklyTotalMs += new Date(entry.timeOut).getTime() - new Date(entry.timeIn).getTime();
            }
        });
    });

    return { entriesByDay, weeklyTotal: formatDuration(weeklyTotalMs) };

  }, [timeEntries]);

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-purple-600 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">My Weekly Timesheet</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      <div className="p-4 bg-gray-100 text-center">
        <h2 className="text-lg font-semibold text-gray-700">Total for this Week</h2>
        <p className="text-3xl font-bold text-purple-600">{weeklyTotal}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {Object.keys(entriesByDay).length > 0 ? Object.entries(entriesByDay).map(([day, entries]: [string, TimeClockEntry[]]) => {
          const dailyTotalMs = entries.reduce((acc, entry) => {
            return entry.timeOut ? acc + (new Date(entry.timeOut).getTime() - new Date(entry.timeIn).getTime()) : acc;
          }, 0);

          return (
            <div key={day}>
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mb-3 flex justify-between">
                <span>{day}</span>
                <span className="text-purple-700">{formatDuration(dailyTotalMs)}</span>
              </h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="p-2">Time In</th>
                    <th className="p-2">Time Out</th>
                    <th className="p-2 text-right">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map(entry => {
                    const durationMs = entry.timeOut ? new Date(entry.timeOut).getTime() - new Date(entry.timeIn).getTime() : 0;
                    return (
                      <tr key={entry.id} className="border-b">
                        <td className="p-2">{new Date(entry.timeIn).toLocaleTimeString()}</td>
                        <td className="p-2">{entry.timeOut ? new Date(entry.timeOut).toLocaleTimeString() : <span className="text-red-500 font-semibold">Clocked In</span>}</td>
                        <td className="p-2 text-right font-mono">{formatDuration(durationMs)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        }) : (
          <p className="text-center text-gray-500 py-16">No time entries recorded for this week.</p>
        )}
      </div>
    </div>
  );
};

export default TimesheetReport;
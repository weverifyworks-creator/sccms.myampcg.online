import React from 'react';
import { TimeClockEntry } from '../types';

interface TimeClockWidgetProps {
  timeEntries: TimeClockEntry[];
  onClockIn: () => void;
  onClockOut: () => void;
}

const TimeClockWidget: React.FC<TimeClockWidgetProps> = ({ timeEntries, onClockIn, onClockOut }) => {
  const openEntry = timeEntries.find(entry => entry.timeOut === null);

  if (openEntry) {
    const clockInTime = new Date(openEntry.timeIn);
    const now = new Date();
    const elapsedMinutes = (now.getTime() - clockInTime.getTime()) / 60000;
    
    // Use the entry date to set the start of the day to handle overnight shifts correctly
    const startOfDay = new Date(openEntry.date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const totalMinutesInDay = 24 * 60;
    const minutesFromStartOfDayToClockIn = (clockInTime.getTime() - startOfDay.getTime()) / 60000;

    const startPercent = (minutesFromStartOfDayToClockIn / totalMinutesInDay) * 100;
    const durationPercent = (elapsedMinutes / totalMinutesInDay) * 100;

    return (
      <div className="w-full p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex justify-between items-center mb-2">
          <div>
            <span className="font-semibold text-gray-700">Clocked In at:</span>
            <span className="ml-2 font-bold font-mono text-blue-800">{clockInTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <button onClick={onClockOut} className="px-4 py-2 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 text-sm">Clock Out</button>
        </div>
        <div title="24-Hour Shift Visualizer" className="w-full h-4 bg-gray-200 rounded-full overflow-hidden relative">
          <div className="absolute h-full bg-blue-500" style={{ left: `${startPercent}%`, width: `${durationPercent}%` }}></div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-3 bg-gray-100 border border-gray-300 rounded-lg text-center">
      <p className="font-semibold text-gray-600 mb-2">You are currently clocked out.</p>
      <button onClick={onClockIn} className="w-full px-4 py-2 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600">Clock In</button>
    </div>
  );
};

export default TimeClockWidget;
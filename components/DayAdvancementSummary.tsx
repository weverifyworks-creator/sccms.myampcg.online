import React from 'react';
import { DayAdvancementLog } from '../types';

interface DayAdvancementSummaryProps {
  onClose: () => void;
  logs: DayAdvancementLog[];
}

const DayAdvancementSummary: React.FC<DayAdvancementSummaryProps> = ({ onClose, logs }) => {
  return (
    <div style={{ width: '800px', height: '70vh' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">System Date Advancement History</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <table className="w-full text-sm text-left text-gray-700 border-collapse">
          <thead className="text-xs text-gray-800 uppercase bg-gray-100">
            <tr>
              <th className="px-4 py-3 border border-gray-300">Timestamp</th>
              <th className="px-4 py-3 border border-gray-300">Administrator</th>
              <th className="px-4 py-3 border border-gray-300">Previous Date</th>
              <th className="px-4 py-3 border border-gray-300">New Date</th>
              <th className="px-4 py-3 border border-gray-300">Notes</th>
            </tr>
          </thead>
          <tbody>
            {logs.length > 0 ? (
              [...logs].reverse().map(log => (
                <tr key={log.id} className="bg-white even:bg-gray-50">
                  <td className="px-4 py-2 border border-gray-300 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-2 border border-gray-300 font-medium">{log.adminName}</td>
                  <td className="px-4 py-2 border border-gray-300">{log.previousDate}</td>
                  <td className="px-4 py-2 border border-gray-300 font-semibold">{log.newDate}</td>
                  <td className="px-4 py-2 border border-gray-300 text-xs italic">
                    {log.overrideReason ? (
                      <span className="text-red-600" title={log.overrideReason}>Manual Override</span>
                    ) : (
                      <span className="text-green-600">Standard Advancement</span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="text-center text-gray-500 py-8 border border-gray-300">
                  No advancement history found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4 flex-shrink-0">
        <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
      </footer>
    </div>
  );
};

export default DayAdvancementSummary;
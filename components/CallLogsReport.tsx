import React from 'react';
import { CallLog } from '../types';

interface CallLogsReportProps {
  onClose: () => void;
  callLogs: CallLog[];
}

const CallLogsReport: React.FC<CallLogsReportProps> = ({ onClose, callLogs }) => {
  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-4xl w-full border-t-8 border-blue-600 overflow-y-auto max-h-[90vh] relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <header className="text-center mb-6">
        <h1 className="text-3xl md:text-4xl font-extrabold text-gray-800">Call Log Report</h1>
        <p className="text-gray-700 mt-2">A record of all completed calls.</p>
      </header>

      <div className="space-y-4">
        {callLogs.length > 0 ? (
          callLogs.map((log, index) => (
            <div key={index} className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{log.callerName}</h3>
                  <p className="text-sm text-gray-700">{log.callerNumber}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{new Date(log.timestamp).toLocaleString()}</p>
                  <p className="text-gray-700">Duration: {log.duration}</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 italic mt-2">Reason: {log.callReason}</p>
              <div className="mt-3 pt-3 border-t">
                <h4 className="font-semibold text-gray-700">Agent Notes:</h4>
                <p className="text-sm text-gray-600 whitespace-pre-wrap mt-1">{log.notes}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-center text-gray-600 py-8">No call logs have been recorded yet.</p>
        )}
      </div>
    </div>
  );
};

export default CallLogsReport;
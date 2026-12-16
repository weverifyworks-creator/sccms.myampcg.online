import React, { useState } from 'react';
import { QuickLogEntry, User } from '../types';

interface QuickLogReportProps {
  onClose: () => void;
  logs: QuickLogEntry[];
  onClearLogs: () => void;
  currentUser: User;
}

const QuickLogReport: React.FC<QuickLogReportProps> = ({ onClose, logs, onClearLogs, currentUser }) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('quick-log-printable');
    
    if (input) {
      try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`quick-log-report-${new Date().toISOString().split('T')[0]}.pdf`);
      } catch (error) {
        console.error("Error generating PDF:", error);
        alert("Could not generate PDF.");
      } finally {
        setIsGenerating(false);
      }
    } else {
        setIsGenerating(false);
    }
  };

  const handleClear = () => {
    if (window.confirm("Are you sure you want to clear all quick log entries? This action cannot be undone.")) {
        onClearLogs();
    }
  };

  return (
    <div style={{ width: '80vw', height: '90vh', maxWidth: '1200px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0 print-hide">
        <h1 className="text-2xl font-bold text-gray-800">Quick Log Report</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <div className="flex-1 overflow-y-auto">
        <div id="quick-log-printable" className="p-8 bg-white printable-area">
          <header className="text-center mb-6 hidden print:block">
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-72 h-auto mx-auto mb-4" />
            <h1 className="text-3xl font-extrabold text-gray-800">Quick Log Report</h1>
            <p className="text-gray-600 mt-2">Generated on: {new Date().toLocaleString()}</p>
          </header>
          <table className="w-full text-sm text-left text-gray-700 border-collapse">
            {/* FIX: Corrected syntax error and completed the table head */}
            <thead className="text-xs text-gray-800 uppercase bg-gray-100">
              <tr>
                <th className="px-4 py-3 border border-gray-300">Timestamp</th>
                <th className="px-4 py-3 border border-gray-300">User</th>
                <th className="px-4 py-3 border border-gray-300">View</th>
                <th className="px-4 py-3 border border-gray-300">Note</th>
                <th className="px-4 py-3 border border-gray-300">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="bg-white even:bg-gray-50">
                  <td className="px-4 py-2 border border-gray-300 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-2 border border-gray-300 font-medium">{log.userName} ({log.userId})</td>
                  <td className="px-4 py-2 border border-gray-300">{log.currentView}</td>
                  <td className="px-4 py-2 border border-gray-300 whitespace-pre-wrap">{log.note}</td>
                  <td className="px-4 py-2 border border-gray-300 text-xs">
                    <p><strong>Time in View:</strong> {log.timeInView}</p>
                    <p><strong>Open Tasks:</strong> {log.openTasksCount}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && <p className="text-center text-gray-500 py-8">No quick logs found.</p>}
        </div>
      </div>
       <footer className="p-4 bg-gray-50 border-t flex justify-between items-center gap-4 flex-shrink-0 print-hide">
        <div>
            {currentUser.role === 'admin' && (
                <button 
                    onClick={handleClear} 
                    className="py-2 px-6 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700"
                >
                    Clear Logs for New Week
                </button>
            )}
        </div>
        <div className="flex gap-4">
            <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
            <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
                {isGenerating ? 'Generating...' : 'Download as PDF'}
            </button>
        </div>
      </footer>
    </div>
  );
};

export default QuickLogReport;

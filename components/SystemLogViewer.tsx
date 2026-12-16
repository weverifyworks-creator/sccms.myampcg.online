import React, { useState, useMemo } from 'react';
import { SystemLogEntry } from '../types';

interface SystemLogViewerProps {
  onClose: () => void;
  logs: SystemLogEntry[];
}

const SystemLogViewer: React.FC<SystemLogViewerProps> = ({ onClose, logs }) => {
  const [filter, setFilter] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const filteredLogs = useMemo(() => {
    if (!filter.trim()) {
      return logs;
    }
    const lowercasedFilter = filter.toLowerCase();
    return logs.filter(log =>
      log.origin.toLowerCase().includes(lowercasedFilter) ||
      log.category.toLowerCase().includes(lowercasedFilter) ||
      log.details.toLowerCase().includes(lowercasedFilter)
    );
  }, [logs, filter]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('system-log-printable');
    
    if (input) {
      try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`system-log-${new Date().toISOString().split('T')[0]}.pdf`);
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

  return (
    <div style={{ width: '80vw', height: '90vh', maxWidth: '1200px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0 print-hide">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-800">System Functions Log</h1>
        </div>
        <div className="flex-1">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter logs..."
            className="w-full max-w-sm px-4 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>
        <div className="flex-1 text-right">
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto">
        <div id="system-log-printable" className="p-8 bg-white printable-area">
          <header className="text-center mb-6 hidden print:block">
            {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-72 h-auto mx-auto mb-4" />
            <h1 className="text-3xl font-extrabold text-gray-800">System Log Details</h1>
            <p className="text-gray-600 mt-2">Generated on: {new Date().toLocaleString()}</p>
          </header>
          <table className="w-full text-sm text-left text-gray-700 border-collapse">
            <thead className="text-xs text-gray-800 uppercase bg-gray-100">
              <tr>
                <th className="px-4 py-3 border border-gray-300">Timestamp</th>
                <th className="px-4 py-3 border border-gray-300">Origin</th>
                <th className="px-4 py-3 border border-gray-300">Category</th>
                <th className="px-4 py-3 border border-gray-300">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map(log => (
                <tr key={log.id} className="bg-white even:bg-gray-50">
                  <td className="px-4 py-2 border border-gray-300 whitespace-nowrap">{log.timestamp}</td>
                  <td className="px-4 py-2 border border-gray-300 font-medium">{log.origin}</td>
                  <td className="px-4 py-2 border border-gray-300">{log.category}</td>
                  <td className="px-4 py-2 border border-gray-300">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredLogs.length === 0 && <p className="text-center text-gray-600 py-8">No log entries match your filter.</p>}
        </div>
      </div>
      
      <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4 flex-shrink-0 print-hide">
        <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
        <button onClick={handlePrint} className="py-2 px-6 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700">Print</button>
        <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
            {isGenerating ? 'Generating...' : 'Download as PDF'}
        </button>
      </footer>
    </div>
  );
};

export default SystemLogViewer;
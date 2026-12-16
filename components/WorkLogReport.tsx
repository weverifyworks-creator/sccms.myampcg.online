
import React, { useState } from 'react';
import { WorkLog, User } from '../types';

interface WorkLogReportProps {
  onClose: () => void;
  logs: WorkLog[];
  currentUser: User;
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}
  
const ReportView: React.FC<{
    logs: WorkLog[];
    handleEmailReport: () => void;
    handleGeneratePdf: () => Promise<void>;
    isGenerating: boolean;
}> = ({ logs, handleEmailReport, handleGeneratePdf, isGenerating }) => (
    <>
      <div className="flex-1 overflow-y-auto">
        <div id="worklog-report-content" className="p-6 sm:p-8 lg:p-12">
          <header className="text-center mb-6">
            {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-72 h-auto mx-auto mb-4" />
            <h1 className="text-3xl md:text-4xl font-extrabold text-black">Work Log Report</h1>
            <p className="text-black mt-2">A summary of all submitted work logs.</p>
          </header>

          <div className="space-y-4 w-full">
            {logs.length > 0 ? (
              [...logs].reverse().map((log) => (
                <div key={log.id} className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-black font-semibold">{new Date(log.timestamp).toLocaleString()}</p>
                  <h3 className="text-lg font-bold text-black mt-1 whitespace-pre-wrap">Task: {log.task}</h3>
                  <p className="text-md text-black"><strong>Time Spent:</strong> {log.time}</p>
                </div>
              ))
            ) : (
              <p className="text-center text-black py-8">No work logs have been submitted yet.</p>
            )}
          </div>
        </div>
      </div>
      <div className="p-6 bg-gray-50 border-t flex justify-end gap-4">
        <button onClick={handleEmailReport} disabled={isGenerating} className="py-2 px-6 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 disabled:bg-gray-300">
            Email Report
        </button>
        <button onClick={handleGeneratePdf} disabled={isGenerating} className="py-2 px-6 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:bg-green-300">
          {isGenerating ? 'Generating...' : 'Save as PDF'}
        </button>
      </div>
    </>
);

const WorkLogReport: React.FC<WorkLogReportProps> = ({ onClose, logs, currentUser, onComposeWithAttachment }) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const generatePdfBlob = async (): Promise<Blob | null> => {
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('worklog-report-content');
    if (!input) return null;

    try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        return pdf.output('blob');
    } catch (error) {
        console.error("Error generating PDF blob:", error);
        return null;
    }
  };

  const handleGeneratePdf = async () => {
    setIsGenerating(true);
    const pdfBlob = await generatePdfBlob();
    if (pdfBlob) {
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'work-log-report.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    setIsGenerating(false);
  };

  const handleEmailReport = async () => {
    setIsGenerating(true);
    const pdfBlob = await generatePdfBlob();
    if (pdfBlob) {
        onComposeWithAttachment(
            pdfBlob,
            'work-log-report.pdf',
            'Work Log Report',
            'Greetings,\n\nPlease find the attached work log report.\n\nBest regards,',
            ''
        );
    }
    setIsGenerating(false);
  };
  
  return (
    <div style={{ width: '800px', height: '90vh', resize: 'both', overflow: 'hidden' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-green-600 flex flex-col relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold z-10">&times;</button>
        <ReportView 
          logs={logs}
          handleEmailReport={handleEmailReport}
          handleGeneratePdf={handleGeneratePdf}
          isGenerating={isGenerating}
        />
    </div>
  );
};

export default WorkLogReport;
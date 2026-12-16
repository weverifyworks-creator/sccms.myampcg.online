import React, { useState } from 'react';
import { User } from '../types';

interface DirectiveSummaryReportProps {
  onClose: () => void;
  currentUser: User;
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}

const ReportView: React.FC<{
    reportData: any[];
    handleEmailReport: () => void;
    handleGeneratePdf: () => Promise<void>;
    isGenerating: boolean;
}> = ({ reportData, handleEmailReport, handleGeneratePdf, isGenerating }) => (
    <>
      <div className="flex-1 overflow-y-auto">
           <div id="directive-summary-content" className="p-6 sm:p-8 lg:p-12">
              <header className="text-center mb-6">
                  {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
                  <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-96 h-auto mx-auto mb-4" />
                  <h1 className="text-3xl md:text-4xl font-extrabold text-gray-800">Directive Summary Report</h1>
                  <p className="text-gray-600 mt-2">Displaying all documents created in the last 7 days.</p>
              </header>

              <div className="space-y-4 w-full">
                  {reportData.length > 0 ? (
                  reportData.map((data) => (
                      <div key={data.id} className="p-4 bg-gray-50 border rounded-lg">
                      <h3 className="text-lg font-bold text-gray-800">{data.principalName || 'Unnamed Principal'}</h3>
                      <p className="text-sm text-gray-600"><strong>Document ID:</strong> {data.id}</p>
                      <p className="text-sm text-gray-600"><strong>File Name:</strong> {data.fileName}</p>
                      <p className="text-sm text-gray-600"><strong>Created At:</strong> {data.formattedDate}</p>
                      </div>
                  ))
                  ) : (
                  <p className="text-center text-gray-500">No directive documents found for the past week.</p>
                  )}
              </div>
          </div>
      </div>
      <div className="p-6 bg-gray-50 border-t flex justify-end gap-4">
          <button onClick={handleEmailReport} disabled={isGenerating} className="py-2 px-6 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 disabled:bg-gray-300">
              Email Report
          </button>
          <button onClick={handleGeneratePdf} disabled={isGenerating} className="py-2 px-6 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300">
              {isGenerating ? 'Generating...' : 'Save as PDF'}
          </button>
      </div>
    </>
);

const DirectiveSummaryReport: React.FC<DirectiveSummaryReportProps> = ({ onClose, currentUser, onComposeWithAttachment }) => {
  const mockDirectives: any[] = [];

  const reportData = mockDirectives.map(directive => ({
    ...directive,
    formattedDate: directive.timestamp.toLocaleString()
  }));
  
  const [isGenerating, setIsGenerating] = useState(false);

  const generatePdfBlob = async (): Promise<Blob | null> => {
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('directive-summary-content');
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
      a.download = 'directive-summary-report.pdf';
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
            'directive-summary-report.pdf',
            'Directive Summary Report',
            'Greetings,\n\nPlease find the attached directive summary report.\n\nBest regards,',
            ''
        );
    }
    setIsGenerating(false);
  };

  return (
    <div style={{ width: '800px', height: '90vh', resize: 'both', overflow: 'hidden' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-indigo-600 flex flex-col relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold z-10">&times;</button>
        <ReportView 
            reportData={reportData} 
            handleEmailReport={handleEmailReport} 
            handleGeneratePdf={handleGeneratePdf} 
            isGenerating={isGenerating} 
        />
    </div>
  );
};

export default DirectiveSummaryReport;
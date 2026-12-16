
import React, { useState } from 'react';
import { Invoice, WorkLog, User } from '../types';
import { generateReportFromData } from '../services/geminiService';

interface GenerateReportProps {
  onClose: () => void;
  invoices: Invoice[];
  logs: WorkLog[];
  currentUser: User;
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}

const ReportGenerator: React.FC<{
    onClose: () => void;
    report: string;
    setReport: (report: string) => void;
    prompt: string;
    setPrompt: (prompt: string) => void;
    isLoading: boolean;
    error: string;
    handleGenerate: () => Promise<void>;
    handleEmailReport: () => Promise<void>;
    handleGeneratePdf: () => Promise<void>;
    isGeneratingPdf: boolean;
}> = ({ onClose, report, setReport, prompt, setPrompt, isLoading, error, handleGenerate, handleEmailReport, handleGeneratePdf, isGeneratingPdf }) => (
    <>
    <div className="flex justify-between items-center mb-4">
      <h2 className="text-2xl font-bold text-black">Generate Custom Report</h2>
      <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
    </div>
    
    {!report ? (
      <div className="flex-1 flex flex-col">
        <p className="text-black mb-4">
          Describe the report you need based on your invoices and work logs.
          For example: "Summarize overdue invoices" or "Show all work logs related to client Jane Smith".
        </p>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Enter report description..."
          className="w-full flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
          rows={5}
          disabled={isLoading}
        />
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        <button
          onClick={handleGenerate}
          className="mt-4 w-full py-3 px-6 rounded-lg font-bold text-white bg-teal-600 hover:bg-teal-700 transition-colors disabled:bg-teal-300"
          disabled={isLoading}
        >
          {isLoading ? 'Generating...' : 'Generate Report'}
        </button>
      </div>
    ) : (
      <>
        <div id="generated-report-content" className="flex-1 overflow-y-auto mt-4 p-4 bg-gray-50 rounded-lg border">
            <header className="text-center mb-6">
              {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
              <img src="/amp_compliance_cms_logo.png" alt="AMPCG Generated Report Logo" className="w-72 h-auto mx-auto mb-4" />
            </header>
            <h3 className="text-xl font-bold text-black mb-2">Generated Report for: "{prompt}"</h3>
            <pre className="whitespace-pre-wrap font-sans text-black">{report}</pre>
        </div>
        <div className="mt-4 flex justify-end gap-4">
          <button onClick={() => setReport('')} className="py-2 px-6 bg-gray-200 text-black font-semibold rounded-lg hover:bg-gray-300">
              New Report
          </button>
          <button onClick={handleEmailReport} disabled={isGeneratingPdf} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
              Email Report
          </button>
          <button onClick={handleGeneratePdf} disabled={isGeneratingPdf} className="py-2 px-6 bg-teal-600 text-white font-semibold rounded-lg hover:bg-teal-700 disabled:bg-teal-300">
              {isGeneratingPdf ? 'Generating PDF...' : 'Save as PDF'}
          </button>
        </div>
      </>
    )}
  </>
);


const GenerateReport: React.FC<GenerateReportProps> = ({ onClose, invoices, logs, currentUser, onComposeWithAttachment }) => {
  const [prompt, setPrompt] = useState('');
  const [report, setReport] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a description for the report.');
      return;
    }
    setIsLoading(true);
    setError('');
    setReport('');

    try {
      const generatedReport = await generateReportFromData(prompt, invoices, logs);
      setReport(generatedReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const generatePdfBlob = async (): Promise<Blob | null> => {
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('generated-report-content');
    if (!input) return null;

    try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        return pdf.output('blob');
    } catch (error) {
        console.error("Error generating PDF:", error);
        return null;
    }
  };

  const handleGeneratePdf = async () => {
    setIsGeneratingPdf(true);
    const pdfBlob = await generatePdfBlob();
    if (pdfBlob) {
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'custom-report.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    setIsGeneratingPdf(false);
  };

  const handleEmailReport = async () => {
    setIsGeneratingPdf(true);
    const pdfBlob = await generatePdfBlob();
    if (pdfBlob) {
      onComposeWithAttachment(
        pdfBlob,
        'custom-report.pdf',
        `Custom Report: ${prompt}`,
        `Greetings,\n\nPlease find the attached custom report regarding "${prompt}".\n\nBest regards,`,
        ''
      );
    }
    setIsGeneratingPdf(false);
  };
  

  return (
    <div style={{ width: '800px', height: '90vh', resize: 'both', overflow: 'hidden' }} className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 border-t-8 border-teal-600 flex flex-col">
      <ReportGenerator 
          onClose={onClose}
          report={report}
          setReport={setReport}
          prompt={prompt}
          setPrompt={setPrompt}
          isLoading={isLoading}
          error={error}
          handleGenerate={handleGenerate}
          handleEmailReport={handleEmailReport}
          handleGeneratePdf={handleGeneratePdf}
          isGeneratingPdf={isGeneratingPdf}
      />
    </div>
  );
};

export default GenerateReport;
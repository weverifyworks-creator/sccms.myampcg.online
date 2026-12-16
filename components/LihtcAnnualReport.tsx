import React, { useState, useMemo } from 'react';
import { LihtcDocument, LihtcProperty, ManagedFile } from '../types';
import { generateLihtcReport } from '../services/geminiService';

interface LihtcAnnualReportProps {
  onClose: () => void;
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
}

const LihtcAnnualReport: React.FC<LihtcAnnualReportProps> = ({ onClose, documents, properties, files }) => {
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [report, setReport] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const fileMap = useMemo(() => {
    return files.reduce((acc, file) => {
      acc[file.id] = file;
      return acc;
    }, {} as Record<string, ManagedFile>);
  }, [files]);

  const handleGenerateReport = async () => {
    if (!selectedPropertyId) {
      setError('Please select a property.');
      return;
    }
    setIsLoading(true);
    setError('');
    setReport('');

    const property = properties.find(p => p.id === selectedPropertyId);
    if (!property) {
      setError('Selected property not found.');
      setIsLoading(false);
      return;
    }

    const relevantDocs = documents
      .filter(doc => doc.propertyId === selectedPropertyId && new Date(doc.effectiveDate).getFullYear() === selectedYear)
      .map(doc => ({
        ...doc,
        fileName: fileMap[doc.fileId]?.name || 'Unknown File',
      }));

    if (relevantDocs.length === 0) {
      setError(`No documents found for ${property.name} in ${selectedYear}.`);
      setIsLoading(false);
      return;
    }

    try {
      const generatedReport = await generateLihtcReport(property, relevantDocs);
      setReport(generatedReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handlePrint = () => {
    const printableArea = document.getElementById('lihtc-report-content');
    if(printableArea) {
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        document.body.appendChild(iframe);
        if (iframe.contentDocument && iframe.contentWindow) {
            iframe.contentDocument.write('<html><head><title>LIHTC Annual Report</title>');
            iframe.contentDocument.write('<style>body { font-family: sans-serif; } pre { white-space: pre-wrap; font-family: sans-serif; }</style>');
            iframe.contentDocument.write('</head><body>');
            iframe.contentDocument.write(printableArea.innerHTML);
            iframe.contentDocument.write('</body></html>');
            iframe.contentDocument.close();
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
            setTimeout(() => document.body.removeChild(iframe), 2000);
        }
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-green-600 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Generate Annual LIHTC Report</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      {!report ? (
        <div className="p-6 space-y-4">
          <p className="text-gray-600">Select a property and year to generate an AI-powered compliance summary.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <select
              value={selectedPropertyId}
              onChange={e => setSelectedPropertyId(e.target.value)}
              className="w-full p-2 border rounded-md bg-white"
            >
              <option value="">-- Select a Property --</option>
              {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input
              type="number"
              value={selectedYear}
              onChange={e => setSelectedYear(parseInt(e.target.value, 10))}
              className="w-full p-2 border rounded-md"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button onClick={handleGenerateReport} disabled={isLoading || !selectedPropertyId} className="w-full py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-green-300">
            {isLoading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-6">
            <div id="lihtc-report-content">
              <h2 className="text-xl font-bold mb-4">LIHTC Compliance Summary for {properties.find(p => p.id === selectedPropertyId)?.name} - {selectedYear}</h2>
              <pre className="whitespace-pre-wrap font-sans bg-gray-50 p-4 rounded-lg border">{report}</pre>
            </div>
          </div>
          <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4">
            <button onClick={() => setReport('')} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">
              New Report
            </button>
            <button onClick={handlePrint} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">
              Print Report
            </button>
          </footer>
        </>
      )}
    </div>
  );
};

export default LihtcAnnualReport;
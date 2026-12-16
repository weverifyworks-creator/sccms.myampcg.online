import React, { useState, useMemo } from 'react';
import { LihtcDocument, LihtcProperty, ManagedFile, User } from '../types';

interface TicReportProps {
  onClose: () => void;
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
  users: User[];
  onViewTic: (doc: LihtcDocument) => void;
}

const TicReport: React.FC<TicReportProps> = ({ onClose, documents, properties, files, users, onViewTic }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [filter, setFilter] = useState('');

  const fileMap = useMemo(() => files.reduce((map, file) => { map[file.id] = file; return map; }, {} as Record<string, ManagedFile>), [files]);
  const userMap = useMemo(() => users.reduce((map, user) => { map[user.id] = user; return map; }, {} as Record<number, User>), [users]);
  const propertyMap = useMemo(() => properties.reduce((map, prop) => { map[prop.id] = prop; return map; }, {} as Record<string, LihtcProperty>), [properties]);

  const ticDocuments = useMemo(() => {
    return documents
      .filter(doc => doc.documentType === 'TIC')
      .map(doc => ({
        ...doc,
        propertyName: propertyMap[doc.propertyId]?.name || 'N/A',
        fileName: fileMap[doc.fileId]?.name || 'N/A',
        submittedBy: doc.submittedByUserId ? userMap[doc.submittedByUserId]?.name : 'System/Unknown',
      }))
      .filter(doc => 
        doc.propertyName.toLowerCase().includes(filter.toLowerCase()) ||
        (doc.unitId && doc.unitId.toLowerCase().includes(filter.toLowerCase())) ||
        (doc.lastName && doc.lastName.toLowerCase().includes(filter.toLowerCase())) ||
        (doc.submittedBy && doc.submittedBy.toLowerCase().includes(filter.toLowerCase()))
      )
      .sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime());
  }, [documents, filter, propertyMap, fileMap, userMap]);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('tic-report-printable');
    
    if (input) {
      try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`tic-report-${new Date().toISOString().split('T')[0]}.pdf`);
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
    <div style={{ width: '80vw', height: '90vh', maxWidth: '1400px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-blue-800 flex flex-col relative">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0 print-hide">
        <h1 className="text-2xl font-bold text-gray-800">Generated T.I.C. Report</h1>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by property, unit, tenant..."
          className="w-full max-w-sm px-4 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <div className="flex-1 overflow-y-auto">
        <div id="tic-report-printable" className="p-8 bg-white printable-area">
          <header className="text-center mb-6 hidden print:block">
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-80 h-auto mx-auto mb-4" />
            <h1 className="text-3xl font-extrabold text-gray-800">Tenant Income Certification (T.I.C.) Report</h1>
            <p className="text-gray-600 mt-2">Generated on: {new Date().toLocaleString()}</p>
          </header>
          <table className="w-full text-sm text-left text-gray-700 border-collapse">
            <thead className="text-xs text-gray-800 uppercase bg-gray-100">
              <tr>
                <th className="px-4 py-3 border border-gray-300">Effective Date</th>
                <th className="px-4 py-3 border border-gray-300">Property</th>
                <th className="px-4 py-3 border border-gray-300">Unit</th>
                <th className="px-4 py-3 border border-gray-300">Tenant Last Name</th>
                <th className="px-4 py-3 border border-gray-300">Submitted By</th>
                <th className="px-4 py-3 border border-gray-300">File Name</th>
                <th className="px-4 py-3 border border-gray-300 print-hide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {ticDocuments.map(doc => (
                <tr key={doc.id} className="bg-white even:bg-gray-50">
                  <td className="px-4 py-2 border border-gray-300 whitespace-nowrap">{doc.effectiveDate}</td>
                  <td className="px-4 py-2 border border-gray-300 font-medium">{doc.propertyName}</td>
                  <td className="px-4 py-2 border border-gray-300">{doc.unitId}</td>
                  <td className="px-4 py-2 border border-gray-300">{doc.lastName}</td>
                  <td className="px-4 py-2 border border-gray-300">{doc.submittedBy}</td>
                  <td className="px-4 py-2 border border-gray-300">{doc.fileName}</td>
                  <td className="px-4 py-2 border border-gray-300 text-center print-hide">
                    <button
                      onClick={() => onViewTic(doc)}
                      disabled={!doc.formData}
                      className="text-blue-600 hover:underline disabled:text-gray-400"
                      title={!doc.formData ? 'Cannot view: Original form data not found.' : 'View TIC'}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {ticDocuments.length === 0 && <p className="text-center text-gray-600 py-8">No T.I.C. documents found matching your filter.</p>}
        </div>
      </div>
      
      <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4 flex-shrink-0 print-hide">
        <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
            {isGenerating ? 'Generating...' : 'Download as PDF'}
        </button>
      </footer>
    </div>
  );
};

export default TicReport;
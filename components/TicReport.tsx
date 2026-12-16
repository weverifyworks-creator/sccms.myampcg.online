import React, { useState, useMemo } from 'react';
import { LihtcDocument, LihtcProperty, ManagedFile, User, ClientProgramProfile } from '../types';
import { exportAllDataToExcel } from '../utils/excelBackup';
import CompliancePinModal from './CompliancePinModal';

interface TicReportProps {
  onClose: () => void;
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
  users: User[];
  onViewTic: (doc: LihtcDocument) => void;
  clientProfiles?: ClientProgramProfile[];
}

const TicReport: React.FC<TicReportProps> = ({ onClose, documents, properties, files, users, onViewTic, clientProfiles = [] }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [filter, setFilter] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);

  const fileMap = useMemo(() => files.reduce((map, file) => { map[file.id] = file; return map; }, {} as Record<string, ManagedFile>), [files]);
  const userMap = useMemo(() => users.reduce((map, user) => { map[user.id] = user; return map; }, {} as Record<number, User>), [users]);
  const propertyMap = useMemo(() => properties.reduce((map, prop) => { map[prop.id] = prop; return map; }, {} as Record<string, LihtcProperty>), [properties]);

  const ticDocuments = useMemo(() => {
    return documents
      .filter(doc => doc.documentType === 'TIC' || doc.formData)
      .map(doc => ({
        ...doc,
        propertyName: propertyMap[doc.propertyId]?.name || doc.formData?.propertyName || 'N/A',
        fileName: fileMap[doc.fileId]?.name || 'N/A',
        submittedBy: doc.submittedByUserId ? userMap[doc.submittedByUserId]?.name : (doc.submittedByUserName || 'System'),
      }))
      .filter(doc => 
        doc.propertyName.toLowerCase().includes(filter.toLowerCase()) ||
        (doc.unitId && doc.unitId.toLowerCase().includes(filter.toLowerCase())) ||
        (doc.lastName && doc.lastName.toLowerCase().includes(filter.toLowerCase())) ||
        (doc.submittedBy && doc.submittedBy.toLowerCase().includes(filter.toLowerCase())) ||
        (doc.fileName && doc.fileName.toLowerCase().includes(filter.toLowerCase()))
      )
      .sort((a, b) => new Date(b.effectiveDate || b.uploadDate).getTime() - new Date(a.effectiveDate || a.uploadDate).getTime());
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

  const handleExecuteExcelBackup = () => {
    exportAllDataToExcel({
      documents,
      properties,
      files,
      clientProfiles,
      users
    }, 'AMPCG_TIC_Data_Backup');
  };

  return (
    <div style={{ width: '85vw', height: '92vh', maxWidth: '1450px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-blue-800 flex flex-col relative">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0 print-hide">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">📑 Generated T.I.C. Compliance Report & Backup</h1>
          <p className="text-xs text-gray-500">View and audit all Tenant Income Certifications and attached document images.</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter property, unit, tenant..."
            className="w-full max-w-xs px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
          />
          <button 
            onClick={() => setShowPinModal(true)}
            className="px-3.5 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-lg shadow flex items-center gap-1 transition-colors"
            title="PIN Protected Excel Data Export"
          >
            🔒 Backup Excel (.xlsx)
          </button>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto">
        <div id="tic-report-printable" className="p-8 bg-white printable-area">
          <header className="text-center mb-6 hidden print:block">
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-80 h-auto mx-auto mb-4" />
            <h1 className="text-3xl font-extrabold text-gray-800">Tenant Income Certification (T.I.C.) Report</h1>
            <p className="text-gray-600 mt-2">Generated on: {new Date().toLocaleString()}</p>
          </header>
          <table className="w-full text-xs text-left text-gray-700 border-collapse">
            <thead className="text-xs text-gray-800 uppercase bg-gray-100">
              <tr>
                <th className="px-4 py-3 border border-gray-300">Effective Date</th>
                <th className="px-4 py-3 border border-gray-300">Property</th>
                <th className="px-4 py-3 border border-gray-300">Unit</th>
                <th className="px-4 py-3 border border-gray-300">Tenant Last Name</th>
                <th className="px-4 py-3 border border-gray-300">Submitted By</th>
                <th className="px-4 py-3 border border-gray-300">Status</th>
                <th className="px-4 py-3 border border-gray-300">File Name</th>
                <th className="px-4 py-3 border border-gray-300 print-hide text-center">TIC Images & Dossier</th>
              </tr>
            </thead>
            <tbody>
              {ticDocuments.map(doc => (
                <tr key={doc.id} className="bg-white even:bg-gray-50 hover:bg-blue-50/40 transition-colors">
                  <td className="px-4 py-2 border border-gray-300 whitespace-nowrap font-mono">{doc.effectiveDate}</td>
                  <td className="px-4 py-2 border border-gray-300 font-bold text-gray-900">{doc.propertyName}</td>
                  <td className="px-4 py-2 border border-gray-300 font-semibold text-blue-900">{doc.unitId || doc.formData?.unitNumber || 'N/A'}</td>
                  <td className="px-4 py-2 border border-gray-300 font-semibold">{doc.lastName || doc.formData?.householdMembers?.[0]?.lastName || 'N/A'}</td>
                  <td className="px-4 py-2 border border-gray-300">{doc.submittedBy}</td>
                  <td className="px-4 py-2 border border-gray-300">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      doc.status === 'Approved' ? 'bg-green-100 text-green-800 border border-green-300' :
                      doc.status === 'Awaiting Corrections' ? 'bg-orange-100 text-orange-800 border border-orange-300' :
                      'bg-yellow-100 text-yellow-800 border border-yellow-300'
                    }`}>
                      {doc.status || 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-2 border border-gray-300 font-mono text-[11px] text-blue-800">{doc.fileName}</td>
                  <td className="px-4 py-2 border border-gray-300 text-center print-hide">
                    <button
                      onClick={() => onViewTic(doc)}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] rounded shadow transition-colors inline-flex items-center gap-1"
                      title="Open printable TIC document, certification forms, and embedded PDF images"
                    >
                      🖼️ View TIC & PDF Images
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {ticDocuments.length === 0 && <p className="text-center text-gray-600 py-8">No T.I.C. documents found matching your filter.</p>}
        </div>
      </div>
      
      <footer className="p-4 bg-gray-50 border-t flex justify-between items-center flex-shrink-0 print-hide">
        <button 
          onClick={() => setShowPinModal(true)}
          className="py-2 px-5 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-lg shadow flex items-center gap-1.5 transition-colors"
        >
          🔒 Export All TIC Data to Excel Spreadsheet (.xlsx)
        </button>
        <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
            {isGenerating ? 'Generating...' : 'Download Report as PDF'}
        </button>
      </footer>

      {/* PIN Protection Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <CompliancePinModal 
            onClose={() => setShowPinModal(false)}
            onSuccess={() => {
              setShowPinModal(false);
              handleExecuteExcelBackup();
            }}
          />
        </div>
      )}
    </div>
  );
};

export default TicReport;

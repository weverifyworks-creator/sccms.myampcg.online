import React, { useState, useMemo } from 'react';
import { LihtcDocument, LihtcProperty, ManagedFile, Folder, User, ClientProgramProfile, SystemLogEntry } from '../types';
import { BADGE_TONE_CLASSES, ROW_TONE_CLASSES, classifyStatusTone } from '../utils/statusColors';
import { AlertCircle, Bell } from 'lucide-react';
import {
  COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL,
  COMPLIANCE_REVIEW_SPREADSHEET_URL,
  MissingAttachmentNotice,
  findMissingPacketAttachments,
} from '../services/sheetsService';
import ReportErrorsTabPanel from './ReportErrorsTabPanel';

interface ComplianceActionsReportProps {
  onClose: () => void;
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  clientProgramProfiles: ClientProgramProfile[];
  systemLogs: SystemLogEntry[];
  files: ManagedFile[];
  folders: Folder[];
  currentUser: User | null;
  onOpenFile: (fileId: string) => void;
  onUpdateState: <K extends keyof any>(key: K, value: any) => void;
  addNotification: (notification: any) => void;
  logAction: (category: string, details: string) => void;
}

interface ComplianceTransaction {
  id: string;
  date: string;
  type: string;
  propertyName: string;
  unitNumber: string;
  clientFileNumber: string;
  submittedBy: string;
  status: string;
  notes: string;
  fileId?: string;
}

const ComplianceActionsReport: React.FC<ComplianceActionsReportProps> = ({
  onClose,
  documents,
  properties,
  clientProgramProfiles,
  systemLogs,
  files,
  folders,
  currentUser,
  onOpenFile,
  onUpdateState,
  addNotification,
  logAction,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportViewMode, setReportViewMode] = useState<'ledger' | 'worksheet' | 'errors'>('ledger');
  const [propertyFilter, setPropertyFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Build Property Map for quick lookup
  const propertyMap = useMemo(() => {
    return properties.reduce((map, prop) => {
      map[prop.id] = prop.name;
      return map;
    }, {} as Record<string, string>);
  }, [properties]);

  // 2. Client Profile Lookup by unit or lastName
  const getCfNumber = (doc: LihtcDocument) => {
    // Try exact match on Unit and Property first
    let matched = clientProgramProfiles.find(p => 
      p.ticData?.unitNumber === doc.unitId && 
      p.ticData?.propertyId === doc.propertyId
    );
    
    if (!matched && doc.unitId) {
      // Try match on Unit only
      matched = clientProgramProfiles.find(p => p.ticData?.unitNumber === doc.unitId);
    }
    
    if (!matched && doc.lastName) {
      // Try match on Name
      matched = clientProgramProfiles.find(p => 
        p.clientName.toLowerCase().includes(doc.lastName!.toLowerCase())
      );
    }

    return matched?.clientFileNumber || doc.formData?.clientFileNumber || 'N/A';
  };

  const fileIdSet = useMemo(() => new Set(files.map((f) => f.id)), [files]);

  const missingAttachmentAlerts: MissingAttachmentNotice[] = useMemo(() => {
    return findMissingPacketAttachments({
      clientProgramProfiles,
      lihtcDocuments: documents,
      lihtcProperties: properties,
      managedFiles: files,
    } as any);
  }, [documents, files, properties, clientProgramProfiles]);

  // 3. Extract and combine transactions (strictly require an associated packet attachment)
  const transactions = useMemo(() => {
    const list: ComplianceTransaction[] = [];

    documents.forEach(doc => {
      if (!doc.fileId || !fileIdSet.has(doc.fileId)) {
        return;
      }
      const propName = propertyMap[doc.propertyId] || doc.formData?.propertyName || 'Unknown Property';
      const cfNum = getCfNumber(doc);
      
      list.push({
        id: doc.id,
        date: doc.uploadDate || doc.effectiveDate || new Date().toISOString(),
        type: doc.documentType === 'TIC' ? 'TIC Form Generated' : `Doc Uploaded (${doc.documentType})`,
        propertyName: propName,
        unitNumber: doc.unitId || doc.formData?.unitNumber || 'N/A',
        clientFileNumber: cfNum,
        submittedBy: doc.submittedByUserName || 'System',
        status: doc.status || 'Pending Review',
        notes: doc.notes || '',
        fileId: doc.fileId,
      });
    });

    // Sort descending by date
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [documents, fileIdSet, properties, clientProgramProfiles, propertyMap]);

  // 4. Extract unique Months and Properties for Filter dropdowns
  const filterOptions = useMemo(() => {
    const months = new Set<string>();
    const props = new Set<string>();

    transactions.forEach(tx => {
      const d = new Date(tx.date);
      if (!isNaN(d.getTime())) {
        const mY = d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
        months.add(mY);
      }
      if (tx.propertyName && tx.propertyName !== 'Unknown Property') {
        props.add(tx.propertyName);
      }
    });

    return {
      months: Array.from(months),
      properties: Array.from(props),
    };
  }, [transactions]);

  // 5. Apply filters and search
  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      const matchProperty = propertyFilter === 'All' || tx.propertyName === propertyFilter;
      
      const d = new Date(tx.date);
      const mY = !isNaN(d.getTime()) ? d.toLocaleString('en-US', { month: 'long', year: 'numeric' }) : 'Unknown';
      const matchMonth = monthFilter === 'All' || mY === monthFilter;

      const q = searchQuery.toLowerCase();
      const matchSearch = 
        tx.clientFileNumber.toLowerCase().includes(q) ||
        tx.unitNumber.toLowerCase().includes(q) ||
        tx.type.toLowerCase().includes(q) ||
        tx.submittedBy.toLowerCase().includes(q) ||
        tx.notes.toLowerCase().includes(q);

      return matchProperty && matchMonth && matchSearch;
    });
  }, [transactions, propertyFilter, monthFilter, searchQuery]);

  // 6. Group filtered transactions by Month
  const groupedTransactions = useMemo(() => {
    return filteredTransactions.reduce((groups, tx) => {
      const d = new Date(tx.date);
      const monthYear = !isNaN(d.getTime()) ? d.toLocaleString('en-US', { month: 'long', year: 'numeric' }) : 'Other / Unknown';
      if (!groups[monthYear]) {
        groups[monthYear] = [];
      }
      groups[monthYear].push(tx);
      return groups;
    }, {} as Record<string, ComplianceTransaction[]>);
  }, [filteredTransactions]);

  const handlePrint = () => {
    window.print();
  };

  // 7. Save & Upload Report to "Compliance" folder in File Manager
  const handleSaveAndUploadReport = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('compliance-spreadsheet-printable');

    if (!input) {
      alert("Error finding report table.");
      setIsGenerating(false);
      return;
    }

    try {
      // Find or Create 'Compliance' Folder
      let complianceFolder = folders.find(f => f.name === 'Compliance' && f.parentId === null);
      let complianceFolderId = '';

      if (complianceFolder) {
        complianceFolderId = complianceFolder.id;
      } else {
        complianceFolderId = `folder-compliance-${Date.now()}`;
        const newFolder: Folder = {
          id: complianceFolderId,
          name: 'Compliance',
          parentId: null,
        };
        // Add folder using onUpdateState
        onUpdateState('folders', [...folders, newFolder]);
        folders.push(newFolder); // Add locally for immediate next step use
      }

      // Generate PDF
      const canvas = await html2canvas(input, { scale: 1.5, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width, canvas.height] });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      
      const pdfBlob = pdf.output('blob');
      const reader = new FileReader();
      reader.readAsDataURL(pdfBlob);
      reader.onloadend = () => {
        const base64data = reader.result as string;
        const resolvedFileName = `ComplianceActionsReport_${new Date().toISOString().split('T')[0]}.pdf`;

        const newFile: ManagedFile = {
          id: `file-compliance-report-${Date.now()}`,
          name: resolvedFileName,
          type: 'application/pdf',
          size: pdfBlob.size,
          content: base64data,
          parentId: complianceFolderId,
        };

        // Save file to file manager
        onUpdateState('managedFiles', [...files, newFile]);
        
        // Notify user
        addNotification({
          id: `compliance-report-uploaded-${Date.now()}`,
          text: `Compliance Spreadsheet Report saved under the "Compliance" folder in File Manager.`,
          type: 'success',
          link: { action: 'File Manager', text: 'View Files' }
        });

        // Log the action
        logAction('Compliance', `Generated Compliance Actions Spreadsheet Report (${resolvedFileName}) and saved under the "Compliance" folder.`);
        
        // Save PDF to user's computer too for convenience
        pdf.save(resolvedFileName);
        
        alert(`Success! Report generated and uploaded under 'Compliance' folder in the File Manager.`);
      };
    } catch (error) {
      console.error("Error saving/uploading compliance report:", error);
      alert("Failed to save or upload compliance report.");
    } finally {
      setIsGenerating(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    const tone = classifyStatusTone(status);
    return BADGE_TONE_CLASSES[tone];
  };

  return (
    <div style={{ width: '85vw', height: '90vh', maxWidth: '1500px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-indigo-700 flex flex-col relative z-50">
      
      {/* HEADER */}
      <header className="p-4 border-b flex flex-wrap gap-4 justify-between items-center bg-gray-50 flex-shrink-0 print-hide">
        <div className="flex items-center gap-3">
          <span className="text-3xl">📊</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Compliance Actions Spreadsheet Report</h1>
            <p className="text-xs text-gray-500">Secure monthly log of compliance related transactions and submissions.</p>
          </div>
        </div>

        {/* SEARCH, VIEW MODE AND FILTER TOOLS */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-300 bg-white p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setReportViewMode('ledger')}
              className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                reportViewMode === 'ledger'
                  ? 'bg-indigo-700 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Monthly Ledger
            </button>
            <button
              type="button"
              onClick={() => setReportViewMode('worksheet')}
              className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                reportViewMode === 'worksheet'
                  ? 'bg-emerald-700 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Compliance Review Worksheet (gid=0)
            </button>
            <button
              type="button"
              onClick={() => setReportViewMode('errors')}
              aria-label={
                missingAttachmentAlerts.length > 0
                  ? `Errors tab, ${missingAttachmentAlerts.length} attachment errors detected`
                  : 'Errors tab, 0 errors'
              }
              className={`px-3 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                reportViewMode === 'errors'
                  ? 'bg-rose-700 text-white'
                  : missingAttachmentAlerts.length > 0
                  ? 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {missingAttachmentAlerts.length > 0 ? (
                <Bell className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Errors</span>
              <span
                className={`px-1.5 py-0.2 rounded font-mono text-[10px] tabular-nums ${
                  reportViewMode === 'errors'
                    ? 'bg-rose-900 text-white'
                    : missingAttachmentAlerts.length > 0
                    ? 'bg-rose-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                {missingAttachmentAlerts.length}
              </span>
            </button>
          </div>
          {reportViewMode === 'ledger' && (
            <>
              {/* Search Input */}
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cf#, Unit, Type, Notes..."
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-56"
              />

              {/* Month Filter */}
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="All">All Months</option>
                {filterOptions.months.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>

              {/* Property Filter */}
              <select
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="All">All Properties</option>
                {filterOptions.properties.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </>
          )}

          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-3xl font-light leading-none px-2">&times;</button>
        </div>
      </header>
      
      {/* CONTENT AREA */}
      <div className="flex-1 overflow-y-auto">
        {reportViewMode === 'errors' ? (
          <ReportErrorsTabPanel
            items={missingAttachmentAlerts}
            maxHeightClass="max-h-full"
          />
        ) : reportViewMode === 'worksheet' ? (
          <div className="h-full flex flex-col bg-white">
            <div className="px-5 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-300">
                AMP SCCMS — Compliance Review Worksheet (gid=0)
              </span>
              <a
                href={COMPLIANCE_REVIEW_SPREADSHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Open Sheet ↗
              </a>
            </div>
            <iframe
              src={COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL}
              title="AMP SCCMS Compliance Review Worksheet"
              className="w-full flex-1 min-h-[540px] border-0"
            />
          </div>
        ) : (
        <div id="compliance-spreadsheet-printable" className="p-6 sm:p-8 bg-white printable-area">
          
          {/* Print Header */}
          <header className="text-center mb-6 hidden print:block border-b pb-4">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Compliance Actions Spreadsheet Report</h1>
            <p className="text-sm text-gray-600 mt-1">Privacy Filter Enabled • No Personal Client Details Displayed</p>
            <p className="text-xs text-gray-500 mt-2">Generated: {new Date().toLocaleString()}</p>
          </header>

          <div className="flex justify-between items-center mb-4 print-hide">
            <div className="text-sm text-gray-500 font-medium">
              Showing <span className="text-indigo-600 font-bold">{filteredTransactions.length}</span> compliance transactions
            </div>
            <div className="text-xs bg-red-50 text-red-700 px-3 py-1 rounded-full font-bold border border-red-200">
              🔒 Privacy Shield Active: Only Client File Numbers (cf#) displayed
            </div>
          </div>

          {/* TABLE */}
          {Object.keys(groupedTransactions).length === 0 ? (
            <div className="text-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <p className="text-gray-400 text-lg">No compliance transactions match the filters.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {Object.keys(groupedTransactions).sort((a, b) => {
                // Sorting by month year (descending)
                return new Date(b).getTime() - new Date(a).getTime();
              }).map(monthName => (
                <div key={monthName} className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  {/* Monthly Header bar */}
                  <div className="bg-indigo-50 border-b border-gray-200 px-4 py-3 flex justify-between items-center">
                    <h2 className="text-md font-bold text-indigo-900 uppercase tracking-wider">{monthName}</h2>
                    <span className="text-xs font-semibold bg-indigo-200 text-indigo-800 px-2.5 py-0.5 rounded-full">
                      {groupedTransactions[monthName].length} Entries
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-700 border-collapse">
                      <thead className="text-xs text-gray-800 uppercase bg-gray-100 border-b">
                        <tr>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200">Date &amp; Time</th>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200">Action Type</th>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200">Property</th>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200 text-center">Unit</th>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200 text-center text-indigo-700">Client File (cf#)</th>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200">Submitted By</th>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200">Notes / Details</th>
                          <th className="px-4 py-3 font-semibold border-r border-gray-200 text-center">Document</th>
                          <th className="px-4 py-3 font-semibold text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupedTransactions[monthName].map(tx => {
                          const rowTone = classifyStatusTone(tx.status);
                          return (
                          <tr key={tx.id} className={`border-b last:border-b-0 transition-colors ${ROW_TONE_CLASSES[rowTone]}`}>
                            <td className="px-4 py-3 border-r border-gray-200 whitespace-nowrap text-xs font-mono text-gray-500">
                              {new Date(tx.date).toLocaleString('en-US', {
                                month: 'short',
                                day: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="px-4 py-3 border-r border-gray-200 font-semibold text-gray-800">
                              {tx.type}
                            </td>
                            <td className="px-4 py-3 border-r border-gray-200 text-gray-700 text-xs">
                              {tx.propertyName}
                            </td>
                            <td className="px-4 py-3 border-r border-gray-200 text-center font-bold text-gray-800 text-xs">
                              {tx.unitNumber}
                            </td>
                            <td className="px-4 py-3 border-r border-gray-200 text-center font-mono font-bold text-indigo-800 bg-indigo-50/40 text-xs">
                              {tx.clientFileNumber}
                            </td>
                            <td className="px-4 py-3 border-r border-gray-200 text-xs text-gray-600">
                              {tx.submittedBy}
                            </td>
                            <td className="px-4 py-3 border-r border-gray-200 text-xs text-gray-500 max-w-xs truncate" title={tx.notes}>
                              {tx.notes}
                            </td>
                            <td className="px-4 py-3 border-r border-gray-200 text-center print-hide">
                              {tx.fileId ? (
                                <button
                                  onClick={() => onOpenFile(tx.fileId!)}
                                  className="px-2.5 py-1 text-xs bg-indigo-100 text-indigo-700 font-bold rounded-md hover:bg-indigo-200 transition-colors flex items-center gap-1 mx-auto"
                                >
                                  📄 Open Doc
                                </button>
                              ) : (
                                <span className="text-gray-400 text-xs italic">None</span>
                              )}
                            </td>
                            {/* PDF Printable Document Column (Only visible when printing) */}
                            <td className="px-4 py-3 border-r border-gray-200 text-center hidden print:table-cell text-xs font-mono">
                              {tx.fileId ? tx.fileId : '-'}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-block px-2 py-0.5 text-2xs font-bold rounded-full ${getStatusBadgeClass(tx.status)}`}>
                                {tx.status}
                              </span>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        )}
      </div>
      
      {/* FOOTER */}
      <footer className="p-4 bg-gray-100 border-t flex flex-col sm:flex-row justify-between items-center gap-3 flex-shrink-0 print-hide">
        <div className="text-xs text-gray-500">
          This report is protected. Compliance transaction data is audited monthly.
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="py-2 px-6 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition"
          >
            Print Report
          </button>
          
          <button
            onClick={handleSaveAndUploadReport}
            disabled={isGenerating}
            className="py-2 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow disabled:bg-indigo-300 transition flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving &amp; Uploading...
              </>
            ) : (
              'Save & Upload to Compliance Folder'
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};

export default ComplianceActionsReport;

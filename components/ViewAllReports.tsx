import React from 'react';
import { AppState } from '../types';
import { MissingAttachmentNotice } from '../services/sheetsService';
import EmbeddedReportsSpreadsheet from './EmbeddedReportsSpreadsheet';

interface ReportLink {
    name: string;
    description: string;
    action: string;
    baseClass: string;
    textClass: string;
    subtextClass: string;
}

const reportLinks: ReportLink[] = [
    { name: 'Open Invoices', description: 'View all pending and overdue invoices.', action: 'toggleInvoiceReport', baseClass: 'border-indigo-500 hover:bg-indigo-50', textClass: 'text-indigo-700', subtextClass: 'text-indigo-600' },
    { name: 'Work Log Summary', description: 'Review all submitted work logs.', action: 'toggleWorkLogReport', baseClass: 'border-green-500 hover:bg-green-50', textClass: 'text-green-700', subtextClass: 'text-green-600' },
    { name: 'Directive Summary', description: 'See recently created directive documents.', action: 'toggleDirectiveReport', baseClass: 'border-blue-500 hover:bg-blue-50', textClass: 'text-blue-700', subtextClass: 'text-blue-600' },
    { name: 'Weekly Activity Report', description: 'A summary of the week\'s activities.', action: 'toggleWeeklyReport', baseClass: 'border-gray-500 hover:bg-gray-50', textClass: 'text-gray-700', subtextClass: 'text-gray-600' },
];

interface ViewAllReportsProps {
  onClose: () => void;
  onSelectReport: (action: string) => void;
  state?: AppState;
  onOpenFile?: (fileId: string) => void;
  onViewTicByRef?: (refId: string) => void;
  onUpdateComplianceStatus?: (refId: string, newStatus: string) => void;
  onImportPortalData?: (
    patch: Partial<AppState>,
    meta: { summaryText: string; missingAttachmentItems: MissingAttachmentNotice[] }
  ) => void;
  onNotify?: (message: string, type: 'success' | 'info' | 'warning') => void;
  initialView?: 'portal' | 'googleSheet' | 'errors';
}

const ViewAllReports: React.FC<ViewAllReportsProps> = ({
  onClose,
  onSelectReport,
  state,
  onOpenFile,
  onViewTicByRef,
  onUpdateComplianceStatus,
  onImportPortalData,
  onNotify,
  initialView = 'portal',
}) => {
  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-7xl w-full border-t-8 border-gray-800 overflow-y-auto max-h-[92vh] relative space-y-6">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <header className="text-center">
        <h1 className="text-2xl md:text-3xl font-extrabold text-black">Reporting Center &amp; Live Compliance Spreadsheet</h1>
        <p className="text-sm text-gray-600 mt-1">Inspect organized application packets, Red/Yellow/Green compliance stats, and generated attachments directly inside the portal.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {reportLinks.map(link => (
          <button 
            key={link.name} 
            onClick={() => onSelectReport(link.action)} 
            className={`p-4 bg-white border-2 rounded-lg shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between h-full ${link.baseClass}`}
          >
            <div>
              <h2 className={`text-base font-bold ${link.textClass}`}>{link.name}</h2>
              <p className="text-xs text-gray-600 mt-1">{link.description}</p>
            </div>
            <div className={`mt-3 text-xs font-semibold ${link.subtextClass}`}>View Report &rarr;</div>
          </button>
        ))}
      </div>

      {state && (
        <EmbeddedReportsSpreadsheet
          state={state}
          onOpenFile={onOpenFile}
          onViewTicByRef={onViewTicByRef}
          onUpdateComplianceStatus={onUpdateComplianceStatus}
          onImportPortalData={onImportPortalData}
          onNotify={onNotify}
          initialView={initialView}
          compact
        />
      )}
    </div>
  );
};

export default ViewAllReports;
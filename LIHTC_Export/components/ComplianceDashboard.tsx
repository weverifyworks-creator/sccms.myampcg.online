
import React, { useState, useMemo } from 'react';
import { LihtcDocument, LihtcProperty, ManagedFile, User } from '../types';

interface ComplianceDashboardProps {
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
  users: User[];
  onOpenFile: (file: ManagedFile) => void;
  onAction: (action: string) => void;
  onEditTic: (doc: LihtcDocument) => void;
  onViewTic: (doc: LihtcDocument) => void;
  onUpdateDocument: (document: LihtcDocument) => void;
}

const statusStyles = {
    'Pending Review': 'bg-blue-100 text-blue-800',
    'Approved': 'bg-green-100 text-green-800',
    'Awaiting Corrections': 'bg-yellow-100 text-yellow-800',
    'Denied': 'bg-red-100 text-red-800',
};

const rowHighlightStyles: { [key: string]: string } = {
    'pending': '',
    'correction': 'bg-yellow-50',
    'approved': 'bg-green-50',
    'denied': 'bg-red-50',
}

const ComplianceDashboard: React.FC<ComplianceDashboardProps> = ({ documents, properties, files, users, onOpenFile, onAction, onEditTic, onViewTic, onUpdateDocument }) => {
  
  const userMap = useMemo(() => users.reduce((map, user) => { map[user.id] = user; return map; }, {} as Record<number, User>), [users]);
  const propertyMap = useMemo(() => properties.reduce((map, prop) => { map[prop.id] = prop; return map; }, {} as Record<string, LihtcProperty>), [properties]);

  const pendingReviewDocs = useMemo(() => documents.filter(d => d.status === 'Pending Review').sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()), [documents]);
  const awaitingCorrectionDocs = useMemo(() => documents.filter(d => d.status === 'Awaiting Corrections').sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()), [documents]);
  const approvedDocs = useMemo(() => documents.filter(d => d.status === 'Approved').sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()), [documents]);
  const deniedDocs = useMemo(() => documents.filter(d => d.status === 'Denied').sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()), [documents]);


  const renderTable = (docs: LihtcDocument[], category: 'pending' | 'correction' | 'approved' | 'denied') => {
    if (docs.length === 0) {
      return <p className="text-gray-500 italic px-3 py-4 bg-white rounded-lg shadow-sm">No items in this category.</p>;
    }

    return (
      <div className="overflow-x-auto bg-white shadow-md rounded-lg">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 font-semibold text-black">Ticket #</th>
              <th className="p-3 font-semibold text-black">Submitted</th>
              <th className="p-3 font-semibold text-black">Agent ID</th>
              <th className="p-3 font-semibold text-black">Property</th>
              <th className="p-3 font-semibold text-black">Unit</th>
              <th className="p-3 font-semibold text-black">Client Last Name</th>
              <th className="p-3 font-semibold text-black">Submission Type</th>
              <th className="p-3 font-semibold text-black">Status</th>
              <th className="p-3 font-semibold text-black text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {docs.map(doc => {
              const user = doc.submittedByUserId ? userMap[doc.submittedByUserId] : null;
              const property = propertyMap[doc.propertyId];
              const ticketId = `CT-${doc.id.slice(-6).toUpperCase()}`;
              return (
                <tr key={doc.id} className={`hover:bg-gray-100 text-black ${rowHighlightStyles[category]}`}>
                  <td className="p-3 font-mono text-xs">{ticketId}</td>
                  <td className="p-3 text-xs whitespace-nowrap">{new Date(doc.uploadDate).toLocaleString()}</td>
                  <td className="p-3">{user?.empId || 'N/A'}</td>
                  <td className="p-3">{property?.name || 'N/A'}</td>
                  <td className="p-3">{doc.unitId || 'N/A'}</td>
                  <td className="p-3">{doc.lastName || 'N/A'}</td>
                  <td className="p-3 font-medium">{doc.documentType}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusStyles[doc.status]}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-2">
                        {category === 'pending' && (
                            <button onClick={() => onViewTic(doc)} className="py-1 px-3 bg-blue-100 text-blue-700 text-xs font-semibold rounded hover:bg-blue-200">View</button>
                        )}
                        {category === 'correction' && (
                            <button onClick={() => onEditTic(doc)} disabled={!doc.formData} className="py-1 px-3 bg-blue-100 text-blue-700 text-xs font-semibold rounded hover:bg-blue-200 disabled:opacity-50">Make Corrections</button>
                        )}
                        {category === 'approved' && (
                             <button onClick={() => onViewTic(doc)} disabled={!doc.formData || doc.documentType !== 'TIC'} className="py-1 px-3 bg-blue-100 text-blue-700 text-xs font-semibold rounded hover:bg-blue-200 disabled:opacity-50">View Approved TIC</button>
                        )}
                         {category === 'denied' && (
                             <button onClick={() => onViewTic(doc)} className="py-1 px-3 bg-gray-200 text-gray-700 text-xs font-semibold rounded hover:bg-gray-300">View</button>
                        )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 h-full flex flex-col bg-gray-50">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-black">Compliance Dashboard</h1>
        <div className="flex gap-3">
            <button
                onClick={() => onAction('toggleLihtcUpload')}
                className="py-2 px-4 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors shadow-sm flex items-center gap-2"
            >
                <span>⬆️</span> Upload Approved TIC
            </button>
            <button
            onClick={() => onAction('toggleLihtcUpload')}
            className="py-2 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
            + New Compliance Submission
            </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-black mb-3">Pending Review ({pendingReviewDocs.length})</h2>
          {renderTable(pendingReviewDocs, 'pending')}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-yellow-700 mb-3">Awaiting Corrections ({awaitingCorrectionDocs.length})</h2>
          {renderTable(awaitingCorrectionDocs, 'correction')}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-green-700 mb-3">Approved ({approvedDocs.length})</h2>
          {renderTable(approvedDocs, 'approved')}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-red-700 mb-3">Denied ({deniedDocs.length})</h2>
          {renderTable(deniedDocs, 'denied')}
        </div>
      </div>
    </div>
  );
};

export default ComplianceDashboard;

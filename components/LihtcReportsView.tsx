import React, { useState, useMemo } from 'react';
import { LihtcDocument, LihtcProperty, ManagedFile, ClientProgramProfile, User } from '../types';
import { exportAllDataToExcel } from '../utils/excelBackup';
import CompliancePinModal from './CompliancePinModal';
import PdfCanvasViewer from './PdfCanvasViewer';

interface LihtcReportsViewProps {
  onClose: () => void;
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
  onUpdateDocument: (document: LihtcDocument) => void;
  isSupervisor: boolean;
  clientProfiles?: ClientProgramProfile[];
  users?: User[];
  onViewTic?: (doc: LihtcDocument) => void;
}

const statusStyles: Record<string, string> = {
    'Pending Review': 'bg-blue-100 text-blue-800 border-blue-300',
    'Approved': 'bg-emerald-600 text-white border-emerald-700 font-bold',
    'Rejected': 'bg-red-600 text-white border-red-700 font-bold',
    'Denied': 'bg-red-600 text-white border-red-700 font-bold',
    'Awaiting Corrections': 'bg-yellow-400 text-slate-950 border-yellow-500 font-bold',
};

const formatReportStatusLabel = (status: LihtcDocument['status']): string => {
    if (status === 'Approved') return 'Compliance Approved';
    if (status === 'Awaiting Corrections') return 'Reviewed Needs Corrections';
    if (status === 'Denied') return 'Compliance Reviewed Denied';
    return status;
};

const LihtcReportsView: React.FC<LihtcReportsViewProps> = ({ 
  onClose, 
  documents, 
  properties, 
  files, 
  onUpdateDocument, 
  isSupervisor,
  clientProfiles = [],
  users = [],
  onViewTic
}) => {
    const [filterProperty, setFilterProperty] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [showPinModal, setShowPinModal] = useState(false);
    const [previewFile, setPreviewFile] = useState<ManagedFile | null>(null);

    const fileMap = useMemo(() => {
        const map: Record<string, ManagedFile> = {};
        files.forEach(file => {
            map[file.id] = file;
        });
        clientProfiles.forEach(profile => {
            (profile.generatedAttachments || []).forEach(att => {
                if (!map[att.id] && att.content) {
                    map[att.id] = {
                        id: att.id,
                        name: att.filename || att.title || 'Compliance_Document.pdf',
                        type: att.mimeType || 'application/pdf',
                        size: att.size || 0,
                        parentId: null,
                        uploadDate: att.uploadDate || new Date().toISOString(),
                        content: att.content,
                    };
                }
            });
        });
        return map;
    }, [files, clientProfiles]);

    const propertyMap = useMemo(() => properties.reduce((map, prop) => {
        map[prop.id] = prop;
        return map;
    }, {} as Record<string, LihtcProperty>), [properties]);

    const filteredDocuments = useMemo(() => {
        return documents.filter(doc => {
            const propertyMatch = filterProperty === 'all' || doc.propertyId === filterProperty;
            const statusMatch = filterStatus === 'all' || doc.status === filterStatus;
            const searchLower = searchTerm.toLowerCase();
            const fileName = fileMap[doc.fileId]?.name || '';
            const propName = propertyMap[doc.propertyId]?.name || '';
            const tenantName = doc.lastName || doc.formData?.householdMembers?.[0]?.lastName || '';
            const searchMatch = !searchTerm || 
                fileName.toLowerCase().includes(searchLower) || 
                propName.toLowerCase().includes(searchLower) || 
                tenantName.toLowerCase().includes(searchLower) ||
                (doc.unitId && doc.unitId.toLowerCase().includes(searchLower));

            return propertyMatch && statusMatch && searchMatch;
        }).sort((a, b) => new Date(b.uploadDate || b.effectiveDate).getTime() - new Date(a.uploadDate || a.effectiveDate).getTime());
    }, [documents, filterProperty, filterStatus, searchTerm, fileMap, propertyMap]);

    const handleExecuteExcelBackup = () => {
      exportAllDataToExcel({
        documents,
        properties,
        files,
        clientProfiles,
        users
      }, 'AMPCG_Compliance_Backup');
    };

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl border-t-8 border-blue-800 max-h-[92vh] flex flex-col relative">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        📋 LIHTC Compliance Audit Reports & Backup Portal
                    </h1>
                    <p className="text-xs text-gray-500">
                        Full compliance registry, TIC document images, certification dossiers & spreadsheet backup.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={() => setShowPinModal(true)}
                        className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white font-bold text-xs rounded-lg shadow flex items-center gap-1.5 transition-colors"
                        title="PIN Protected Excel Spreadsheet Data Backup"
                    >
                        🔒 Export Backup to Excel (.xlsx)
                    </button>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
                </div>
            </header>

            <div className="p-4 border-b flex flex-wrap gap-3 bg-gray-50 flex-shrink-0">
                <input 
                    type="search" 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Search tenant, file name, unit..."
                    className="flex-1 min-w-[200px] p-2 border border-gray-300 rounded-md text-sm bg-white"
                />
                <select value={filterProperty} onChange={e => setFilterProperty(e.target.value)} className="p-2 border border-gray-300 rounded-md text-sm bg-white">
                    <option value="all">All Properties ({properties.length})</option>
                    {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="p-2 border border-gray-300 rounded-md text-sm bg-white">
                    <option value="all">All Statuses</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Approved">Compliance Approved</option>
                    <option value="Awaiting Corrections">Reviewed Needs Corrections</option>
                    <option value="Denied">Compliance Reviewed Denied</option>
                    <option value="Rejected">Rejected</option>
                </select>
            </div>

            <div className="flex-1 overflow-y-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-gray-100 sticky top-0 border-b border-gray-300 text-gray-700 uppercase">
                        <tr>
                            <th className="p-3 font-bold">Document & File</th>
                            <th className="p-3 font-bold">Property & Unit</th>
                            <th className="p-3 font-bold">Type &amp; Eligibility Stat</th>
                            <th className="p-3 font-bold">Effective Date</th>
                            <th className="p-3 font-bold">Status</th>
                            <th className="p-3 font-bold text-center">TIC Images & Certification Dossier</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredDocuments.map(doc => {
                            const file = fileMap[doc.fileId];
                            const property = propertyMap[doc.propertyId];
                            const tenantName = doc.lastName || doc.formData?.householdMembers?.[0]?.lastName || 'Tenant Household';
                            const isOverIncome = Boolean(doc.formData?.isOverIncome);
                            const rowToneClass =
                              doc.status === 'Approved'
                                ? 'bg-emerald-50/75 hover:bg-emerald-100/75 border-l-4 border-l-emerald-500'
                                : doc.status === 'Denied' || isOverIncome
                                ? 'bg-rose-50/80 hover:bg-rose-100/80 border-l-4 border-l-rose-500'
                                : 'bg-amber-50/75 hover:bg-amber-100/75 border-l-4 border-l-amber-500';
                            
                            return (
                                <tr key={doc.id} className={`border-b transition-colors ${rowToneClass}`}>
                                    <td className="p-3">
                                        <div className="font-bold text-blue-900 text-sm">{file?.name || `${doc.documentType} - ${tenantName}`}</div>
                                        <div className="text-[10px] text-gray-500">
                                            Doc ID: {doc.id} | Uploaded: {doc.uploadDate ? new Date(doc.uploadDate).toLocaleDateString() : 'N/A'}
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        <div className="font-semibold text-gray-800">{property?.name || 'N/A'}</div>
                                        <div className="text-[10px] text-gray-600">Unit #: <span className="font-bold text-blue-800">{doc.unitId || doc.formData?.unitNumber || 'N/A'}</span></div>
                                    </td>
                                    <td className="p-3 space-y-1">
                                        <div>
                                          <span className="inline-block bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-semibold text-[10px] border border-blue-200">
                                              {doc.documentType}
                                          </span>
                                        </div>
                                        <div>
                                          <span className={`inline-block px-2 py-0.5 rounded font-bold text-[10px] border ${
                                            isOverIncome
                                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                                              : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                          }`}>
                                            {isOverIncome ? 'Over Income Limit' : 'Within Income Limit'}
                                          </span>
                                        </div>
                                    </td>
                                    <td className="p-3 font-mono font-medium text-gray-700">{doc.effectiveDate}</td>
                                    <td className="p-3">
                                        {isSupervisor ? (
                                            <select
                                                value={doc.status}
                                                onChange={e => onUpdateDocument({...doc, status: e.target.value as LihtcDocument['status']})}
                                                className={`p-1 border rounded-md text-xs font-bold ${statusStyles[doc.status] || 'bg-gray-100 text-gray-800'}`}
                                            >
                                                <option value="Pending Review">Pending Review</option>
                                                <option value="Approved">Compliance Approved</option>
                                                <option value="Awaiting Corrections">Reviewed Needs Corrections</option>
                                                <option value="Denied">Compliance Reviewed Denied</option>
                                                <option value="Rejected">Rejected</option>
                                            </select>
                                        ) : (
                                            <span className={`px-2 py-1 text-[10px] font-bold rounded-full border ${statusStyles[doc.status] || 'bg-gray-100 text-gray-800'}`}>
                                                {formatReportStatusLabel(doc.status)}
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-3 text-center">
                                        <div className="flex justify-center gap-2">
                                            {onViewTic && (
                                                <button
                                                    onClick={() => onViewTic(doc)}
                                                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] rounded shadow transition-colors flex items-center gap-1"
                                                    title="View Full Printable TIC Form, Compliance Checklist & Image Dossier"
                                                >
                                                    🖼️ Open TIC & PDF Images
                                                </button>
                                            )}
                                            {file && (
                                                <button
                                                    onClick={() => setPreviewFile(file)}
                                                    className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-[11px] rounded border border-gray-300 transition-colors"
                                                    title="Quick Preview File"
                                                >
                                                    📄 File Preview
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {filteredDocuments.length === 0 && (
                    <div className="text-center text-gray-500 p-12">
                        <p className="text-base font-semibold">No compliance documents match your filters.</p>
                        <p className="text-xs text-gray-400 mt-1">Try clearing your search term or property filter.</p>
                    </div>
                )}
            </div>

            {/* PIN Protection Modal for Excel Backup */}
            {showPinModal && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black bg-opacity-60">
                    <CompliancePinModal 
                        onClose={() => setShowPinModal(false)}
                        onSuccess={() => {
                            setShowPinModal(false);
                            handleExecuteExcelBackup();
                        }}
                    />
                </div>
            )}

            {/* Quick File Preview Modal */}
            {previewFile && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black bg-opacity-60 p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl border-t-8 border-blue-900 flex flex-col max-h-[85vh]">
                        <header className="p-3 border-b flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-sm text-gray-800">📄 File Preview: {previewFile.name}</h3>
                            <button onClick={() => setPreviewFile(null)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">&times;</button>
                        </header>
                        <div className="p-4 flex-1 overflow-y-auto bg-gray-100 flex items-center justify-center">
                            {previewFile.content?.startsWith('data:image/') ? (
                                <img src={previewFile.content} alt={previewFile.name} className="max-h-[500px] w-auto rounded shadow" />
                            ) : previewFile.content?.startsWith('data:application/pdf') ? (
                                <PdfCanvasViewer src={previewFile.content} title={previewFile.name} className="w-full h-[500px] rounded border border-gray-200" />
                            ) : (
                                <div className="text-center p-8">
                                    <div className="text-4xl mb-2">📄</div>
                                    <p className="font-bold text-sm text-gray-800">{previewFile.name}</p>
                                    <p className="text-xs text-gray-500 mt-1">Type: {previewFile.type} | Size: {(previewFile.size / 1024).toFixed(1)} KB</p>
                                    <a href={previewFile.content} download={previewFile.name} className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded">Download File</a>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LihtcReportsView;

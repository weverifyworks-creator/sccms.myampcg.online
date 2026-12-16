import React, { useState, useMemo } from 'react';
import { LihtcDocument, LihtcProperty, ManagedFile } from '../types';

interface LihtcReportsViewProps {
  onClose: () => void;
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
  onUpdateDocument: (document: LihtcDocument) => void;
  isSupervisor: boolean;
}

const statusStyles = {
    'Pending Review': 'bg-yellow-100 text-yellow-800',
    'Approved': 'bg-green-100 text-green-800',
    'Rejected': 'bg-red-100 text-red-800',
};

const LihtcReportsView: React.FC<LihtcReportsViewProps> = ({ onClose, documents, properties, files, onUpdateDocument, isSupervisor }) => {
    const [filterProperty, setFilterProperty] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');

    const fileMap = useMemo(() => files.reduce((map, file) => {
        map[file.id] = file;
        return map;
    }, {} as Record<string, ManagedFile>), [files]);

    const propertyMap = useMemo(() => properties.reduce((map, prop) => {
        map[prop.id] = prop;
        return map;
    }, {} as Record<string, LihtcProperty>), [properties]);

    const filteredDocuments = useMemo(() => {
        return documents.filter(doc => {
            const propertyMatch = filterProperty === 'all' || doc.propertyId === filterProperty;
            const statusMatch = filterStatus === 'all' || doc.status === filterStatus;
            return propertyMatch && statusMatch;
        }).sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
    }, [documents, filterProperty, filterStatus]);

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl border-t-8 border-blue-800 max-h-[90vh] flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">LIHTC Compliance Reports</h1>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>

            <div className="p-4 border-b flex gap-4 bg-gray-50 flex-shrink-0">
                <select value={filterProperty} onChange={e => setFilterProperty(e.target.value)} className="w-full p-2 border rounded-md bg-white">
                    <option value="all">All Properties</option>
                    {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="w-full p-2 border rounded-md bg-white">
                    <option value="all">All Statuses</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                </select>
            </div>

            <div className="flex-1 overflow-y-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 sticky top-0">
                        <tr>
                            <th className="p-3 font-semibold">Document</th>
                            <th className="p-3 font-semibold">Property</th>
                            <th className="p-3 font-semibold">Type</th>
                            <th className="p-3 font-semibold">Effective Date</th>
                            <th className="p-3 font-semibold">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredDocuments.map(doc => {
                            const file = fileMap[doc.fileId];
                            const property = propertyMap[doc.propertyId];
                            return (
                                <tr key={doc.id} className="border-b hover:bg-gray-50">
                                    <td className="p-3 font-medium">{file?.name || 'Unknown File'}</td>
                                    <td className="p-3">{property?.name || 'Unknown Property'}</td>
                                    <td className="p-3">{doc.documentType}</td>
                                    <td className="p-3">{doc.effectiveDate}</td>
                                    <td className="p-3">
                                        {isSupervisor ? (
                                            <select
                                                value={doc.status}
                                                onChange={e => onUpdateDocument({...doc, status: e.target.value as LihtcDocument['status']})}
                                                className={`w-full p-1 border rounded-md text-xs font-semibold ${statusStyles[doc.status]}`}
                                            >
                                                <option value="Pending Review">Pending Review</option>
                                                <option value="Approved">Approved</option>
                                                <option value="Rejected">Rejected</option>
                                            </select>
                                        ) : (
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusStyles[doc.status]}`}>{doc.status}</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {filteredDocuments.length === 0 && (
                    <p className="text-center text-gray-500 p-8">No documents match the current filters.</p>
                )}
            </div>
        </div>
    );
};

export default LihtcReportsView;
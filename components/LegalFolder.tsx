import React, { useState } from 'react';
import { X, FileText, Upload, Search, CheckCircle, Clock, AlertTriangle, Scale } from 'lucide-react';

interface LegalFolderProps {
    onClose: () => void;
}

interface LegalDocument {
    id: string;
    caseNumber: string;
    title: string;
    type: 'Pleading' | 'Motion' | 'Order' | 'Notice';
    status: 'Filed' | 'Pending' | 'Rejected';
    date: string;
}

const mockDocuments: LegalDocument[] = [
    { id: 'DOC-001', caseNumber: 'CV-2026-001', title: 'Original Petition', type: 'Pleading', status: 'Filed', date: '2026-03-20' },
    { id: 'DOC-002', caseNumber: 'CV-2026-001', title: 'Motion for Summary Judgment', type: 'Motion', status: 'Pending', date: '2026-03-25' },
    { id: 'DOC-003', caseNumber: 'CV-2026-002', title: 'Notice of Appearance', type: 'Notice', status: 'Filed', date: '2026-03-26' },
    { id: 'DOC-004', caseNumber: 'CV-2026-003', title: 'Order Granting Continuance', type: 'Order', status: 'Filed', date: '2026-03-27' },
    { id: 'DOC-005', caseNumber: 'CV-2026-004', title: 'Amended Complaint', type: 'Pleading', status: 'Rejected', date: '2026-03-28' },
];

const LegalFolder: React.FC<LegalFolderProps> = ({ onClose }) => {
    const [documents, setDocuments] = useState<LegalDocument[]>(mockDocuments);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredDocuments = documents.filter(doc => 
        doc.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        doc.caseNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'Filed': return <CheckCircle className="w-4 h-4 text-emerald-500" />;
            case 'Rejected': return <AlertTriangle className="w-4 h-4 text-red-500" />;
            default: return <Clock className="w-4 h-4 text-amber-500" />;
        }
    };

    return (
        <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-700 text-slate-200">
            {/* Header */}
            <div className="bg-slate-950 px-6 py-4 flex justify-between items-center shrink-0 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center shadow-inner border border-slate-600">
                        <Scale className="w-5 h-5 text-slate-300" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-wide">TX eFiling - US Legal PRO</h2>
                        <p className="text-slate-400 text-xs uppercase tracking-wider">Secure Legal Document Management</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
                    <X className="w-6 h-6" />
                </button>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-900">
                <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                    <div className="relative w-full sm:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                            type="text" 
                            placeholder="Search by Case Number or Title..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-slate-500 transition-colors"
                        />
                    </div>
                    <button className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium border border-slate-600">
                        <Upload className="w-4 h-4" />
                        New eFiling
                    </button>
                </div>

                <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-900/50 border-b border-slate-700 text-xs uppercase tracking-wider text-slate-400">
                                    <th className="p-4 font-medium">Document ID</th>
                                    <th className="p-4 font-medium">Case Number</th>
                                    <th className="p-4 font-medium">Title</th>
                                    <th className="p-4 font-medium">Type</th>
                                    <th className="p-4 font-medium">Date</th>
                                    <th className="p-4 font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/50">
                                {filteredDocuments.length > 0 ? (
                                    filteredDocuments.map((doc) => (
                                        <tr key={doc.id} className="hover:bg-slate-700/20 transition-colors cursor-pointer">
                                            <td className="p-4 font-mono text-sm text-slate-400">{doc.id}</td>
                                            <td className="p-4 font-medium text-slate-300">{doc.caseNumber}</td>
                                            <td className="p-4 text-white flex items-center gap-2">
                                                <FileText className="w-4 h-4 text-slate-500" />
                                                {doc.title}
                                            </td>
                                            <td className="p-4 text-sm text-slate-400">{doc.type}</td>
                                            <td className="p-4 text-sm text-slate-400">{doc.date}</td>
                                            <td className="p-4">
                                                <div className="flex items-center gap-2">
                                                    {getStatusIcon(doc.status)}
                                                    <span className={`text-sm font-medium ${
                                                        doc.status === 'Filed' ? 'text-emerald-400' :
                                                        doc.status === 'Rejected' ? 'text-red-400' : 'text-amber-400'
                                                    }`}>{doc.status}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="p-8 text-center text-slate-500">
                                            No legal documents found matching your search.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LegalFolder;

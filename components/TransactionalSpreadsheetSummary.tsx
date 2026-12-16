import React, { useState } from 'react';
import { LihtcDocument, User } from '../types';

interface TransactionalSpreadsheetSummaryProps {
    documents: LihtcDocument[];
    users: User[];
    onClose: () => void;
}

export const TransactionalSpreadsheetSummary: React.FC<TransactionalSpreadsheetSummaryProps> = ({ documents, users, onClose }) => {
    // Generate some mock correction/implementation items from the documents
    const [reviewItems, setReviewItems] = useState(() => 
        documents.filter(d => d.status === 'Awaiting Corrections' || d.status === 'Pending Review').map((d, index) => ({
            id: d.id,
            index: index + 1,
            property: d.propertyId, // Ideally resolve to name
            tenant: d.lastName || 'Unknown',
            type: d.documentType,
            status: d.status,
            agency: index % 2 === 0 ? 'HUD.gov' : (index % 3 === 0 ? 'Sam.gov' : 'Grants.gov'),
            correctionNeeded: d.status === 'Awaiting Corrections' ? 'Income verification missing or mismatched.' : 'Pending initial review.',
            notes: d.notes || '',
            reviewedBySupervisor: d.isSupervisorReview || false,
        }))
    );

    const handleNoteChange = (id: string, newNote: string) => {
        setReviewItems(prev => prev.map(item => item.id === id ? { ...item, notes: newNote } : item));
    };

    const handleSubmitToAgencies = () => {
        alert("Preapproved queries submitted to necessary subsidy agencies (HUD, Sam.gov, Grants.gov). Compliance items synced.");
    };

    return (
        <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl flex flex-col h-[85vh]">
            <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-indigo-50">
                <div>
                    <h2 className="text-xl font-bold text-indigo-900">Transactional Spreadsheet Summary</h2>
                    <p className="text-sm text-indigo-700">Preapproved Subsidy Queries & Compliance Items</p>
                </div>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>
            
            <div className="p-4 bg-gray-50 flex gap-4 border-b border-gray-200">
                <button onClick={handleSubmitToAgencies} className="bg-indigo-600 text-white px-4 py-2 rounded shadow hover:bg-indigo-700 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                    Submit to Subsidy Agencies
                </button>
                <a href="https://www.hud.gov/sites/documents/40505c7hsgh.pdf" target="_blank" rel="noopener noreferrer" className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 text-sm flex items-center gap-2">
                    HUD Handbook 4350.3 REV-1 Appendix 3 (Acceptable Verification)
                </a>
                <a href="https://sam.gov/" target="_blank" rel="noopener noreferrer" className="bg-blue-800 text-white px-4 py-2 rounded shadow hover:bg-blue-900 text-sm flex items-center gap-2">
                    SAM.gov
                </a>
                <a href="https://www.grants.gov/" target="_blank" rel="noopener noreferrer" className="bg-blue-500 text-white px-4 py-2 rounded shadow hover:bg-blue-600 text-sm flex items-center gap-2">
                    Grants.gov
                </a>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-gray-100">
                <div className="bg-white border border-gray-300 rounded shadow overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider border-r">Item #</th>
                                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider border-r">Target Agency</th>
                                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider border-r">Tenant</th>
                                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider border-r">Document Type</th>
                                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider border-r">Status</th>
                                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider border-r">Correction/Implementation Needed</th>
                                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider w-1/3">Comments / Notes</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {reviewItems.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">No pending compliance review items.</td>
                                </tr>
                            ) : (
                                reviewItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-blue-50 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap border-r text-gray-900 font-medium">{item.index}</td>
                                        <td className="px-4 py-3 whitespace-nowrap border-r text-gray-700">
                                            <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${item.agency === 'HUD.gov' ? 'bg-blue-100 text-blue-800' : (item.agency === 'Sam.gov' ? 'bg-indigo-100 text-indigo-800' : 'bg-green-100 text-green-800')}`}>
                                                {item.agency}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap border-r text-gray-700">{item.tenant}</td>
                                        <td className="px-4 py-3 whitespace-nowrap border-r text-gray-700">{item.type}</td>
                                        <td className="px-4 py-3 whitespace-nowrap border-r">
                                            <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${item.status === 'Awaiting Corrections' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}`}>
                                                {item.status}
                                            </span>
                                            {item.reviewedBySupervisor && <span className="ml-2 text-xs text-green-600 font-bold" title="Preapproved by Supervisor">✓ Auth</span>}
                                        </td>
                                        <td className="px-4 py-3 border-r text-red-600 text-xs">{item.correctionNeeded}</td>
                                        <td className="px-4 py-2">
                                            <textarea 
                                                className="w-full text-xs p-2 border border-gray-300 rounded focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none resize-none bg-yellow-50" 
                                                rows={2}
                                                value={item.notes}
                                                onChange={(e) => handleNoteChange(item.id, e.target.value)}
                                                placeholder="Enter supervisor notes..."
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="p-4 border-t border-gray-200 flex justify-end bg-gray-50">
                 <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded shadow hover:bg-gray-300">Close</button>
            </div>
        </div>
    );
};
export default TransactionalSpreadsheetSummary;

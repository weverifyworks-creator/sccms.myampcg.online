
import React from 'react';
import { LihtcDocument, LihtcTicFormData } from '../types';

interface SubsidySyncPortalProps {
  onClose: () => void;
  documents: LihtcDocument[];
  onStartSync: (ticData: LihtcTicFormData) => void;
}

const SubsidySyncPortal: React.FC<SubsidySyncPortalProps> = ({ onClose, documents, onStartSync }) => {
    const approvedTics = documents.filter(d => d.status === 'Approved' && d.documentType === 'TIC' && d.formData);

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-indigo-600 max-h-[80vh] flex flex-col overflow-hidden">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">SubsidySync Dashboard</h1>
                    <p className="text-xs text-gray-500">Native Onboarding Integration</p>
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-black text-3xl font-bold">&times;</button>
            </header>
            
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-indigo-600 p-6 rounded-lg text-white shadow-lg">
                        <h2 className="text-lg font-bold mb-2">Start New Onboarding</h2>
                        <p className="text-sm opacity-90 mb-4">Launch the AI-powered validation sequence for any approved Tenant Income Certification.</p>
                        <div className="text-4xl">🚀</div>
                    </div>
                    <div className="bg-white p-6 rounded-lg border shadow-sm max-h-[90vh] overflow-y-auto">
                        <h2 className="text-lg font-bold text-gray-800 mb-2">Program Compliance</h2>
                        <p className="text-sm text-gray-600">The AI model is configured with current HOPWA and Section 42 LIHTC regulatory standards.</p>
                        <div className="mt-3 flex gap-2">
                            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded">HOPWA Ready</span>
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded">Section 42</span>
                        </div>
                    </div>
                </div>

                <h3 className="text-xl font-bold text-gray-800 mb-4">Select Approved TIC to Sync</h3>
                {approvedTics.length > 0 ? (
                    <div className="space-y-3">
                        {approvedTics.map(doc => (
                            <button 
                                key={doc.id}
                                onClick={() => doc.formData && onStartSync(doc.formData)}
                                className="w-full bg-white p-4 rounded-lg border border-gray-200 flex justify-between items-center hover:border-indigo-500 hover:shadow-md transition-all group max-h-[90vh] overflow-y-auto"
                            >
                                <div className="text-left">
                                    <p className="font-bold text-gray-800">Unit {doc.unitId} - {doc.lastName}</p>
                                    <p className="text-sm text-gray-500">Effective: {doc.effectiveDate}</p>
                                </div>
                                <div className="flex items-center gap-2 text-indigo-600 font-bold group-hover:translate-x-1 transition-transform">
                                    <span>Sync Now</span>
                                    <span>→</span>
                                </div>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
                        <p className="text-gray-500 italic">No approved TICs ready for syncing.</p>
                        <p className="text-sm text-gray-400 mt-2">Documents must be marked 'Approved' in the Compliance Dashboard first.</p>
                    </div>
                )}
            </div>
            
            <footer className="p-4 bg-gray-50 border-t flex justify-end">
                <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
            </footer>
        </div>
    );
};

export default SubsidySyncPortal;

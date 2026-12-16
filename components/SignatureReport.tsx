import React, { useState } from 'react';
import { SignatureRecord } from '../types';

interface SignatureReportProps {
  onClose: () => void;
  records: SignatureRecord[];
}

const SignatureReport: React.FC<SignatureReportProps> = ({ onClose, records }) => {
    const [selectedRecord, setSelectedRecord] = useState<SignatureRecord | null>(null);

    const DetailView: React.FC<{ record: SignatureRecord; onBack: () => void; }> = ({ record, onBack }) => (
        <div className="p-6">
            <button onClick={onBack} className="text-sm text-blue-600 hover:underline mb-4">&larr; Back to Report List</button>
            <h2 className="text-xl font-bold mb-4">{record.policyName}</h2>
            <div className="space-y-2 text-sm mb-4">
                <p><strong>Client:</strong> {record.clientName}</p>
                <p><strong>Email:</strong> {record.clientEmail}</p>
                <p><strong>Signed On:</strong> {new Date(record.timestamp).toLocaleString()}</p>
            </div>
            <div>
                <h3 className="font-semibold mb-2">Signature:</h3>
                <div className="border rounded-lg bg-gray-100 p-2">
                    <img src={record.signature} alt="Client Signature" className="w-full h-auto" />
                </div>
            </div>
        </div>
    );

    const ListView = () => (
        <>
            <div className="flex-1 overflow-y-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 sticky top-0">
                        <tr>
                            <th className="p-3 font-semibold">Policy</th>
                            <th className="p-3 font-semibold">Client</th>
                            <th className="p-3 font-semibold">Date Signed</th>
                        </tr>
                    </thead>
                    <tbody>
                    {records.length > 0 ? records.map(record => (
                        <tr key={record.id} onClick={() => setSelectedRecord(record)} className="border-b hover:bg-gray-50 cursor-pointer">
                            <td className="p-3 font-medium">{record.policyName}</td>
                            <td className="p-3">{record.clientName}</td>
                            <td className="p-3 text-gray-600">{new Date(record.timestamp).toLocaleDateString()}</td>
                        </tr>
                    )) : (
                        <tr>
                            <td colSpan={3} className="text-center p-8 text-gray-500">No signature records found.</td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>
            <footer className="p-4 bg-gray-50 border-t flex justify-end">
                 <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
            </footer>
        </>
    );

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-gray-800 max-h-[90vh] flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">Signature Report</h1>
                {!selectedRecord && <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>}
            </header>
            {selectedRecord ? <DetailView record={selectedRecord} onBack={() => setSelectedRecord(null)} /> : <ListView />}
        </div>
    );
};

export default SignatureReport;

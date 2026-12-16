import React from 'react';

interface TosSignaturesReportProps {
  onClose: () => void;
  embedUrl: string;
}

const TosSignaturesReport: React.FC<TosSignaturesReportProps> = ({ onClose, embedUrl }) => {
    return (
        <div style={{ width: '90vw', height: '90vh', maxWidth: '1600px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">TOS Agreement Signatures</h1>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>
            <div className="flex-1 overflow-hidden">
                <iframe
                    src={embedUrl}
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    title="TOS Agreement Signatures"
                    className="block"
                >
                    Loading Spreadsheet…
                </iframe>
            </div>
        </div>
    );
};

export default TosSignaturesReport;

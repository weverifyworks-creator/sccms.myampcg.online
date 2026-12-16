import React from 'react';

interface IRReportSpreadsheetProps {
  onClose: () => void;
  embedUrl: string;
}

const IRReportSpreadsheet: React.FC<IRReportSpreadsheetProps> = ({ onClose, embedUrl }) => {

    return (
        <div style={{ width: '90vw', height: '90vh', maxWidth: '1600px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-red-600 flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">Incident Report (IR) Log Viewer</h1>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>
            <div className="flex-1 overflow-hidden">
                {!embedUrl || embedUrl.includes('YOUR_PUBLISHED_GOOGLE_SHEET_EMBED_URL_HERE') ? (
                    <div className="p-8 text-center">
                        <h2 className="text-xl font-bold text-red-600 mb-4">Configuration Needed</h2>
                        <p className="text-gray-700">The spreadsheet viewer has not been configured.</p>
                        <p className="text-sm text-gray-500 mt-2">An administrator must publish the IR Report Google Sheet to the web and paste the embed URL into the 'System Configuration' section of the Supervisor Panel.</p>
                    </div>
                ) : (
                    <iframe
                        src={embedUrl}
                        width="100%"
                        height="100%"
                        frameBorder="0"
                        title="Incident Reports Spreadsheet"
                        className="block"
                    >
                        Loading Spreadsheet…
                    </iframe>
                )}
            </div>
        </div>
    );
};

export default IRReportSpreadsheet;
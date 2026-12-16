import React from 'react';
import { X, ExternalLink } from 'lucide-react';

interface IntegratedAppModalProps {
    onClose: () => void;
}

const IntegratedAppModal: React.FC<IntegratedAppModalProps> = ({ onClose }) => {
    const appUrl = "https://ais-pre-zgfyfyk5g2uz6qu5k4w5dg-412339170317.us-east1.run.app";

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="bg-slate-800 text-white px-6 py-4 flex justify-between items-center shrink-0">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        Integrated Application
                    </h2>
                    <p className="text-slate-300 text-sm">External Utility</p>
                </div>
                <div className="flex items-center gap-2">
                    <a 
                        href={appUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 hover:bg-slate-700 rounded-full transition-colors flex items-center gap-2 text-sm"
                        title="Open in new tab if it refuses to connect"
                    >
                        <ExternalLink className="w-5 h-5" />
                        <span className="hidden sm:inline">Open in New Tab</span>
                    </a>
                    <button 
                        onClick={onClose}
                        className="p-2 hover:bg-slate-700 rounded-full transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>
            </div>
            <div className="flex-1 bg-slate-50 relative">
                <iframe 
                    src={appUrl} 
                    className="absolute inset-0 w-full h-full border-0"
                    title="Integrated Application"
                    sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                />
            </div>
        </div>
    );
};

export default IntegratedAppModal;


import React from 'react';

interface SubsidySyncIframeProps {
  onClose: () => void;
}

const SubsidySyncIframe: React.FC<SubsidySyncIframeProps> = ({ onClose }) => {
    return (
        <div className="bg-white rounded-lg shadow-2xl w-full h-full flex flex-col overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="bg-gray-50 border-b p-4 flex justify-between items-center">
                 <div>
                    <h2 className="text-xl font-bold text-gray-800">Subsidy Sync</h2>
                    <p className="text-xs text-gray-500">AI Studio External Application</p>
                 </div>
                <button onClick={onClose} className="text-gray-400 hover:text-black text-3xl font-bold p-2">&times;</button>
            </div>
            <div className="flex-1 bg-gray-100">
                <iframe 
                    src="https://ai.studio/apps/drive/1k2trcoBmP-3BRtbWPCzjf7l57FJlRd6V"
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    title="Subsidy Sync AI App"
                    className="block"
                    allow="camera; microphone; clipboard-read; clipboard-write"
                >
                    Loading…
                </iframe>
            </div>
        </div>
    );
};

export default SubsidySyncIframe;

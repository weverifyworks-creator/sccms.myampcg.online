import React from 'react';

interface OnlineDirectiveWizardProps {
  onClose: () => void;
}

const OnlineDirectiveWizard: React.FC<OnlineDirectiveWizardProps> = ({ onClose }) => {
    return (
        <div className="bg-white rounded-lg shadow-2xl w-full h-full overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 z-10 flex justify-between items-center">
                 <h2 className="text-xl font-bold text-black">Online Directive Wizard</h2>
                <button onClick={onClose} className="text-gray-600 hover:text-black text-2xl font-bold">&times;</button>
            </div>
            <iframe 
                src="https://copy-of-copy-of-ampcg-agent-portal-10-02-draft-no-828397971797.us-west1.run.app/"
                width="100%"
                height="95%"
                frameBorder="0"
                title="Online Directive Wizard"
                className="block"
            >
                Loading…
            </iframe>
        </div>
    );
};

export default OnlineDirectiveWizard;

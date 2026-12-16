

import React from 'react';

interface AssetEvaluationFormProps {
  onClose: () => void;
}

const AssetEvaluationForm: React.FC<AssetEvaluationFormProps> = ({ onClose }) => {
    return (
        <div className="bg-white rounded-lg shadow-2xl w-full h-full overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 z-10 flex justify-between items-center">
                 <h2 className="text-xl font-bold text-black">Asset Experience Evaluation</h2>
                <button onClick={onClose} className="text-gray-600 hover:text-black text-2xl font-bold">&times;</button>
            </div>
            <iframe 
                src="https://gregarious-babka-31582c.netlify.app/"
                width="100%"
                height="95%"
                frameBorder="0"
                title="Asset Experience Evaluation"
                className="block"
            >
                Loading…
            </iframe>
        </div>
    );
};

export default AssetEvaluationForm;
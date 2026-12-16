import React, { useState } from 'react';

interface DailyAdvancementModalProps {
  onClose: () => void;
  onForceAdvance: (initials: string) => void;
  reasons: string[];
}

const DailyAdvancementModal: React.FC<DailyAdvancementModalProps> = ({ onClose, onForceAdvance, reasons }) => {
  const [initials, setInitials] = useState('');

  const handleForceAdvance = () => {
    if (initials.trim()) {
      onForceAdvance(initials.trim());
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-red-600 p-6 flex flex-col">
      <header className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-gray-800">Cannot Advance Day</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <div className="flex-1 space-y-4">
        <p className="text-gray-700">The system date cannot be advanced because the following daily requirements have not been met:</p>
        <ul className="list-disc list-inside space-y-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 font-medium">
          {reasons.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
        
        <div className="mt-6 pt-6 border-t">
          <h2 className="text-lg font-semibold text-gray-700">Manual Override</h2>
          <p className="text-sm text-gray-500 my-2">If you wish to proceed, please enter your initials below to confirm the manual override. This action will be logged.</p>
          <div>
            <label htmlFor="supervisorInitials" className="block text-red-600 font-medium mb-1">Supervisor Initials*</label>
            <input
              id="supervisorInitials"
              type="text"
              value={initials}
              onChange={(e) => setInitials(e.target.value)}
              placeholder="Your Initials"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-red-500 focus:border-red-500"
            />
          </div>
        </div>
      </div>

      <footer className="p-4 bg-gray-50 border-t -m-6 mt-6 flex justify-end gap-4">
        <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">
          Cancel
        </button>
        <button
          onClick={handleForceAdvance}
          disabled={!initials.trim()}
          className="py-2 px-6 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          Force Advance Day
        </button>
      </footer>
    </div>
  );
};

export default DailyAdvancementModal;

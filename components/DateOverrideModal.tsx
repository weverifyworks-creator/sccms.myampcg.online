
import React, { useState } from 'react';

interface DateOverrideModalProps {
  targetName: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const DateOverrideModal: React.FC<DateOverrideModalProps> = ({ targetName, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    if (reason.trim()) {
      onConfirm(reason.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-[1003]">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
        <h2 className="text-lg font-bold text-gray-800 mb-2">Date Advancement Override</h2>
        <p className="text-sm text-gray-600 mb-4">
          You are forcing a date advancement for <strong>{targetName}</strong>. Please provide a reason for this override. This action will be logged.
        </p>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          rows={3}
          className="w-full p-2 border rounded-md"
          placeholder="Reason for override..."
          autoFocus
        />
        <div className="flex justify-end gap-4 mt-4">
          <button onClick={onClose} className="py-2 px-4 bg-gray-200 rounded-md font-semibold">Cancel</button>
          <button onClick={handleConfirm} disabled={!reason.trim()} className="py-2 px-4 bg-yellow-500 text-black rounded-md font-semibold disabled:bg-gray-400">
            Confirm Override
          </button>
        </div>
      </div>
    </div>
  );
};

export default DateOverrideModal;

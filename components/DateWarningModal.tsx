import React from 'react';

interface DateWarningModalProps {
  onClose: () => void;
  onNavigate: () => void;
  daysPastDue: number;
}

const DateWarningModal: React.FC<DateWarningModalProps> = ({ onClose, onNavigate, daysPastDue }) => {
  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-red-600 p-6 flex flex-col text-center">
      <header className="mb-4">
        <h1 className="text-2xl font-bold text-red-700">System Alert: Action Required</h1>
      </header>
      
      <div className="flex-1 space-y-4">
        <p className="text-gray-700 text-lg">
          The portal's system date is <strong className="font-extrabold">{daysPastDue} day{daysPastDue > 1 ? 's' : ''} behind</strong> and has not been advanced. Daily reconciliation is required to ensure data integrity and proper system function.
        </p>
        <p className="font-semibold text-gray-800">
          Administrators must advance the date from the Supervisor Panel.
        </p>
      </div>

      <footer className="mt-6 flex justify-center gap-4">
        <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">
          Dismiss
        </button>
        <button
          onClick={onNavigate}
          className="py-2 px-6 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 animate-pulse"
        >
          Go to Supervisor Panel
        </button>
      </footer>
    </div>
  );
};

export default DateWarningModal;
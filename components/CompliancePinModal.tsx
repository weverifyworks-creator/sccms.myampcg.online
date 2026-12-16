import React, { useState } from 'react';
import { User } from '../types';

interface CompliancePinModalProps {
  onClose: () => void;
  onSuccess: () => void;
  currentUser?: User;
}

const DEFAULT_PINS = ['2024', '0000', '7304', '2025', '2026', '1234'];

const CompliancePinModal: React.FC<CompliancePinModalProps> = ({ onClose, onSuccess, currentUser }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsChecking(true);

    const validPins = [...DEFAULT_PINS];
    if (currentUser?.pin) {
      validPins.push(currentUser.pin);
    }

    setTimeout(() => {
      if (validPins.includes(pin)) {
        onSuccess();
      } else {
        setError('Incorrect PIN. Please try again.');
        setPin('');
      }
      setIsChecking(false);
    }, 300);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-sm border-t-8 border-red-600 relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">Admin Access Required</h2>
      <p className="text-gray-600 text-center mb-6">Enter the Compliance Admin PIN to continue.</p>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="compliance-pin" className="sr-only">PIN</label>
          <input
            id="compliance-pin"
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            maxLength={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-gray-50 text-center text-2xl tracking-[0.5em]"
            required
            autoFocus
            disabled={isChecking}
          />
        </div>
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        <button type="submit" className="w-full px-6 py-3 bg-red-600 text-white font-semibold rounded-xl shadow-lg hover:bg-red-700 transition-colors duration-300 disabled:bg-red-400" disabled={isChecking}>
          {isChecking ? 'Verifying...' : 'Unlock'}
        </button>
      </form>
    </div>
  );
};

export default CompliancePinModal;
import React, { useState } from 'react';
import { User } from '../types';

interface WeVerifyPinModalProps {
  onClose: () => void;
  onSuccess: () => void;
  user: User | null;
}

const WeVerifyPinModal: React.FC<WeVerifyPinModalProps> = ({ onClose, onSuccess, user }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsChecking(true);

    // Rule: Use the PIN associated with the current user object
    setTimeout(() => {
      if (user && pin === (user.pin || '0000')) {
        localStorage.setItem('wv_admin_auth', 'true');
        localStorage.setItem('wv_admin_email', user.email || '');
        localStorage.setItem('wv_admin_name', user.name);
        onSuccess();
      } else {
        setError('Unauthorized Access: Invalid Security Identifier');
        setPin('');
      }
      setIsChecking(false);
    }, 400);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/90 flex items-center justify-center p-4 z-[6000] backdrop-blur-md">
      <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl w-full max-w-sm text-center border-t-[14px] border-cyan-600 animate-fade-in-fast relative overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 -mr-16 -mt-16 rounded-full"></div>
        <button onClick={onClose} className="absolute top-6 right-8 text-slate-300 hover:text-red-500 text-3xl font-light transition-colors">&times;</button>
        
        <div className="text-6xl mb-6">🔍</div>
        <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-2">WeVerify Auth</h3>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-10 leading-relaxed px-4">
            Credentials Required to Access WeVerify Admin
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-8">
            <div>
                <label htmlFor="weverify-pin" className="block text-[8px] font-black text-cyan-600 uppercase tracking-widest mb-2">Enter PIN</label>
                <input
                    id="weverify-pin"
                    type="password"
                    pattern="\d*"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full text-center text-4xl font-black tracking-[1em] py-4 border-b-2 border-slate-200 focus:border-cyan-500 focus:outline-none transition-colors bg-transparent placeholder-slate-200"
                    placeholder="••••"
                    required
                    autoFocus
                    disabled={isChecking}
                />
            </div>
            
            {error && <p className="text-red-500 text-xs font-bold uppercase tracking-wider animate-shake">{error}</p>}
            
            <button
                type="submit"
                disabled={isChecking || pin.length < 4}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-black uppercase tracking-[0.2em] py-5 rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_10px_30px_rgba(8,145,178,0.3)] hover:shadow-[0_15px_40px_rgba(8,145,178,0.4)] hover:-translate-y-1"
            >
                {isChecking ? 'Verifying...' : 'Unlock WeVerify'}
            </button>
        </form>
      </div>
    </div>
  );
};

export default WeVerifyPinModal;

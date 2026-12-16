import React, { useState } from 'react';
import { User } from '../types';

interface VirtualInterviewPinModalProps {
  onClose: () => void;
  onSuccess: () => void;
  user: User;
}

const VirtualInterviewPinModal: React.FC<VirtualInterviewPinModalProps> = ({ onClose, onSuccess, user }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsChecking(true);

    // Rule: Use the PIN associated with the current user object
    setTimeout(() => {
      if (pin === (user.pin || '0000')) {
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
      <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl w-full max-w-sm text-center border-t-[14px] border-emerald-600 animate-fade-in-fast relative overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 -mr-16 -mt-16 rounded-full"></div>
        <button onClick={onClose} className="absolute top-6 right-8 text-slate-300 hover:text-red-500 text-3xl font-light transition-colors">&times;</button>
        
        <div className="text-6xl mb-6">🎙️</div>
        <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-2">Secure Access</h3>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-10 leading-relaxed px-4">
            Virtual Interview Credentials Required to Unlock Secure Session
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-8">
            <div>
                <label htmlFor="interview-pin" className="block text-[8px] font-black text-emerald-600 uppercase tracking-widest mb-2">Enter PIN</label>
                <input
                    id="interview-pin"
                    type="password"
                    pattern="\d*"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full p-5 border-2 border-slate-100 rounded-3xl text-center text-5xl tracking-[0.5em] font-mono bg-slate-50 focus:border-emerald-600 focus:ring-0 outline-none transition-all shadow-inner"
                    required
                    autoFocus
                    disabled={isChecking}
                    placeholder="••••"
                />
            </div>
            
            {error && (
                <div className="p-3 bg-red-50 rounded-xl border border-red-100 animate-pulse">
                    <p className="text-red-600 text-[10px] font-black uppercase tracking-widest leading-tight">{error}</p>
                </div>
            )}
            
            <div className="flex justify-center gap-4">
                <button 
                    type="button" 
                    onClick={onClose} 
                    className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all active:scale-95"
                >
                    Abort
                </button>
                <button 
                    type="submit" 
                    className="flex-1 py-5 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-emerald-900/30 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50" 
                    disabled={isChecking || pin.length < 4}
                >
                    {isChecking ? 'Verifying...' : 'Unlock'}
                </button>
            </div>
        </form>
        
        <footer className="mt-10 opacity-30">
            <video 
              src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
              autoPlay 
              loop 
              muted 
              playsInline
              className="h-6 mx-auto grayscale rounded" 
            />
        </footer>
      </div>
    </div>
  );
};

export default VirtualInterviewPinModal;


import React, { useEffect, useRef } from 'react';

interface ReminderPopUpProps {
  title: string;
  time: string;
  type: 'Task' | 'Appointment';
  onClose: () => void;
}

const ReminderPopUp: React.FC<ReminderPopUpProps> = ({ title, time, type, onClose }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Play notification sound on mount
    if (audioRef.current) {
      audioRef.current.play().catch(e => console.error("Sound play blocked", e));
    }
  }, []);

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[5000] p-4 animate-fade-in-fast">
      <audio ref={audioRef} src="https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" />
      
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border-t-8 border-indigo-600 animate-bounce-short max-h-[90vh] overflow-y-auto">
        <div className="p-8 text-center">
          <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner ring-8 ring-indigo-50">
            <span className="text-4xl">{type === 'Appointment' ? '🗓️' : '📋'}</span>
          </div>
          
          <h2 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.3em] mb-2">Immediate Reminder</h2>
          <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-tight mb-4">
            {title}
          </h3>
          
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-8">
            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Starts At</p>
            <p className="text-2xl font-black text-slate-800 font-mono">{time}</p>
          </div>

          <button 
            onClick={onClose}
            className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-900/20 hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-[0.2em] text-xs"
          >
            Acknowledge & Dismiss
          </button>
        </div>
        
        <footer className="bg-slate-900 p-3 text-center">
            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">AMPCAP Real-Time Operations Monitoring</p>
        </footer>
      </div>
    </div>
  );
};

export default ReminderPopUp;

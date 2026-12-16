import React, { useEffect } from 'react';
import { HashRouter } from 'react-router-dom';
import WeVerifyApp from '../src/weverify/App';
import { X } from 'lucide-react';
import { User } from '../types';

interface WeVerifyPortalProps {
  onClose: () => void;
  user: User;
}

const WeVerifyPortal: React.FC<WeVerifyPortalProps> = ({ onClose, user }) => {
  useEffect(() => {
    // Auto-login to WeVerify as admin
    localStorage.setItem('wv_admin_auth', 'true');
    localStorage.setItem('wv_admin_email', user.email);
    localStorage.setItem('wv_admin_name', user.name);
    
    // Navigate to admin dashboard on mount
    window.location.hash = '#/admin/dashboard';
    
    // Trigger storage event so AuthProvider picks it up
    window.dispatchEvent(new Event('storage'));
    
    return () => {
      // Clear hash on unmount
      window.location.hash = '';
    };
  }, [user]);

  return (
    <div className="fixed inset-0 z-[1001] bg-slate-900 flex flex-col">
      <div className="bg-slate-950 px-6 py-4 flex justify-between items-center shrink-0 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-xl font-bold text-white tracking-wide">WeVerify Portal</h2>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
          <X className="w-6 h-6" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto relative">
        <HashRouter>
          <WeVerifyApp />
        </HashRouter>
      </div>
    </div>
  );
};

export default WeVerifyPortal;

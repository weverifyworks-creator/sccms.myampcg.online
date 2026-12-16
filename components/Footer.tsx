
import React from 'react';
import { Lock, Settings, ShieldCheck } from 'lucide-react';

interface FooterProps {
  onOpenAdminGear?: () => void;
  isAdminPinUnlocked?: boolean;
}

const Footer: React.FC<FooterProps> = ({ onOpenAdminGear, isAdminPinUnlocked = false }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full max-w-7xl mx-auto py-6 px-4 mt-12 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="hidden sm:block w-10" aria-hidden="true" />
      <p className="text-gray-700 text-sm text-center">
        &copy; {currentYear} AMPCG Agent Portal. All Rights Reserved. | Release Version 11.46 Comp Version
      </p>
      <div className="flex items-center justify-end">
        {onOpenAdminGear && (
          <button
            type="button"
            onClick={onOpenAdminGear}
            title={
              isAdminPinUnlocked
                ? 'Admin Configuration & Compliance Overview (Unlocked)'
                : 'Admin Configuration & Overview (Admin PIN Required)'
            }
            aria-label="Open Admin Configuration (Admin PIN Required)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              isAdminPinUnlocked
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                : 'bg-white border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <Settings className="w-4 h-4" />
            {isAdminPinUnlocked ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Lock className="w-3 h-3 text-gray-400" />
            )}
          </button>
        )}
      </div>
    </footer>
  );
};

export default Footer;
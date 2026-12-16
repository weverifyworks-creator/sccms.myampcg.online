import React, { useState, FormEvent } from 'react';
import { User } from '../types';
import newLogo from '../src/assets/images/regenerated_image_1794252677377.png';
const newestAnimatedLogo = '/amp_compliance_cms_logo.png';
const ehoLogo = '/eho-logo.svg';
import {
  Lock,
  ShieldCheck,
  KeyRound,
  ExternalLink,
  Clock,
  CheckSquare,
  Square,
  AlertTriangle,
  LogOut,
  ShieldAlert,
} from 'lucide-react';

const ONLINE_ANIMATED_LOGO_URL = '/ampcgfoundationlogo.png';

interface LockScreenProps {
  user: User;
  onUnlock: (password: string) => boolean;
  onLogout: () => void;
}

const LockScreen: React.FC<LockScreenProps> = ({
  user,
  onUnlock,
  onLogout,
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [showPrivacyWarning, setShowPrivacyWarning] = useState(false);

  const handleUnlock = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!privacyAcknowledged) {
      setShowPrivacyWarning(true);
      return;
    }

    if (onUnlock(password)) {
      setPassword('');
      setError('');
      setShowPrivacyWarning(false);
    } else {
      setError('Incorrect password. Please verify your credentials and try again.');
      setPassword('');
    }
  };

  const getInitials = (nameStr: string) => {
    return nameStr
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 z-[3500] flex flex-col items-center justify-between p-4 overflow-y-auto min-h-screen text-white">
      {/* Top Brand Bar */}
      <div className="w-full max-w-5xl mx-auto pt-4 pb-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 border-b border-white/10">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold text-slate-200">
            www.AMPCG.Online Administrative &amp; Subsidy Compliance Portal
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-amber-300">
            <Clock className="w-3.5 h-3.5" />
            <span>15-Min Inactivity Auto Log-Off Active</span>
          </div>
          <a
            href="https://ampcg.online/slm"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-blue-400 hover:text-blue-300 underline font-medium"
          >
            <span>SLM Licensing: ampcg.online/slm</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-2xl my-auto py-6 flex flex-col items-center">
        {/* Portal & Equal Housing Opportunity (EHO) Logos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 items-center justify-items-center gap-4 mb-6 w-full">
          <img
            src={newLogo}
            alt="AMPCG Foundation Logo"
            referrerPolicy="no-referrer"
            className="w-full max-w-[200px] h-28 object-contain rounded-xl shadow-lg border border-white/10 bg-slate-900/60 p-2"
          />
          <img
            src={newestAnimatedLogo}
            alt="AMPCG Compliance Portal Animated Logo"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.target as HTMLImageElement).src = ONLINE_ANIMATED_LOGO_URL;
            }}
            className="w-full max-w-[200px] h-28 object-contain rounded-xl shadow-lg border border-white/10 bg-slate-900/60 p-2"
          />
          <img
            src={ehoLogo}
            alt="Equal Housing Opportunity Logo"
            referrerPolicy="no-referrer"
            className="w-full max-w-[200px] h-28 object-contain rounded-xl shadow-lg border border-white/20 bg-white p-2"
          />
        </div>

        {/* Lock Screen Card */}
        <div className="w-full bg-white text-slate-800 rounded-2xl shadow-2xl p-7 border-t-8 border-blue-600 relative overflow-hidden">
          {/* Top Status Header */}
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">Terminal Protected</h2>
                <p className="text-[11px] text-slate-500">Enter profile password to resume active session</p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold">
                <ShieldAlert className="w-3 h-3 text-indigo-600" />
                <span>Authorized Terminal</span>
              </span>
            </div>
          </div>

          {/* User Profile Card */}
          <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 mb-6 text-left">
            {user.profilePhoto ? (
              <img
                src={user.profilePhoto}
                alt="Profile"
                className="w-14 h-14 rounded-full object-cover border-2 border-blue-600 shadow-md shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center text-xl font-bold border-2 border-white shadow-md shrink-0">
                {getInitials(user.name)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-extrabold text-slate-900 truncate">{user.name}</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800">
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">{user.email}</p>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-1 font-mono">
                <span>Emp ID: <strong>{user.empId}</strong></span>
                <span>•</span>
                <span className="text-emerald-700 font-sans font-semibold">Session Status: Locked</span>
              </div>
            </div>
          </div>

          {/* Verification & Privacy Acknowledgement Checkbox */}
          <div className="mb-5 p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-left">
            <button
              type="button"
              onClick={() => {
                setPrivacyAcknowledged(!privacyAcknowledged);
                if (!privacyAcknowledged) setShowPrivacyWarning(false);
              }}
              className="flex items-start gap-3 w-full text-left cursor-pointer group"
            >
              <div className="mt-0.5 text-blue-600 shrink-0">
                {privacyAcknowledged ? (
                  <CheckSquare className="w-5 h-5 text-blue-700" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                )}
              </div>
              <div className="text-xs leading-relaxed text-slate-700">
                <span className="font-bold text-slate-900 block mb-0.5">
                  Privacy Acknowledgement &amp; Authorized Access Verification
                </span>
                <span>
                  I acknowledge adherence to the Privacy Act of 1974, Fair Housing confidentiality guidelines, and certify that I am the authorized participant permitted to access sensitive subsidy, LIHTC, and client data on this device.
                </span>
              </div>
            </button>
            {showPrivacyWarning && !privacyAcknowledged && (
              <div className="mt-2.5 pt-2 border-t border-blue-200 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>You must verify privacy acknowledgement to unlock this session.</span>
              </div>
            )}
          </div>

          {/* Password-Only Unlock Form (Email OTP is enforced only on initial session login) */}
          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 text-left">
                <label htmlFor="lock-password">Password to Unlock Session</label>
                <span className="text-[11px] text-slate-400 normal-case font-normal">Enter profile password</span>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  id="lock-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 text-slate-900 text-sm font-medium"
                  placeholder="Enter your profile password"
                  required
                  autoFocus
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2 text-left">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!privacyAcknowledged || !password.trim()}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-bold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              <Lock className="w-4 h-4" />
              <span>Verify &amp; Unlock Session</span>
            </button>
          </form>

          {/* Action Footer */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Not {user.name}?</span>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-rose-600 hover:text-rose-800 font-semibold transition-colors hover:underline"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out completely</span>
            </button>
          </div>
        </div>

        {/* Sponsor Banner */}
        <div className="mt-6 w-full">
          <a
            href="https://www.AMPNotaryNow.website"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit www.AMPNotaryNow.website"
          >
            <img
              src="https://lh7-rt.googleusercontent.com/formsz/AN7BsVAPPAeS60dxlLTK7A1C6VhSAEwJCH1UTFldMbdST472wDtpS-mkGnxCJbrchmxN17dC_iZwf9z4DkZ7vAyeViggQUpybARM4ndILvzN_dQRtjkVH4f4tKdWcDHfb_thzVVR9TWnDbICjDWCbK45dh-uSuRLlDPz2GTAWjInrgAhcaKwoFIQgdExVctJZsounwl-eq7a4yQBQAGk=w740?key=kOWwedrZ2Q1mQfdo3NS5dQ"
              alt="AMP Administrative Support and Notary Now"
              className="max-w-xl mx-auto rounded-lg opacity-80 hover:opacity-100 transition-opacity"
            />
          </a>
        </div>
      </div>

      {/* Lock Screen Footer with Auto Log-Off Timeout & Software Licensing Validation */}
      <footer className="w-full bg-slate-950/80 backdrop-blur-md text-slate-400 p-4 border-t border-white/10 mt-auto">
        <div className="max-w-5xl mx-auto text-center text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-slate-300 font-medium">
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Clock className="w-3.5 h-3.5" />
              <span>Auto Log-Off: Sessions log out automatically after 15 minutes of inactivity</span>
            </span>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span>
              Software Licensing Validation:{' '}
              <a
                href="https://ampcg.online/slm"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 underline font-semibold"
              >
                ampcg.online/slm
              </a>
            </span>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span className="text-slate-400">Security Level: Strict Multi-Tenant Isolation</span>
          </div>
          <p className="text-slate-400">
            Advancing through Empowerment &amp; Community Growth | AMPCG Foundation of Companies
          </p>
          <p className="text-[11px] text-slate-500">
            &copy; {new Date().getFullYear()} AMPCG LLP &amp; WeVerify.Works Compliance Division | All Rights Reserved | Release Version 11.46 Comp Version
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LockScreen;

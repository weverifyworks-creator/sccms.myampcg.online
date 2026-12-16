import React, { useState, useEffect } from 'react';
import newestAnimatedLogo from '../src/assets/images/regenerated_image_1797144923237.gif';
const ehoLogo = '/eho-logo.svg';
import RequestAccessModal from './RequestAccessModal';
import { User } from '../types';
import { api } from '../services/api';
import { 
  Shield, 
  ShieldCheck, 
  Lock, 
  KeyRound, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  ArrowLeft, 
  RefreshCw, 
  Mail, 
  Info,
  Hourglass,
  HelpCircle,
  ExternalLink,
  Clock,
  CheckSquare,
  Square,
  Building2,
  FileCheck
} from 'lucide-react';

const ONLINE_ANIMATED_LOGO_URL = '/ampcgfoundationlogo.png';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  notice?: string | null;
  onValidateCredentials?: (username: string, password: string) => Promise<{ user: User | null; message?: string }>;
  onCompleteLogin?: (user: User, sessionToken?: string) => Promise<void>;
  isDeviceVerified?: (userId?: number) => boolean;
  emailRelayUrl?: string;
}

type VerificationMethod = 'otp' | 'pin';

const LoginScreen: React.FC<LoginScreenProps> = ({ 
  onLogin, 
  notice, 
  onValidateCredentials, 
  onCompleteLogin,
  emailRelayUrl
}) => {
  // Initial loading module state
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Modal state
  const [isRequestAccessOpen, setIsRequestAccessOpen] = useState(false);

  // Step state: 'credentials' or 'verification'
  const [step, setStep] = useState<'credentials' | 'verification'>('credentials');

  // Credentials form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const [credentialError, setCredentialError] = useState('');
  const [isVerifyingCredentials, setIsVerifyingCredentials] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(true);

  // Verification stage state
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [verificationMethod, setVerificationMethod] = useState<VerificationMethod>('otp');
  const [pinInput, setPinInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpSentNotice, setOtpSentNotice] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verificationError, setVerificationError] = useState('');
  const [isSubmittingVerification, setIsSubmittingVerification] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [remainingAttempts, setRemainingAttempts] = useState(5);

  // Initial loading module timer and progress
  useEffect(() => {
    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + 25;
      });
    }, 350);

    const finishTimeout = setTimeout(() => {
      setIsInitialLoading(false);
    }, 1700);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(finishTimeout);
    };
  }, []);

  // Handle countdown for OTP resend
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [resendCooldown]);

  const maskEmail = (emailStr: string): string => {
    if (!emailStr || !emailStr.includes('@')) return emailStr;
    const [name, domain] = emailStr.split('@');
    if (name.length <= 2) return `${name[0]}***@${domain}`;
    return `${name[0]}${'*'.repeat(Math.min(name.length - 2, 4))}${name[name.length - 1]}@${domain}`;
  };

  // Dispatch live 6-digit OTP via server /api/auth/send-code (SMTP or configured Apps Script relay)
  const generateAndSendOtp = async (user: User) => {
    const targetEmail = (user.email || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      setOtpSentNotice(null);
      setVerificationError('No valid email address is registered on this user profile. Use Security PIN or contact your administrator.');
      return;
    }

    setIsSendingOtp(true);
    setVerificationError('');
    setOtpInput('');
    setOtpSentNotice(`Sending 6-digit verification code to ${maskEmail(targetEmail)}...`);

    try {
      const response = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          purpose: 'portal-login',
          ...(emailRelayUrl ? { emailRelayUrl } : {})
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to dispatch email verification code.');
      }

      if (data.sentViaSmtp || data.sentViaRelay) {
        setOtpSentNotice(
          `One-time 6-digit security code sent to ${maskEmail(targetEmail)} (valid ${data.expiresInMinutes || 15} min). Check your inbox or spam folder.`
        );
      } else {
        setOtpSentNotice(
          `Verification challenge prepared for ${maskEmail(targetEmail)}. Note: External SMTP/email relay is not currently active on the server; configure SMTP or Sheets Relay, or switch to Security PIN.`
        );
      }
      setResendCooldown(30);
    } catch (err: any) {
      setOtpSentNotice(null);
      setVerificationError(err?.message || 'Failed to dispatch verification email. You may retry or use Security PIN.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Check keyboard caps lock state
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setIsCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  // Handle Step 1: Credentials submission
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredentialError('');

    if (!privacyAgreed) {
      setCredentialError('You must acknowledge the Privacy Act & authorized access requirements to proceed.');
      return;
    }

    const cleanIdentifier = email.trim();
    const cleanPassword = password.trim();

    if (!cleanIdentifier || !cleanPassword) {
      setCredentialError('Please enter both your username/email and password.');
      return;
    }

    setIsVerifyingCredentials(true);

    try {
      let user: User | null = null;
      let errorMsg: string | undefined = undefined;

      if (onValidateCredentials) {
        const result = await onValidateCredentials(cleanIdentifier, cleanPassword);
        user = result.user;
        errorMsg = result.message;
      } else {
        const result = await api.validateCredentials(cleanIdentifier, cleanPassword);
        user = result.user;
        errorMsg = result.message;
      }

      if (!user) {
        setCredentialError(errorMsg || 'Invalid username or password.');
        setIsVerifyingCredentials(false);
        return;
      }

      // Check for inactive user status
      if (user.employmentStatus === 'Inactive') {
        setCredentialError('This user is (inactive). For more information contact your Supervisor or helpdesk.ampcgllp.com.');
        setIsVerifyingCredentials(false);
        return;
      }

      // Transition to Step 2: Login Verification (Email 2FA primary)
      setPendingUser(user);
      setVerificationMethod('otp');
      setVerificationError('');
      setRemainingAttempts(5);
      setPinInput('');
      setOtpInput('');
      setVerificationSuccess(false);
      setStep('verification');

      // Dispatch live 6-digit email verification code
      void generateAndSendOtp(user);
    } catch (err: any) {
      setCredentialError(err?.message || 'An unexpected error occurred during credential verification.');
    } finally {
      setIsVerifyingCredentials(false);
    }
  };

  // Handle Step 2: Login Verification submission
  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;

    setVerificationError('');
    setIsSubmittingVerification(true);

    let isVerified = false;
    let verifiedSessionToken: string | undefined;
    let serverErrorMessage = '';
    let forceRestartAuth = false;

    if (verificationMethod === 'pin') {
      const sanitizedPin = pinInput.trim();
      if (!sanitizedPin) {
        setVerificationError('Please enter your 4-digit Security PIN.');
        setIsSubmittingVerification(false);
        return;
      }
      if (pendingUser.pin && sanitizedPin === pendingUser.pin) {
        isVerified = true;
      }
    } else {
      const sanitizedOtp = otpInput.trim();
      if (!/^\d{6}$/.test(sanitizedOtp)) {
        setVerificationError('Please enter the full 6-digit email verification code.');
        setIsSubmittingVerification(false);
        return;
      }

      try {
        const response = await fetch('/api/auth/verify-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: (pendingUser.email || '').trim().toLowerCase(),
            code: sanitizedOtp
          })
        });
        const data = await response.json();
        if (response.ok && (data.verified || data.success)) {
          isVerified = true;
          verifiedSessionToken = data.sessionToken;
        } else {
          serverErrorMessage = data.error || 'Invalid or expired verification code.';
          if (response.status === 429) {
            forceRestartAuth = true;
          }
        }
      } catch {
        serverErrorMessage = 'Unable to verify code with the authentication server. Please try again.';
      }
    }

    if (isVerified) {
      setVerificationSuccess(true);
      setTimeout(async () => {
        if (onCompleteLogin) {
          await onCompleteLogin(pendingUser, verifiedSessionToken);
        } else {
          await onLogin(email, password);
        }
      }, 600);
    } else {
      const attemptsLeft = forceRestartAuth ? 0 : remainingAttempts - 1;
      setRemainingAttempts(attemptsLeft);
      if (attemptsLeft <= 0) {
        setVerificationError(serverErrorMessage || 'Maximum verification attempts exceeded. Please restart authentication.');
        setTimeout(() => {
          setStep('credentials');
          setPassword('');
          setRemainingAttempts(5);
        }, 2000);
      } else {
        if (verificationMethod === 'pin') {
          setVerificationError(`Invalid Security PIN. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining.`);
          setPinInput('');
        } else {
          setVerificationError(
            serverErrorMessage
              ? `${serverErrorMessage} (${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining)`
              : `Invalid verification code. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining.`
          );
          setOtpInput('');
        }
      }
      setIsSubmittingVerification(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between items-center relative py-6 px-4">
      {/* INITIAL LOADING MODULE OVERLAY */}
      {isInitialLoading && (
        <div className="fixed inset-0 z-[6000] bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center">
          <div className="max-w-md w-full flex flex-col items-center animate-fade-in-fast">
            {/* Centered Logo Module */}
            <div className="mb-8 p-3 rounded-2xl bg-slate-900/80 border border-slate-700/80 shadow-2xl backdrop-blur-md">
              <img
                src={newestAnimatedLogo}
                alt="AMPCG Online Administrative & Subsidy Compliance Portal"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = ONLINE_ANIMATED_LOGO_URL;
                }}
                className="w-full max-w-[280px] h-auto object-contain rounded-xl shadow-lg"
              />
            </div>

            {/* Rotating Hourglass Module */}
            <div className="flex flex-col items-center justify-center mb-6">
              <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-950/60 border border-blue-500/30 text-blue-400 mb-4 shadow-lg">
                <Hourglass className="w-8 h-8 animate-spin" style={{ animationDuration: '3s' }} />
                <div className="absolute inset-0 rounded-2xl border border-blue-400/20 animate-ping opacity-40 pointer-events-none" />
              </div>
              <h2 className="text-lg font-bold tracking-wide text-white uppercase">
                Initializing Compliance Infrastructure
              </h2>
              <p className="text-xs text-blue-300/80 font-mono mt-1">
                www.AMPCG.Online Administrative &amp; Subsidy Compliance Portal
              </p>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-800 rounded-full h-2 mb-4 overflow-hidden border border-slate-700">
              <div 
                className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full transition-all duration-300 ease-out"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>

            <div className="flex items-center justify-between w-full text-[11px] text-slate-400 font-mono mb-6">
              <span>Security Protocols Active</span>
              <span>15-Min Inactivity Timeout Guard</span>
            </div>

            <button
              onClick={() => setIsInitialLoading(false)}
              className="px-5 py-2 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 border border-blue-400/30 text-xs font-semibold text-blue-200 transition-colors"
            >
              Skip to Portal Login &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Primary & Combined Logos matching CSS selector:
          div#root > div:nth-of-type(1) > div:nth-of-type(1) > img:nth-of-type(2) */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-6 max-w-3xl mx-auto w-full">
        <img 
          src={ehoLogo} 
          alt="Equal Housing Opportunity Logo" 
          referrerPolicy="no-referrer"
          className="w-full max-w-[260px] md:max-w-xs h-auto object-contain rounded-xl shadow-md border border-slate-200 bg-white p-2" 
        />
        <img 
          src={newestAnimatedLogo} 
          alt="AMPCG Compliance Portal Animated Logo" 
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src = ONLINE_ANIMATED_LOGO_URL;
          }}
          className="w-full max-w-[260px] md:max-w-xs h-auto object-contain rounded-xl shadow-md border border-slate-200 bg-white p-2" 
        />
      </div>

      {/* Header matching CSS selector:
          div#root > div:nth-of-type(1) > header:nth-of-type(1) > h1:nth-of-type(1) */}
      <header className="text-center mb-6 max-w-3xl px-2">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-wide uppercase text-gray-900">
          www.AMPCG.Online Administrative &amp; Subsidy Compliance Portal
        </h1>
        <p className="text-xs md:text-sm text-blue-900 font-semibold mt-1.5 flex items-center justify-center gap-2 flex-wrap">
          <span>Central Administrative &amp; Subsidy Compliance Management System</span>
          <span className="hidden sm:inline text-slate-300">•</span>
          <span className="text-slate-600 font-normal">HUD • LIHTC • SAM.gov • RON Protected</span>
        </p>
      </header>

      {/* Main Authentication Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border-t-8 border-blue-600 transition-all duration-300">
        {notice && (
          <div className="mb-6 p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2 text-amber-900 text-xs font-semibold leading-relaxed shadow-sm">
            <span className="text-base">⏱️</span>
            <div>{notice}</div>
          </div>
        )}

        {step === 'credentials' ? (
          /* =========================================================================
             STEP 1: CREDENTIALS (USERNAME / PASSWORD)
             ========================================================================= */
          <div>
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3 text-blue-600 shadow-sm">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Agent &amp; Staff Login</h2>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 mt-2 bg-indigo-50 border border-indigo-200/80 rounded-full text-[11px] font-semibold text-indigo-800">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>Always Require 2FA • Mandatory</span>
              </div>
            </div>

            {credentialError && (
              <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{credentialError}</div>
              </div>
            )}

            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Username or Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setCredentialError('');
                    }}
                    placeholder="Enter your username or email"
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-sm font-medium text-gray-900"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                    Password
                  </label>
                  {isCapsLockOn && (
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                      Caps Lock On
                    </span>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setCredentialError('');
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-sm font-medium text-gray-900"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Privacy Acknowledgement & Sensitive Content Verification */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-left">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <button
                    type="button"
                    onClick={() => setPrivacyAgreed(!privacyAgreed)}
                    className="mt-0.5 text-blue-600 shrink-0"
                  >
                    {privacyAgreed ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  <span className="text-[11px] leading-tight text-slate-600">
                    <strong className="text-slate-800">Privacy &amp; Authorized Access Certification:</strong>{' '}
                    I certify I am an authorized participant accessing official subsidy, HUD/LIHTC records under the Privacy Act of 1974.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isVerifyingCredentials || !privacyAgreed}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-bold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isVerifyingCredentials ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Continue to Verification</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Request Access / Helpdesk Button */}
            <div className="mt-6 pt-5 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsRequestAccessOpen(true)}
                className="inline-flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-blue-500" />
                <span>Request Access? Helpdesk</span>
              </button>

              <a
                href="http://www.ampcgllp.com/helpdesk"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-gray-500 hover:text-blue-700 transition-colors"
              >
                <span>ampcgllp.com/helpdesk</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ) : (
          /* =========================================================================
             STEP 2: LOGIN VERIFICATION (2FA / PIN / OTP)
             ========================================================================= */
          <div>
            <div className="text-center mb-5">
              <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center mx-auto mb-3 text-indigo-600 shadow-sm">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                Step 2 of 2 • Security Enforcement
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Two-Factor Authentication</h2>
              <p className="text-xs text-gray-500 mt-1">2FA is mandatory on every session for all accounts</p>
            </div>

            {/* Pending User Identity Card */}
            {pendingUser && (
              <div className="mb-5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-inner shrink-0">
                  {pendingUser.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-xs font-bold text-gray-900 truncate">{pendingUser.name}</div>
                  <div className="text-[11px] text-gray-500 flex items-center gap-1.5 flex-wrap">
                    <span className="inline-block px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold text-[10px]">
                      {pendingUser.role}
                    </span>
                    <span>ID: {pendingUser.empId}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Verification Method Tabs */}
            <div className="flex border border-gray-200 rounded-xl p-1 bg-gray-50 mb-5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setVerificationMethod('otp');
                  setVerificationError('');
                }}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  verificationMethod === 'otp'
                    ? 'bg-white text-indigo-700 shadow-sm font-bold border border-gray-200/60'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Verification Code</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setVerificationMethod('pin');
                  setVerificationError('');
                }}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  verificationMethod === 'pin'
                    ? 'bg-white text-indigo-700 shadow-sm font-bold border border-gray-200/60'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Security PIN</span>
              </button>
            </div>

            <form onSubmit={handleVerificationSubmit} className="space-y-4">
              {verificationMethod === 'pin' ? (
                /* Method 2: Security PIN */
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="login-verification-pin" className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                      Security PIN (4 Digits)
                    </label>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-verification-pin"
                      type="password"
                      maxLength={4}
                      value={pinInput}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setPinInput(val);
                        setVerificationError('');
                      }}
                      placeholder="••••"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50 text-center tracking-[0.5em] text-lg font-bold text-gray-900"
                      autoFocus
                      required
                    />
                  </div>
                </div>
              ) : (
                /* Method 1: OTP Email Verification */
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="login-verification-otp" className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                      6-Digit Email Code
                    </label>
                    <button
                      type="button"
                      disabled={isSendingOtp || resendCooldown > 0}
                      onClick={() => pendingUser && generateAndSendOtp(pendingUser)}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 disabled:text-gray-400 disabled:cursor-not-allowed"
                    >
                      {isSendingOtp
                        ? 'Sending code...'
                        : resendCooldown > 0
                        ? `Resend code (${resendCooldown}s)`
                        : 'Resend code'}
                    </button>
                  </div>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-verification-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setOtpInput(val);
                        setVerificationError('');
                      }}
                      placeholder="••••••"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50 text-center tracking-[0.4em] text-lg font-bold text-gray-900"
                      autoFocus
                      required
                    />
                  </div>
                  {otpSentNotice && (
                    <p className="mt-2 text-[11px] text-gray-600 leading-relaxed text-left">
                      {otpSentNotice}
                    </p>
                  )}
                </div>
              )}

              {verificationError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs font-medium text-left">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">{verificationError}</div>
                </div>
              )}

              {verificationSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center gap-2 text-emerald-800 text-xs font-bold animate-pulse">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Verification Successful! Accessing portal...</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingVerification || verificationSuccess}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-sm font-bold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingVerification ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Identity...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify &amp; Enter Portal</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setPassword('');
                  setVerificationError('');
                }}
                className="w-full py-2 text-gray-500 hover:text-gray-800 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Sign in with a different account</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Sponsor Banner */}
      <div className="mt-8 w-full max-w-3xl">
        <a href="https://www.AMPNotaryNow.website" target="_blank" rel="noopener noreferrer" title="Visit www.AMPNotaryNow.website">
          <img 
            src="https://lh7-rt.googleusercontent.com/formsz/AN7BsVAPPAeS60dxlLTK7A1C6VhSAEwJCH1UTFldMbdST472wDtpS-mkGnxCJbrchmxN17dC_iZwf9z4DkZ7vAyeViggQUpybARM4ndILvzN_dQRtjkVH4f4tKdWcDHfb_thzVVR9TWnDbICjDWCbK45dh-uSuRLlDPz2GTAWjInrgAhcaKwoFIQgdExVctJZsounwl-eq7a4yQBQAGk=w740?key=kOWwedrZ2Q1mQfdo3NS5dQ" 
            alt="AMP Administrative Support and Notary Now" 
            className="max-w-2xl mx-auto hover:opacity-90 transition-opacity rounded-lg" 
          />
        </a>
      </div>

      {/* Footer with Inactivity Timeout & Software Licensing Validation */}
      <footer className="w-full bg-gray-900 text-gray-300 p-5 mt-10">
        <div className="container mx-auto text-center text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-gray-400 font-medium">
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Clock className="w-3.5 h-3.5" />
              <span>Auto-Timeout: System locks after 15 Min of inactivity</span>
            </span>
            <span className="hidden sm:inline text-gray-600">•</span>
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
            <span className="hidden sm:inline text-gray-600">•</span>
            <span>Privacy Acknowledgement &amp; Authorized Participants Only</span>
          </div>
          <p className="text-gray-400">Advancing through Empowerment &amp; Community Growth</p>
          <p className="text-[11px] text-gray-500">
            &copy; {new Date().getFullYear()} AMPCG Foundation of Companies | WeVerify.Works Compliance Division | All Rights Reserved | Release Version 11.46 Comp Version
          </p>
        </div>
      </footer>

      {/* Request Access & Helpdesk Modal */}
      <RequestAccessModal
        isOpen={isRequestAccessOpen}
        onClose={() => setIsRequestAccessOpen(false)}
      />
    </div>
  );
};

export default LoginScreen;

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { CreditCheckRecord, StripeCreditCheckConfig } from '../types';

interface StripeCreditCheckWidgetProps {
  applicantName: string;
  applicantEmail: string;
  ssnLastFour?: string;
  annualIncome?: number;
  monthlyRent?: number;
  profileId?: string;
  existingRecord?: CreditCheckRecord | null;
  configOverride?: StripeCreditCheckConfig | null;
  compact?: boolean;
  onComplete: (record: CreditCheckRecord) => void;
}

const DEFAULT_CFG: StripeCreditCheckConfig = {
  enabled: true,
  requiredInChecklist: true,
  feeCents: 100,
  minimumPassScore: 580,
  currency: 'usd',
  description: 'Stripe Credit & Financial Screening Verification ($1.00 authorization)',
};

const StripeCreditCheckWidget: React.FC<StripeCreditCheckWidgetProps> = ({
  applicantName,
  applicantEmail,
  ssnLastFour = '',
  annualIncome = 0,
  monthlyRent = 0,
  profileId,
  existingRecord,
  configOverride,
  compact = false,
  onComplete,
}) => {
  const [config, setConfig] = useState<StripeCreditCheckConfig>(configOverride || DEFAULT_CFG);
  const [stripeConfigured, setStripeConfigured] = useState<boolean | null>(null);
  const [consentChecked, setConsentChecked] = useState<boolean>(Boolean(existingRecord));
  const [localName, setLocalName] = useState(applicantName);
  const [localEmail, setLocalEmail] = useState(applicantEmail);
  const [localSsn4, setLocalSsn4] = useState(ssnLastFour);
  const [isRunning, setIsRunning] = useState(false);
  const [isCreatingCheckout, setIsCreatingCheckout] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [record, setRecord] = useState<CreditCheckRecord | null>(existingRecord || null);

  useEffect(() => {
    setLocalName(applicantName);
  }, [applicantName]);

  useEffect(() => {
    setLocalEmail(applicantEmail);
  }, [applicantEmail]);

  useEffect(() => {
    setLocalSsn4(ssnLastFour);
  }, [ssnLastFour]);

  useEffect(() => {
    if (existingRecord) {
      setRecord(existingRecord);
      setConsentChecked(true);
    }
  }, [existingRecord]);

  useEffect(() => {
    if (configOverride) {
      setConfig(configOverride);
    }
  }, [configOverride]);

  useEffect(() => {
    let active = true;
    fetch('/api/stripe/credit-check/config')
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.success) return;
        setStripeConfigured(Boolean(data.stripeConfigured));
        if (!configOverride && data.config) {
          setConfig(data.config);
        }
      })
      .catch(() => {
        if (active) setStripeConfigured(false);
      });
    return () => {
      active = false;
    };
  }, [configOverride]);

  // Check URL query for completed Stripe Checkout session callback
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('credit_check_session_id');
    if (!sessionId || record?.stripeSessionId === sessionId) return;

    setIsRunning(true);
    fetch(
      `/api/stripe/credit-check/verify-session?sessionId=${encodeURIComponent(
        sessionId
      )}&annualIncome=${encodeURIComponent(String(annualIncome || 0))}&monthlyRent=${encodeURIComponent(
        String(monthlyRent || 0)
      )}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.creditCheck) {
          setRecord(data.creditCheck);
          onComplete(data.creditCheck);
        } else if (data?.error) {
          setErrorMsg(data.error);
        }
      })
      .catch((err: any) => {
        setErrorMsg(err?.message || 'Unable to verify returned Stripe session.');
      })
      .finally(() => {
        setIsRunning(false);
      });
  }, [annualIncome, monthlyRent, onComplete, record?.stripeSessionId]);

  if (!config.enabled) {
    return (
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
        Stripe Credit Check screening is currently disabled by administrator configuration.
      </div>
    );
  }

  const feeFormatted = `$${((config.feeCents || 100) / 100).toFixed(2)}`;

  const handleRunScreening = async (allowSandboxPreview: boolean) => {
    setErrorMsg(null);
    if (!localName.trim() || !localEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(localEmail.trim())) {
      setErrorMsg('Please provide a valid Applicant Full Name and Email Address first.');
      return;
    }
    if (!consentChecked) {
      setErrorMsg('Please check the FCRA & Stripe screening authorization box before running.');
      return;
    }

    setIsRunning(true);
    try {
      const res = await fetch('/api/stripe/credit-check/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: localName.trim(),
          applicantEmail: localEmail.trim(),
          ssnLastFour: localSsn4.trim(),
          annualIncome,
          monthlyRent,
          consentAuthorized: true,
          profileId,
          allowSandboxPreview,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data?.needsStripeConfig) {
          setStripeConfigured(false);
        }
        setErrorMsg(data?.error || 'Credit check verification could not be completed.');
        return;
      }
      setRecord(data.creditCheck);
      onComplete(data.creditCheck);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error running Stripe credit check.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleStartStripeCheckout = async () => {
    setErrorMsg(null);
    if (!localName.trim() || !localEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(localEmail.trim())) {
      setErrorMsg('Please provide a valid Applicant Full Name and Email Address first.');
      return;
    }
    if (!consentChecked) {
      setErrorMsg('Please check the FCRA & Stripe screening authorization box first.');
      return;
    }

    setIsCreatingCheckout(true);
    try {
      const returnUrl = typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';
      const res = await fetch('/api/stripe/credit-check/checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: localName.trim(),
          applicantEmail: localEmail.trim(),
          profileId,
          returnUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.checkoutUrl) {
        setErrorMsg(data?.error || 'Could not initialize Stripe Checkout session.');
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to start Stripe Checkout.');
    } finally {
      setIsCreatingCheckout(false);
    }
  };

  return (
    <div className={`rounded-xl border border-indigo-200 bg-indigo-50/40 ${compact ? 'p-4' : 'p-5'} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CreditCard className="w-4 h-4 text-indigo-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Credit Check &amp; Financial Screening Verification (Stripe)
            </h3>
            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold uppercase tracking-wider">
              {config.requiredInChecklist ? 'Checklist Required' : 'Optional'}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            {config.description || `Authorizes a ${feeFormatted} Stripe verification check to confirm identity & screening eligibility.`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {stripeConfigured === true ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
              <Lock className="w-3 h-3" />
              Stripe API Active
            </span>
          ) : stripeConfigured === false ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
              <AlertCircle className="w-3 h-3" />
              Server Key Not Set
            </span>
          ) : null}
        </div>
      </div>

      {record ? (
        <div className="bg-white rounded-xl border border-emerald-300 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Screening {record.status === 'passed' ? 'Verified & Passed' : record.status === 'review_required' ? 'Completed — Review Required' : 'Recorded'}
                </p>
                <p className="text-[11px] font-mono text-slate-500">
                  Ref: {record.stripePaymentIntentId || record.stripeSessionId || record.id}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
                  record.status === 'passed'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {record.scoreBand || 'Verified'} · {record.riskLevel} Risk
              </span>
              <button
                type="button"
                onClick={() => setRecord(null)}
                className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Re-run
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <span className="block text-[10px] uppercase font-bold text-slate-500">Applicant</span>
              <span className="font-semibold text-slate-900">{record.applicantName}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <span className="block text-[10px] uppercase font-bold text-slate-500">Verification Mode &amp; Fee</span>
              <span className="font-semibold text-slate-900">
                {record.stripeMode === 'live' ? 'Stripe Live API' : 'Sandbox Preview'} · $
                {((record.feeCents || 0) / 100).toFixed(2)}
              </span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <span className="block text-[10px] uppercase font-bold text-slate-500">Verified Timestamp</span>
              <span className="font-mono text-slate-800">
                {record.verifiedAt ? new Date(record.verifiedAt).toLocaleString() : 'Recorded'}
              </span>
            </div>
          </div>

          {record.notes && (
            <p className="text-[11px] text-slate-600">{record.notes}</p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Applicant Legal Name</label>
              <input
                type="text"
                value={localName}
                onChange={(e) => setLocalName(e.target.value)}
                placeholder="Full Legal Name"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Applicant Email</label>
              <input
                type="email"
                value={localEmail}
                onChange={(e) => setLocalEmail(e.target.value)}
                placeholder="applicant@email.com"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">SSN Last 4 (Verification)</label>
              <input
                type="text"
                maxLength={4}
                value={localSsn4}
                onChange={(e) => setLocalSsn4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1234"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-400 text-indigo-600"
            />
            <span>
              I authorize AMPCG &amp; Compliance Administrators to perform a Stripe-verified credit &amp; financial
              suitability check ({feeFormatted} screening authorization) under FCRA guidelines.*
            </span>
          </label>

          {stripeConfigured === false && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
              <strong>Server Setup Notice:</strong> <code>STRIPE_SECRET_KEY</code> is not configured in the server environment yet. Set <code>STRIPE_SECRET_KEY</code> in Secrets for live Stripe charges, or run a clearly labeled Sandbox Screening Preview below to test the checklist &amp; packet workflow.
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {stripeConfigured === true ? (
              <>
                <button
                  type="button"
                  disabled={isRunning || isCreatingCheckout}
                  onClick={() => handleRunScreening(false)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isRunning ? 'Verifying via Stripe...' : `Verify Credit Check via Stripe (${feeFormatted})`}</span>
                </button>
                <button
                  type="button"
                  disabled={isRunning || isCreatingCheckout}
                  onClick={handleStartStripeCheckout}
                  className="px-3.5 py-2 bg-white hover:bg-slate-50 text-indigo-700 border border-indigo-300 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isCreatingCheckout ? 'Opening Checkout...' : 'Pay via Stripe Checkout'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={isRunning}
                onClick={() => handleRunScreening(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isRunning ? 'Running Preview...' : `Run Sandbox Credit Screening (${feeFormatted})`}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StripeCreditCheckWidget;

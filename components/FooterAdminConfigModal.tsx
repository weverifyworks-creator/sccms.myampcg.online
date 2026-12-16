import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  CustomComplianceChecklistTemplate,
  LihtcDocument,
  LihtcProperty,
  StripeCreditCheckConfig,
  CreditCheckRecord,
} from '../types';
import StripeCreditCheckWidget from './StripeCreditCheckWidget';
import {
  APPS_SCRIPT_SETUP_SNIPPET,
  COMPLIANCE_REVIEW_SPREADSHEET_ID,
  COMPLIANCE_REVIEW_SPREADSHEET_URL,
  getSheetsBackendStatus,
  isValidAppsScriptUrl,
  testAppsScriptConnection,
} from '../services/sheetsService';

interface FooterAdminConfigModalProps {
  onClose: () => void;
  onLockAdminSettings: () => void;
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  customChecklistItems: CustomComplianceChecklistTemplate[];
  onUpdateCustomChecklistItems: (items: CustomComplianceChecklistTemplate[]) => void;
  stripeCreditCheckConfig?: StripeCreditCheckConfig;
  onUpdateStripeConfig: (cfg: StripeCreditCheckConfig) => void;
  sheetsServiceEndpoint?: string;
  linkedGoogleSheetId?: string;
  onUpdateSheetsConfig?: (cfg: { sheetsServiceEndpoint: string; linkedGoogleSheetId: string }) => void;
  onSyncAllToSheets?: () => Promise<string | void>;
  isPortalLocked: boolean;
  onTogglePortalLock: (lock: boolean) => void;
  currentSystemDate: string;
  isSupervisorMode: boolean;
  onAction: (action: string) => void;
  onOpenProgramsConfig: () => void;
}

const DEFAULT_STRIPE_CFG: StripeCreditCheckConfig = {
  enabled: true,
  requiredInChecklist: true,
  feeCents: 100,
  minimumPassScore: 580,
  currency: 'usd',
  description: 'Stripe Credit & Financial Screening Verification ($1.00 authorization)',
};

const FooterAdminConfigModal: React.FC<FooterAdminConfigModalProps> = ({
  onClose,
  onLockAdminSettings,
  documents,
  properties,
  customChecklistItems,
  onUpdateCustomChecklistItems,
  stripeCreditCheckConfig,
  onUpdateStripeConfig,
  sheetsServiceEndpoint = '',
  linkedGoogleSheetId = COMPLIANCE_REVIEW_SPREADSHEET_ID,
  onUpdateSheetsConfig,
  onSyncAllToSheets,
  isPortalLocked,
  onTogglePortalLock,
  currentSystemDate,
  isSupervisorMode,
  onAction,
  onOpenProgramsConfig,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'stripe' | 'checklist' | 'sheets' | 'portal'>('overview');

  // Relocated stats from main ComplianceHub
  const stats = useMemo(() => {
    const submittedDocs = (documents || []).filter((d) => d.submittedToCompliance !== false);
    return {
      pendingReview: submittedDocs.filter((d) => d.status === 'Pending Review').length,
      rejected: submittedDocs.filter((d) => d.status === 'Denied').length,
      totalProperties: (properties || []).length,
    };
  }, [documents, properties]);

  // Stripe Credit Check config state
  const [stripeCfg, setStripeCfg] = useState<StripeCreditCheckConfig>(
    stripeCreditCheckConfig || DEFAULT_STRIPE_CFG
  );
  const [stripeConfiguredOnServer, setStripeConfiguredOnServer] = useState<boolean>(false);
  const [isSavingStripe, setIsSavingStripe] = useState(false);
  const [stripeFeedback, setStripeFeedback] = useState<string | null>(null);
  const [creditRecords, setCreditRecords] = useState<CreditCheckRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);

  // Additional checklist item form state
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Additional Compliance Document');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemRequired, setNewItemRequired] = useState(true);

  // Google Sheets Apps Script state
  const [sheetEndpointDraft, setSheetEndpointDraft] = useState(sheetsServiceEndpoint || '');
  const [linkedSheetIdDraft, setLinkedSheetIdDraft] = useState(
    (linkedGoogleSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim()
  );
  const [envSheetsStatus, setEnvSheetsStatus] = useState<{
    envAppsScriptConfigured: boolean;
    serviceAccountConfigured: boolean;
  }>({ envAppsScriptConfigured: false, serviceAccountConfigured: false });
  const [isTestingSheets, setIsTestingSheets] = useState(false);
  const [isSyncingAllSheets, setIsSyncingAllSheets] = useState(false);
  const [sheetsTestNotice, setSheetsTestNotice] = useState<{
    type: 'success' | 'error';
    message: string;
    tabs?: string[];
  } | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);
  const [showScriptSnippet, setShowScriptSnippet] = useState(false);

  useEffect(() => {
    setSheetEndpointDraft(sheetsServiceEndpoint || '');
  }, [sheetsServiceEndpoint]);

  useEffect(() => {
    setLinkedSheetIdDraft((linkedGoogleSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim());
  }, [linkedGoogleSheetId]);

  const loadStripeStatusAndRecords = async () => {
    setIsLoadingRecords(true);
    try {
      const [cfgRes, recRes] = await Promise.all([
        fetch('/api/stripe/credit-check/config'),
        fetch('/api/stripe/credit-check/records'),
      ]);
      if (cfgRes.ok) {
        const cfgData = await cfgRes.json();
        setStripeConfiguredOnServer(Boolean(cfgData.stripeConfigured));
        if (cfgData.config) {
          setStripeCfg(cfgData.config);
          onUpdateStripeConfig(cfgData.config);
        }
      }
      if (recRes.ok) {
        const recData = await recRes.json();
        if (Array.isArray(recData.records)) {
          setCreditRecords(recData.records);
        }
      }
    } catch {
      // ignore offline
    } finally {
      setIsLoadingRecords(false);
    }
  };

  useEffect(() => {
    loadStripeStatusAndRecords();
    getSheetsBackendStatus()
      .then((s) => {
        setEnvSheetsStatus({
          envAppsScriptConfigured: Boolean(s.envAppsScriptConfigured),
          serviceAccountConfigured: Boolean(s.serviceAccountConfigured),
        });
      })
      .catch(() => {});
  }, []);

  const handleSaveAndTestSheetsScript = async () => {
    const cleanEndpoint = sheetEndpointDraft.trim();
    const cleanSheetId = linkedSheetIdDraft.trim() || COMPLIANCE_REVIEW_SPREADSHEET_ID;
    if (onUpdateSheetsConfig) {
      onUpdateSheetsConfig({
        sheetsServiceEndpoint: cleanEndpoint,
        linkedGoogleSheetId: cleanSheetId,
      });
    }
    setIsTestingSheets(true);
    setSheetsTestNotice(null);
    try {
      const result = await testAppsScriptConnection(
        cleanEndpoint || '__SERVER_ENV__',
        cleanSheetId
      );
      setSheetsTestNotice({
        type: 'success',
        message: result.message,
        tabs: result.tabs,
      });
    } catch (err) {
      setSheetsTestNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to reach Apps Script Web App.',
      });
    } finally {
      setIsTestingSheets(false);
    }
  };

  const handleDownloadAppsScript = () => {
    const blob = new Blob([APPS_SCRIPT_SETUP_SNIPPET], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AmpcgSheetsBridge.gs';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveStripeConfig = async () => {
    setIsSavingStripe(true);
    setStripeFeedback(null);
    try {
      const res = await fetch('/api/stripe/credit-check/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stripeCfg),
      });
      const data = await res.json();
      if (res.ok && data.success && data.config) {
        setStripeCfg(data.config);
        onUpdateStripeConfig(data.config);
        setStripeFeedback('Stripe Credit Check configuration saved and synced.');
      } else {
        onUpdateStripeConfig(stripeCfg);
        setStripeFeedback(data.error || 'Saved locally (server sync unavailable).');
      }
    } catch {
      onUpdateStripeConfig(stripeCfg);
      setStripeFeedback('Saved locally.');
    } finally {
      setIsSavingStripe(false);
    }
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newItemTitle.trim();
    if (!title) return;
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 32);
    const newItem: CustomComplianceChecklistTemplate = {
      id: `custom-chk-${Date.now()}`,
      key: `custom_${slug || Date.now()}`,
      title,
      category: newItemCategory.trim() || 'Additional Compliance Document',
      description: newItemDescription.trim() || 'Required supplemental compliance verification form.',
      required: newItemRequired,
      createdAt: new Date().toISOString(),
      createdBy: 'Compliance Admin',
    };
    onUpdateCustomChecklistItems([...customChecklistItems, newItem]);
    setNewItemTitle('');
    setNewItemDescription('');
  };

  const handleToggleChecklistRequired = (id: string, required: boolean) => {
    onUpdateCustomChecklistItems(
      customChecklistItems.map((c) => (c.id === id ? { ...c, required } : c))
    );
  };

  const handleRemoveChecklistItem = (id: string) => {
    onUpdateCustomChecklistItems(customChecklistItems.filter((c) => c.id !== id));
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-slate-800 border border-slate-700">
            <Settings className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight">
                Admin Configuration &amp; Compliance Overview
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3 h-3" />
                PIN Verified
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Relocated compliance metrics, Stripe credit screening settings, additional checklist items, and portal configuration.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLockAdminSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-300 transition-colors"
            title="Re-lock Admin Gear with PIN"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Gear</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            aria-label="Close configuration modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-slate-50 border-b border-slate-200 px-6 flex flex-wrap gap-2 shrink-0">
        {[
          { id: 'overview', label: 'Compliance Overview', icon: Sliders },
          { id: 'stripe', label: 'Stripe Credit Check', icon: CreditCard },
          { id: 'checklist', label: 'Checklist Items', icon: ClipboardList },
          { id: 'sheets', label: 'Google Sheets Script', icon: FileSpreadsheet },
          { id: 'portal', label: 'Portal & Admin Tools', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-3 text-xs font-bold border-b-2 inline-flex items-center gap-2 transition-colors ${
                active
                  ? 'border-slate-900 text-slate-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-white">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
                Relocated Compliance Overview Metrics
              </h3>
              <p className="text-xs text-slate-600 mb-4">
                These metrics are hidden from the main workspace view and accessible here under Admin PIN protection.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl shadow-sm text-white bg-yellow-500">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-3xl font-bold tabular-nums">{stats.pendingReview}</p>
                      <p className="text-sm font-semibold">Pending Review</p>
                    </div>
                    <div className="text-4xl opacity-80">⏳</div>
                  </div>
                </div>
                <div className="p-5 rounded-xl shadow-sm text-white bg-red-500">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-3xl font-bold tabular-nums">{stats.rejected}</p>
                      <p className="text-sm font-semibold">Awaiting Correction</p>
                    </div>
                    <div className="text-4xl opacity-80">❌</div>
                  </div>
                </div>
                <div className="p-5 rounded-xl shadow-sm text-white bg-blue-500">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-3xl font-bold tabular-nums">{stats.totalProperties}</p>
                      <p className="text-sm font-semibold">Managed Properties</p>
                    </div>
                    <div className="text-4xl opacity-80">🏢</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                <p className="text-[11px] font-bold uppercase text-slate-500">Stripe Screening</p>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  {stripeCfg.enabled ? 'Enabled' : 'Disabled'} ·{' '}
                  {stripeConfiguredOnServer ? 'Live Key Ready' : 'Sandbox Preview'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                <p className="text-[11px] font-bold uppercase text-slate-500">Additional Checklist Items</p>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  #11 Stripe Credit Check + {customChecklistItems.length} Custom
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                <p className="text-[11px] font-bold uppercase text-slate-500">Active System Date</p>
                <p className="text-sm font-bold font-mono text-slate-900 mt-1">
                  {currentSystemDate}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAction('toggleLihtcReports');
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg"
              >
                Open Compliance Reports
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('stripe')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg"
              >
                Configure Stripe Credit Check
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('checklist')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold rounded-lg"
              >
                Manage Checklist Items
              </button>
            </div>
          </div>
        )}

        {activeTab === 'stripe' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-indigo-200 bg-indigo-50/70">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Stripe Credit Check API Integration
                </h3>
                <p className="text-xs text-slate-700 mt-0.5">
                  {stripeConfiguredOnServer
                    ? 'Server STRIPE_SECRET_KEY detected — live Stripe Customer & PaymentIntent screening is active.'
                    : 'Server STRIPE_SECRET_KEY not detected in environment variables — configure STRIPE_SECRET_KEY in server secrets for live Stripe verification; Sandbox Screening Preview remains available for workflow testing.'}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                  stripeConfiguredOnServer
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                {stripeConfiguredOnServer ? 'Stripe API Connected' : 'Sandbox Preview Mode'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="flex items-center justify-between gap-3 p-3 bg-white rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <span className="block text-xs font-bold text-slate-900">
                    Enable Stripe Credit Check
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Display Section 8F &amp; Profile Credit Check screening
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={stripeCfg.enabled}
                  onChange={(e) => setStripeCfg((p) => ({ ...p, enabled: e.target.checked }))}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 bg-white rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <span className="block text-xs font-bold text-slate-900">
                    Require Checklist Item #11
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Require screening verification before 0059 submission
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={stripeCfg.requiredInChecklist}
                  onChange={(e) =>
                    setStripeCfg((p) => ({ ...p, requiredInChecklist: e.target.checked }))
                  }
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Verification Hold / Fee (USD)
                </label>
                <input
                  type="number"
                  min={50}
                  step={25}
                  value={(stripeCfg.feeCents / 100).toFixed(2)}
                  onChange={(e) => {
                    const dollars = parseFloat(e.target.value || '1');
                    const cents = Math.max(50, Math.round((Number.isFinite(dollars) ? dollars : 1) * 100));
                    setStripeCfg((p) => ({ ...p, feeCents: cents }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <span className="text-[11px] text-slate-500">
                  Entered in dollars (stored as {stripeCfg.feeCents} cents)
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Minimum Pass Credit Score Band
                </label>
                <input
                  type="number"
                  min={300}
                  max={850}
                  value={stripeCfg.minimumPassScore}
                  onChange={(e) =>
                    setStripeCfg((p) => ({
                      ...p,
                      minimumPassScore: Math.max(300, Math.min(850, parseInt(e.target.value || '580', 10) || 580)),
                    }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Screening Statement Description
                </label>
                <input
                  type="text"
                  value={stripeCfg.description}
                  onChange={(e) => setStripeCfg((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                {stripeFeedback ? (
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {stripeFeedback}
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">
                    Secret keys stay server-side in environment variables.
                  </span>
                )}
                <button
                  type="button"
                  disabled={isSavingStripe}
                  onClick={handleSaveStripeConfig}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-xs"
                >
                  {isSavingStripe ? 'Saving...' : 'Save Stripe Config'}
                </button>
              </div>
            </div>

            {/* Admin Quick Test Runner */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Admin Screening Test Console
              </h4>
              <StripeCreditCheckWidget
                compact
                applicantName="Admin Test Applicant"
                applicantEmail="helpdesk@myampcg.online"
                ssnLastFour="4242"
                annualIncome={36000}
                profileId="admin-test"
                configOverride={stripeCfg}
                onComplete={() => {
                  loadStripeStatusAndRecords();
                }}
              />
            </div>

            {/* Credit Check Ledger */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Recent Credit Check Verifications ({creditRecords.length})
                </h4>
                <button
                  type="button"
                  onClick={loadStripeStatusAndRecords}
                  disabled={isLoadingRecords}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 text-slate-700"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRecords ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
              {creditRecords.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 border border-dashed border-slate-300 rounded-xl text-center">
                  No credit check verifications recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="min-w-full text-xs text-left divide-y divide-slate-200">
                    <thead className="bg-slate-50 text-slate-600 font-bold uppercase">
                      <tr>
                        <th className="px-3 py-2">Applicant</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Score Band</th>
                        <th className="px-3 py-2">Mode</th>
                        <th className="px-3 py-2">Reference ID</th>
                        <th className="px-3 py-2">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {creditRecords.slice(0, 15).map((r) => (
                        <tr key={r.id}>
                          <td className="px-3 py-2 font-semibold text-slate-900">{r.applicantName}</td>
                          <td className="px-3 py-2 uppercase font-bold text-indigo-700">{r.status}</td>
                          <td className="px-3 py-2 font-mono">{r.scoreBand || r.estimatedScore || 'Verified'}</td>
                          <td className="px-3 py-2">{r.stripeMode === 'live' ? 'Live Stripe' : 'Sandbox Preview'}</td>
                          <td className="px-3 py-2 font-mono text-[11px]">{r.stripePaymentIntentId || r.stripeSessionId || r.id}</td>
                          <td className="px-3 py-2 font-mono text-slate-500">
                            {new Date(r.verifiedAt || r.authorizedAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'checklist' && (
          <div className="space-y-6">
            {/* Built-in Credit Check Checklist Item #11 */}
            <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/70 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-700 text-white text-[10px] font-bold">
                    #11 CORE ITEM
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    Credit Check &amp; Financial Screening Verification (Stripe)
                  </h3>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Automatically included in Client Profiles, Application Packets, Printable TIC, and Public 0059 Applications.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-white border border-indigo-200 text-xs font-bold text-indigo-800">
                {stripeCfg.enabled
                  ? stripeCfg.requiredInChecklist
                    ? 'Enabled · Required'
                    : 'Enabled · Optional'
                  : 'Disabled'}
              </span>
            </div>

            {/* Add Additional Custom Checklist Item */}
            <form onSubmit={handleAddChecklistItem} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Add Additional Compliance Checklist Item
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Document / Checklist Item Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="e.g., Utility Allowance Schedule Verification"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Description / Instructions
                  </label>
                  <input
                    type="text"
                    value={newItemDescription}
                    onChange={(e) => setNewItemDescription(e.target.value)}
                    placeholder="Brief compliance instruction for staff & applicants..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newItemRequired}
                    onChange={(e) => setNewItemRequired(e.target.checked)}
                    className="w-4 h-4 accent-indigo-600"
                  />
                  <span>Mark as Required before Compliance Submission</span>
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Checklist Item</span>
                </button>
              </div>
            </form>

            {/* Custom Items List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Configured Custom Checklist Items ({customChecklistItems.length})
              </h4>
              {customChecklistItems.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 border border-dashed border-slate-300 rounded-xl text-center">
                  No additional custom checklist items configured yet.
                </p>
              ) : (
                customChecklistItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">
                        {item.category} — {item.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.required}
                          onChange={(e) => handleToggleChecklistRequired(item.id, e.target.checked)}
                          className="w-4 h-4 accent-indigo-600"
                        />
                        <span>Required</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistItem(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'sheets' && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold uppercase">
                    gid=0 Target Sheet
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    Google Sheets Apps Script Bridge (v10.3)
                  </h3>
                </div>
                <p className="text-xs text-slate-700 mt-1">
                  Linked Spreadsheet:{' '}
                  <code className="px-1.5 py-0.5 rounded bg-white border border-emerald-200 font-mono text-emerald-900">
                    {linkedSheetIdDraft || COMPLIANCE_REVIEW_SPREADSHEET_ID}
                  </code>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    isValidAppsScriptUrl(sheetEndpointDraft) ||
                    envSheetsStatus.envAppsScriptConfigured ||
                    envSheetsStatus.serviceAccountConfigured
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}
                >
                  {isValidAppsScriptUrl(sheetEndpointDraft)
                    ? 'Web App URL Configured'
                    : envSheetsStatus.envAppsScriptConfigured
                    ? 'Server Env Script Ready'
                    : envSheetsStatus.serviceAccountConfigured
                    ? 'Service Account Ready'
                    : 'Script URL Required for Write Sync'}
                </span>
                <a
                  href={COMPLIANCE_REVIEW_SPREADSHEET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold"
                >
                  <span>Open Sheet (gid=0)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                1. Deploy Bridge Script in Your Google Spreadsheet
              </h4>
              <ol className="list-decimal list-inside text-xs text-slate-700 space-y-1">
                <li>
                  Open your spreadsheet (<strong>gid=0</strong>) via the button above and click{' '}
                  <strong>Extensions &rarr; Apps Script</strong>.
                </li>
                <li>
                  Replace any existing code with <strong>AmpcgSheetsBridge.gs (v10.3)</strong> using Copy or Download below, then save.
                </li>
                <li>
                  Click <strong>Deploy &rarr; New deployment &rarr; Web app</strong>, set{' '}
                  <strong>Execute as: Me</strong> and <strong>Who has access: Anyone</strong>, then authorize and deploy.
                </li>
                <li>
                  Paste the generated <code className="font-mono bg-white px-1 rounded">/exec</code> URL below and click{' '}
                  <strong>Save &amp; Test Connection</strong>.
                </li>
              </ol>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(APPS_SCRIPT_SETUP_SNIPPET);
                    setCopiedScript(true);
                    setTimeout(() => setCopiedScript(false), 2500);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedScript ? 'Copied Script v10.3!' : 'Copy Apps Script Code (v10.3)'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAppsScript}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download AmpcgSheetsBridge.gs</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowScriptSnippet((v) => !v)}
                  className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  {showScriptSnippet ? 'Hide Code' : 'Preview Script Code'}
                </button>
              </div>
              {showScriptSnippet && (
                <pre className="p-3 rounded-lg bg-slate-950 text-emerald-200 text-[11px] font-mono overflow-x-auto max-h-60 border border-slate-800">
                  {APPS_SCRIPT_SETUP_SNIPPET}
                </pre>
              )}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                2. Connect &amp; Verify Web App Endpoint
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Google Apps Script Web App URL (/exec)
                  </label>
                  <input
                    type="url"
                    value={sheetEndpointDraft}
                    onChange={(e) => setSheetEndpointDraft(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Spreadsheet ID
                  </label>
                  <input
                    type="text"
                    value={linkedSheetIdDraft}
                    onChange={(e) => setLinkedSheetIdDraft(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isTestingSheets}
                    onClick={handleSaveAndTestSheetsScript}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg"
                  >
                    {isTestingSheets ? 'Verifying...' : 'Save & Test Connection'}
                  </button>
                  {onSyncAllToSheets && (
                    <button
                      type="button"
                      disabled={isSyncingAllSheets}
                      onClick={async () => {
                        if (onUpdateSheetsConfig) {
                          onUpdateSheetsConfig({
                            sheetsServiceEndpoint: sheetEndpointDraft.trim(),
                            linkedGoogleSheetId: linkedSheetIdDraft.trim() || COMPLIANCE_REVIEW_SPREADSHEET_ID,
                          });
                        }
                        setIsSyncingAllSheets(true);
                        try {
                          const msg = await onSyncAllToSheets();
                          setSheetsTestNotice({
                            type: 'success',
                            message: typeof msg === 'string' && msg ? msg : 'All portal datasets synced to Google Sheet.',
                          });
                        } catch (err) {
                          setSheetsTestNotice({
                            type: 'error',
                            message: err instanceof Error ? err.message : 'Sync failed.',
                          });
                        } finally {
                          setIsSyncingAllSheets(false);
                        }
                      }}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg"
                    >
                      {isSyncingAllSheets ? 'Syncing Tabs...' : 'Sync All Portal Tabs Now'}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAction('toggleSheetsDataManager');
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-bold rounded-lg"
                >
                  Open Sheets Workbook Manager
                </button>
              </div>

              {sheetsTestNotice && (
                <div
                  className={`p-3 rounded-lg border text-xs font-medium ${
                    sheetsTestNotice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  <p className="font-bold">{sheetsTestNotice.message}</p>
                  {sheetsTestNotice.tabs && sheetsTestNotice.tabs.length > 0 && (
                    <p className="mt-1 text-[11px] text-emerald-800">
                      Live Sheet Tabs: {sheetsTestNotice.tabs.join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'portal' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Portal Functional Lock State</h4>
                <p className="text-xs text-slate-600">
                  Lock or unlock non-supervisor access across the AMPCG portal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTogglePortalLock(!isPortalLocked)}
                className={`px-4 py-2 rounded-lg text-xs font-bold text-white ${
                  isPortalLocked ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isPortalLocked ? 'Unlock Portal Now' : 'Enable Portal Lock'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isSupervisorMode && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAction('toggleSupervisorPanel');
                  }}
                  className="p-4 rounded-xl border border-slate-200 hover:border-slate-400 bg-white text-left transition-colors"
                >
                  <p className="text-sm font-bold text-slate-900">Supervisor Control Panel</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage users, endpoints, announcements, groups, and system backups.
                  </p>
                </button>
              )}
              {isSupervisorMode && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAction('toggleComplianceAdmin');
                  }}
                  className="p-4 rounded-xl border border-slate-200 hover:border-slate-400 bg-white text-left transition-colors"
                >
                  <p className="text-sm font-bold text-slate-900">Compliance Admin Dashboard</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Review compliance queues, TIC filings, and admin checklist approvals.
                  </p>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenProgramsConfig}
                className="p-4 rounded-xl border border-slate-200 hover:border-slate-400 bg-white text-left transition-colors"
              >
                <p className="text-sm font-bold text-slate-900">AMPCAP CMS &amp; Client Profiles</p>
                <p className="text-xs text-slate-500 mt-1">
                  Open client program files, checklists, and Stripe credit check verification.
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAction('toggleSheetsDataManager');
                }}
                className="p-4 rounded-xl border border-slate-200 hover:border-slate-400 bg-white text-left transition-colors"
              >
                <p className="text-sm font-bold text-slate-900">Google Sheets Data Manager</p>
                <p className="text-xs text-slate-500 mt-1">
                  Configure linked Google Sheets synchronization and review worksheets.
                </p>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FooterAdminConfigModal;

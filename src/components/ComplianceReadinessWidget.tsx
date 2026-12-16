import React, { useState } from 'react';
import { 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  Check, 
  Filter, 
  RefreshCw,
  FileCheck2,
  FileSignature
} from 'lucide-react';
import { useClients, updateDocumentStatus } from '../store';
import { computeComplianceReadiness, calculateClientScore } from '../utils/complianceScore';
import { Client, ComplianceDocStatus } from '../types';

interface ComplianceReadinessWidgetProps {
  compact?: boolean;
  onNavigateToClients?: () => void;
}

export function ComplianceReadinessWidget({ compact = false, onNavigateToClients }: ComplianceReadinessWidgetProps) {
  const clients = useClients();
  const metrics = computeComplianceReadiness(clients);

  const [expanded, setExpanded] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'action_needed' | 'compliant'>('all');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // SVG Circular progress gauge calculations
  const radius = 38;
  const strokeWidth = 7;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (metrics.overallScore / 100) * circumference;

  const showToast = (message: string) => {
    setActionFeedback(message);
    setTimeout(() => {
      setActionFeedback(null);
    }, 3200);
  };

  const handleQuickVerify = (clientId: string, clientName: string, docType: 'TIC' | 'W-9') => {
    updateDocumentStatus(clientId, docType, 'verified', 'Manually verified via Compliance Readiness audit');
    showToast(`Verified ${docType} for ${clientName}. Score updated.`);
  };

  const handleCycleStatus = (clientId: string, clientName: string, docType: 'TIC' | 'W-9', currentStatus: ComplianceDocStatus) => {
    const nextStatusMap: Record<ComplianceDocStatus, ComplianceDocStatus> = {
      missing: 'submitted',
      submitted: 'pending',
      pending: 'verified',
      verified: 'missing',
      rejected: 'submitted',
      expired: 'missing'
    };
    const next = nextStatusMap[currentStatus] || 'verified';
    updateDocumentStatus(clientId, docType, next);
    showToast(`Updated ${docType} to "${next}" for ${clientName}`);
  };

  const filteredClients = clients.filter(client => {
    const isActionNeeded = 
      client.ticStatus === 'missing' || client.w9Status === 'missing' ||
      client.ticStatus === 'pending' || client.w9Status === 'pending' ||
      client.ticStatus === 'rejected' || client.w9Status === 'rejected';

    if (filterMode === 'action_needed') return isActionNeeded;
    if (filterMode === 'compliant') return !isActionNeeded;
    return true;
  });

  const getDocStatusBadge = (status: ComplianceDocStatus) => {
    switch (status) {
      case 'verified':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Check className="w-3 h-3 mr-1 text-emerald-600" />
            Verified
          </span>
        );
      case 'submitted':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3 mr-1 text-blue-500" />
            In Review
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 mr-1 text-amber-600" />
            Pending Sig.
          </span>
        );
      case 'missing':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3 h-3 mr-1 text-rose-500" />
            Missing
          </span>
        );
    }
  };

  return (
    <div id="compliance-readiness-widget" className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-200">
      {/* Toast Notification */}
      {actionFeedback && (
        <div className="bg-blue-600 text-white text-xs py-2 px-4 flex items-center justify-between font-medium animate-in fade-in">
          <span>{actionFeedback}</span>
          <CheckCircle2 className="w-4 h-4 text-blue-200" />
        </div>
      )}

      {/* Main Header Card */}
      <div className="p-5 sm:p-6 border-b border-slate-100">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 shrink-0 mt-0.5">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-slate-900 text-base tracking-tight">
                  Compliance Readiness Score
                </h3>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    metrics.tierColor === 'emerald'
                      ? 'bg-emerald-100 text-emerald-800'
                      : metrics.tierColor === 'amber'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {metrics.readinessTier}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Evaluated from active Tenant Income Certifications (TIC) and IRS W-9 documents.
              </p>
            </div>
          </div>

          {/* Circular Gauge */}
          <div className="relative flex items-center justify-center shrink-0 ml-3">
            <svg width="92" height="92" className="transform -rotate-90">
              <circle
                cx="46"
                cy="46"
                r={radius}
                className="text-slate-100"
                strokeWidth={strokeWidth}
                stroke="currentColor"
                fill="transparent"
              />
              <circle
                cx="46"
                cy="46"
                r={radius}
                className={`transition-all duration-700 ease-out ${
                  metrics.tierColor === 'emerald'
                    ? 'text-emerald-500'
                    : metrics.tierColor === 'amber'
                    ? 'text-amber-500'
                    : 'text-rose-500'
                }`}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-black text-slate-900 tracking-tight leading-none">
                {metrics.overallScore}%
              </span>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                Ready
              </span>
            </div>
          </div>
        </div>

        {/* Required Documents Breakdown Grid */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* TIC Document Card */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileCheck2 className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-800">Tenant Income Cert (TIC)</span>
                </div>
                <span className="text-xs font-bold text-slate-900">
                  {metrics.ticStats.complianceRate}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                HUD / LIHTC tenant qualification
              </p>
            </div>

            <div className="mt-3">
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden flex">
                <div 
                  className="bg-emerald-500 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.ticStats.verified / (metrics.totalClients || 1)) * 100}%` }} 
                  title={`${metrics.ticStats.verified} Verified`}
                />
                <div 
                  className="bg-blue-400 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.ticStats.submitted / (metrics.totalClients || 1)) * 100}%` }} 
                  title={`${metrics.ticStats.submitted} In Review`}
                />
                <div 
                  className="bg-amber-400 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.ticStats.pending / (metrics.totalClients || 1)) * 100}%` }} 
                  title={`${metrics.ticStats.pending} Pending Signature`}
                />
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-600 font-medium mt-2">
                <span className="text-emerald-700 font-semibold">{metrics.ticStats.verified} verified</span>
                <span className="text-slate-400">•</span>
                <span className="text-amber-700">{metrics.ticStats.pending + metrics.ticStats.submitted} in review</span>
                <span className="text-slate-400">•</span>
                <span className="text-rose-600 font-semibold">{metrics.ticStats.missing} missing</span>
              </div>
            </div>
          </div>

          {/* Form W-9 Document Card */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileSignature className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-800">IRS Form W-9</span>
                </div>
                <span className="text-xs font-bold text-slate-900">
                  {metrics.w9Stats.complianceRate}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                TIN & taxpayer legal certification
              </p>
            </div>

            <div className="mt-3">
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden flex">
                <div 
                  className="bg-emerald-500 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.w9Stats.verified / (metrics.totalClients || 1)) * 100}%` }} 
                  title={`${metrics.w9Stats.verified} Verified`}
                />
                <div 
                  className="bg-blue-400 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.w9Stats.submitted / (metrics.totalClients || 1)) * 100}%` }} 
                  title={`${metrics.w9Stats.submitted} In Review`}
                />
                <div 
                  className="bg-amber-400 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.w9Stats.pending / (metrics.totalClients || 1)) * 100}%` }} 
                  title={`${metrics.w9Stats.pending} Pending Signature`}
                />
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-600 font-medium mt-2">
                <span className="text-emerald-700 font-semibold">{metrics.w9Stats.verified} verified</span>
                <span className="text-slate-400">•</span>
                <span className="text-amber-700">{metrics.w9Stats.pending + metrics.w9Stats.submitted} in review</span>
                <span className="text-slate-400">•</span>
                <span className="text-rose-600 font-semibold">{metrics.w9Stats.missing} missing</span>
              </div>
            </div>
          </div>
        </div>

        {/* Readiness Status Bar / Action Summary */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 text-slate-600">
            {metrics.actionRequiredCount > 0 ? (
              <span className="inline-flex items-center text-rose-600 font-medium">
                <AlertTriangle className="w-4 h-4 mr-1.5 shrink-0" />
                {metrics.actionRequiredCount} file{metrics.actionRequiredCount > 1 ? 's' : ''} require document action before federal audit clearance
              </span>
            ) : (
              <span className="inline-flex items-center text-emerald-600 font-medium">
                <CheckCircle2 className="w-4 h-4 mr-1.5 shrink-0" />
                All client intake files meet mandatory TIC & W-9 requirements
              </span>
            )}
          </div>

          <button
            id="toggle-compliance-checklist"
            onClick={() => setExpanded(!expanded)}
            className="inline-flex items-center font-bold text-blue-600 hover:text-blue-800 transition-colors py-1 px-2 -ml-2 rounded hover:bg-blue-50 self-start sm:self-auto"
          >
            <span>{expanded ? 'Hide Document Audit' : 'Inspect File Checklist'}</span>
            {expanded ? (
              <ChevronUp className="w-4 h-4 ml-1" />
            ) : (
              <ChevronDown className="w-4 h-4 ml-1" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Document Checklist Section */}
      {expanded && (
        <div className="bg-slate-50/70 p-5 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center space-x-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Filter Files:</span>
              <div className="flex bg-slate-200/70 p-0.5 rounded-lg ml-2">
                <button
                  onClick={() => setFilterMode('all')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                    filterMode === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({clients.length})
                </button>
                <button
                  onClick={() => setFilterMode('action_needed')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                    filterMode === 'action_needed'
                      ? 'bg-white text-rose-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Action Required ({metrics.actionRequiredCount})
                </button>
                <button
                  onClick={() => setFilterMode('compliant')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                    filterMode === 'compliant'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Compliant ({metrics.fullyCompliantCount})
                </button>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Click status badges to cycle document verification state.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white overflow-hidden shadow-xs">
            {filteredClients.map((client) => {
              const clientScore = calculateClientScore(client);
              return (
                <div
                  key={client.id}
                  className="p-3.5 hover:bg-slate-50/80 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-700 border border-slate-200">
                      {client.firstName[0]}{client.lastName[0]}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {client.firstName} {client.lastName}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                          {client.id}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {client.complianceNotes || 'Standard intake review'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    {/* TIC Document Status Toggle */}
                    <div className="flex flex-col items-start md:items-end">
                      <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-0.5">
                        TIC Status
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCycleStatus(client.id, `${client.firstName} ${client.lastName}`, 'TIC', client.ticStatus)}
                        className="hover:scale-105 active:scale-95 transition-transform"
                        title="Click to cycle status"
                      >
                        {getDocStatusBadge(client.ticStatus)}
                      </button>
                    </div>

                    {/* W-9 Document Status Toggle */}
                    <div className="flex flex-col items-start md:items-end">
                      <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-0.5">
                        W-9 Form
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCycleStatus(client.id, `${client.firstName} ${client.lastName}`, 'W-9', client.w9Status)}
                        className="hover:scale-105 active:scale-95 transition-transform"
                        title="Click to cycle status"
                      >
                        {getDocStatusBadge(client.w9Status)}
                      </button>
                    </div>

                    {/* Score Bar */}
                    <div className="flex flex-col items-center min-w-[50px] pl-2 border-l border-slate-200">
                      <span className={`text-sm font-black ${
                        clientScore >= 80 ? 'text-emerald-600' : clientScore >= 50 ? 'text-amber-600' : 'text-rose-600'
                      }`}>
                        {clientScore}%
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                        Score
                      </span>
                    </div>

                    {/* Action button */}
                    {(client.ticStatus !== 'verified' || client.w9Status !== 'verified') && (
                      <div className="flex space-x-1 pl-2">
                        {client.ticStatus !== 'verified' && (
                          <button
                            onClick={() => handleQuickVerify(client.id, `${client.firstName} ${client.lastName}`, 'TIC')}
                            className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
                            title="Verify TIC"
                          >
                            Verify TIC
                          </button>
                        )}
                        {client.w9Status !== 'verified' && (
                          <button
                            onClick={() => handleQuickVerify(client.id, `${client.firstName} ${client.lastName}`, 'W-9')}
                            className="px-2 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
                            title="Verify W-9"
                          >
                            Verify W-9
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

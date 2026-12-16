import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Send, 
  ShieldCheck, 
  XCircle, 
  AlertTriangle, 
  FileText, 
  Check, 
  ChevronRight, 
  UserCheck, 
  ArrowRight,
  Sparkles,
  Info
} from 'lucide-react';
import { Client } from '../types';
import { submitClientToCompliance, updateClientComplianceDecision } from '../store';

interface ComplianceLifecycleProgressBarProps {
  client: Client;
  onRefresh?: () => void;
  onLaunchTicModal?: () => void;
}

export const ComplianceLifecycleProgressBar: React.FC<ComplianceLifecycleProgressBarProps> = ({
  client,
  onRefresh,
  onLaunchTicModal
}) => {
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [showDecisionModal, setShowDecisionModal] = useState<null | 'approved' | 'denied' | 'needs_review'>(null);
  const [decisionNotes, setDecisionNotes] = useState('');

  // 1. Calculate Required Items completion
  const defaultItems = [
    { id: 'tic', label: 'Tenant Income Certification (TIC)', passed: client.ticStatus === 'verified' },
    { id: 'w9', label: 'IRS Form W-9', passed: client.w9Status === 'verified' },
    { id: 'sam', label: 'SAM.gov Debarment Clearance', passed: client.samVerification?.status === 'passed' },
    { id: 'hud', label: 'HUD.gov Eligibility Verification', passed: client.hudVerification?.status === 'passed' }
  ];

  const generatedItems = (client.generatedChecklistItems || []).map(item => ({
    id: item.id,
    label: item.label,
    passed: !!item.passed
  }));

  const allItems = [...defaultItems, ...generatedItems];
  const totalItemsCount = allItems.length;
  const passedItemsCount = allItems.filter(i => i.passed).length;
  const itemsProgressPercent = totalItemsCount > 0 
    ? Math.round((passedItemsCount / totalItemsCount) * 100) 
    : 0;

  // 2. Stage 2: Action Submitted to Compliance
  const isSubmittedToCompliance = !!client.submittedToComplianceAt || client.status === 'needs_review' || client.status === 'approved';
  const submissionDateFormatted = client.submittedToComplianceAt 
    ? new Date(client.submittedToComplianceAt).toLocaleDateString()
    : (client.status === 'approved' || client.status === 'needs_review')
      ? new Date(client.createdAt).toLocaleDateString()
      : null;

  // 3. Stage 3: Approval / Denial
  const isApproved = client.status === 'approved';
  const isDenied = client.status === 'denied' || client.status === 'over income' || (client.status as any) === 'over_income';
  const isNeedsReview = client.status === 'needs_review';
  const isPending = client.status === 'pending';

  // Overall step number (1 = Required Items, 2 = Submitted, 3 = Approved/Denied)
  const currentStep = (isApproved || isDenied) ? 3 : isSubmittedToCompliance ? 2 : 1;

  const handleSubmitToCompliance = () => {
    submitClientToCompliance(client.id, submissionNotes.trim() || undefined);
    setShowSubmitModal(false);
    setSubmissionNotes('');
    if (onRefresh) onRefresh();
  };

  const handleRecordDecision = () => {
    if (!showDecisionModal) return;
    updateClientComplianceDecision(client.id, showDecisionModal, decisionNotes.trim() || undefined);
    setShowDecisionModal(null);
    setDecisionNotes('');
    if (onRefresh) onRefresh();
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
      {/* Top Banner */}
      <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-teal-400">Lifecycle Workflow</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-slate-200 border border-white/10">
                Step {currentStep} of 3
              </span>
            </div>
            <h3 className="text-base font-bold text-white tracking-tight mt-0.5">
              Compliance Review &amp; Certification Progress
            </h3>
          </div>
        </div>

        {/* Global Progress Bar Bar */}
        <div className="flex items-center space-x-4">
          <div className="w-36 sm:w-48 bg-slate-800/80 rounded-full h-2.5 p-0.5 border border-slate-700">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                isApproved ? 'bg-emerald-400' :
                isDenied ? 'bg-rose-400' :
                isSubmittedToCompliance ? 'bg-indigo-400' : 'bg-teal-400'
              }`}
              style={{ width: `${currentStep === 3 ? 100 : currentStep === 2 ? 66 : Math.max(20, Math.round(itemsProgressPercent * 0.33))}%` }}
            />
          </div>
          <span className="text-xs font-black text-teal-300">
            {currentStep === 3 ? (isApproved ? '100% APPROVED' : 'DECIDED') : currentStep === 2 ? 'IN REVIEW' : `${itemsProgressPercent}% PREPARED`}
          </span>
        </div>
      </div>

      {/* 3 Detailed Progress Stages */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {/* Connector Line behind steps for desktop */}
          <div className="hidden md:block absolute top-7 left-12 right-12 h-1 bg-slate-100 z-0" />

          {/* STAGE 1: REQUIRED ITEMS */}
          <div className={`relative z-10 flex flex-col p-4 rounded-xl border transition-all ${
            itemsProgressPercent === 100
              ? 'bg-emerald-50/50 border-emerald-200'
              : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${
                  itemsProgressPercent === 100
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-indigo-600 text-white'
                }`}>
                  {itemsProgressPercent === 100 ? <Check className="w-4 h-4 stroke-[3]" /> : '1'}
                </div>
                <h4 className="font-bold text-sm text-slate-900">1. Required Items</h4>
              </div>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                itemsProgressPercent === 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {passedItemsCount}/{totalItemsCount} Verified
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              Required document checklist including TIC, W-9, income verifications, and HUD/SAM checks.
            </p>

            {/* Checklist items mini progress */}
            <div className="space-y-1.5 mb-4 flex-1">
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300" 
                  style={{ width: `${itemsProgressPercent}%` }} 
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 font-medium">
                <span>{itemsProgressPercent}% Complete</span>
                <span>{totalItemsCount - passedItemsCount} pending</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-medium">
                {itemsProgressPercent === 100 ? 'All items cleared' : 'Items need audit sign-off'}
              </span>
              {onLaunchTicModal && (
                <button
                  type="button"
                  onClick={onLaunchTicModal}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center"
                >
                  <span>Launch TIC</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* STAGE 2: ACTION SUBMITTED TO COMPLIANCE */}
          <div className={`relative z-10 flex flex-col p-4 rounded-xl border transition-all ${
            isSubmittedToCompliance
              ? 'bg-blue-50/50 border-blue-200'
              : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${
                  isSubmittedToCompliance
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {isSubmittedToCompliance ? <Send className="w-3.5 h-3.5" /> : '2'}
                </div>
                <h4 className="font-bold text-sm text-slate-900">2. Action Submitted</h4>
              </div>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                isSubmittedToCompliance ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
              }`}>
                {isSubmittedToCompliance ? 'Submitted to Compliance' : 'Pending Submission'}
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              Official transmission of household file to supervisory compliance queue for forensic audit.
            </p>

            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 mb-4 flex-1">
              <div className="text-[11px] font-semibold text-slate-700 flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>
                  {submissionDateFormatted ? `Submitted: ${submissionDateFormatted}` : 'Awaiting file packet submission'}
                </span>
              </div>
              {client.complianceSubmissionNotes && (
                <p className="text-[10px] text-slate-500 mt-1 italic line-clamp-2">
                  "{client.complianceSubmissionNotes}"
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                  isSubmittedToCompliance
                    ? 'bg-white border border-blue-300 text-blue-700 hover:bg-blue-50'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>{isSubmittedToCompliance ? 'Update Submission Notes' : 'Submit to Compliance'}</span>
              </button>
            </div>
          </div>

          {/* STAGE 3: APPROVAL / DENIAL */}
          <div className={`relative z-10 flex flex-col p-4 rounded-xl border transition-all ${
            isApproved
              ? 'bg-emerald-50/70 border-emerald-300'
              : isDenied
              ? 'bg-rose-50/70 border-rose-300'
              : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${
                  isApproved ? 'bg-emerald-600 text-white shadow-xs' :
                  isDenied ? 'bg-rose-600 text-white shadow-xs' :
                  'bg-slate-200 text-slate-600'
                }`}>
                  {isApproved ? <CheckCircle2 className="w-4 h-4" /> :
                   isDenied ? <XCircle className="w-4 h-4" /> : '3'}
                </div>
                <h4 className="font-bold text-sm text-slate-900">3. Approval / Denial</h4>
              </div>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                isApproved ? 'bg-emerald-100 text-emerald-800' :
                isDenied ? 'bg-rose-100 text-rose-800' :
                isNeedsReview ? 'bg-purple-100 text-purple-800' :
                'bg-slate-100 text-slate-600'
              }`}>
                {isApproved ? 'Approved & Certified' :
                 isDenied ? 'Denied / Ineligible' :
                 isNeedsReview ? 'Needs Review' : 'Pending Determination'}
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              Final compliance determination signed by authorized compliance supervisor.
            </p>

            <div className={`rounded-lg p-2.5 border mb-4 flex-1 ${
              isApproved ? 'bg-emerald-100/50 border-emerald-200 text-emerald-900' :
              isDenied ? 'bg-rose-100/50 border-rose-200 text-rose-900' :
              'bg-slate-50 border-slate-100 text-slate-700'
            }`}>
              <div className="text-[11px] font-bold flex items-center space-x-1.5">
                {isApproved ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Eligible &amp; Approved</span>
                  </>
                ) : isDenied ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    <span>Ineligible / Denied</span>
                  </>
                ) : (
                  <>
                    <Info className="w-3.5 h-3.5 text-slate-500" />
                    <span>Awaiting Supervisor Sign-Off</span>
                  </>
                )}
              </div>
              <p className="text-[10px] text-slate-600 mt-1 line-clamp-2">
                {client.complianceNotes || 'Pending supervisor decision review.'}
              </p>
            </div>

            {/* Supervisor Action Decision Buttons */}
            <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowDecisionModal('approved')}
                className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1 shadow-xs"
              >
                <Check className="w-3 h-3" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDecisionModal('needs_review')}
                className="py-1.5 px-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg text-xs font-bold transition-all"
                title="Flag for further review or document correction"
              >
                Review
              </button>
              <button
                type="button"
                onClick={() => setShowDecisionModal('denied')}
                className="py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-all"
                title="Deny file for non-compliance or over income"
              >
                Deny
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Submit to Compliance */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Send className="w-4 h-4 text-blue-400" />
                <h3 className="font-bold text-sm">Submit to Compliance Review</h3>
              </div>
              <button 
                onClick={() => setShowSubmitModal(false)}
                className="text-slate-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Submission Notes for Compliance Officer
                </label>
                <textarea
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="Enter audit highlights, income verifications attached, or special household considerations..."
                  rows={3}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-100 text-xs text-blue-800">
                <p className="font-bold">Summary of Household Submission:</p>
                <p className="mt-0.5">• Client: {client.firstName} {client.lastName} ({client.id})</p>
                <p>• Verified Checklist Items: {passedItemsCount} of {totalItemsCount}</p>
                <p>• Annual Income: ${client.annualIncome?.toLocaleString()} (Household: {client.householdSize})</p>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitToCompliance}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Confirm Submission</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Record Compliance Decision (Approve / Deny / Needs Review) */}
      {showDecisionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className={`px-5 py-4 text-white flex justify-between items-center ${
              showDecisionModal === 'approved' ? 'bg-emerald-800' :
              showDecisionModal === 'denied' ? 'bg-rose-800' : 'bg-purple-800'
            }`}>
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4" />
                <h3 className="font-bold text-sm">
                  {showDecisionModal === 'approved' ? 'Record Compliance Approval' :
                   showDecisionModal === 'denied' ? 'Record Compliance Denial' : 'Flag for Further Review'}
                </h3>
              </div>
              <button 
                onClick={() => setShowDecisionModal(null)}
                className="text-white/80 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Determination Notes &amp; Findings
                </label>
                <textarea
                  value={decisionNotes}
                  onChange={(e) => setDecisionNotes(e.target.value)}
                  placeholder="Enter supervisory rationale, certificate reference, or reason for denial/review..."
                  rows={3}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
                />
              </div>

              <div className={`p-3 rounded-lg border text-xs ${
                showDecisionModal === 'approved' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
                showDecisionModal === 'denied' ? 'bg-rose-50 border-rose-200 text-rose-900' :
                'bg-purple-50 border-purple-200 text-purple-900'
              }`}>
                <p className="font-bold">
                  {showDecisionModal === 'approved' && 'Confirming this action marks the file as Compliant and Approved.'}
                  {showDecisionModal === 'denied' && 'Confirming this action marks the file as Denied / Ineligible.'}
                  {showDecisionModal === 'needs_review' && 'Confirming this action returns the file to the case manager queue.'}
                </p>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDecisionModal(null)}
                  className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRecordDecision}
                  className={`px-4 py-1.5 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-xs ${
                    showDecisionModal === 'approved' ? 'bg-emerald-600 hover:bg-emerald-700' :
                    showDecisionModal === 'denied' ? 'bg-rose-600 hover:bg-rose-700' :
                    'bg-purple-600 hover:bg-purple-700'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Decision</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ClipboardCheck, 
  Clock, 
  ArrowRight, 
  ShieldAlert, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Building, 
  Users, 
  DollarSign, 
  Calendar, 
  Eye, 
  ExternalLink,
  Filter,
  CheckSquare,
  Sparkles
} from 'lucide-react';
import { useClients, updateClient, updateDocumentStatus } from '../store';
import { Client } from '../types';
import { OfficialTicDocument } from './OfficialTicDocument';
import { DocumentReviewApprovalModal } from './DocumentReviewApprovalModal';

interface PendingComplianceReviewsWidgetProps {
  onSelectClient?: (client: Client) => void;
  className?: string;
  compact?: boolean;
}

export const PendingComplianceReviewsWidget: React.FC<PendingComplianceReviewsWidgetProps> = ({
  onSelectClient,
  className = '',
  compact = false
}) => {
  const navigate = useNavigate();
  const clients = useClients();
  const [filterProgram, setFilterProgram] = useState<string>('ALL');
  const [inspectingClient, setInspectingClient] = useState<Client | null>(null);
  const [reviewDocTarget, setReviewDocTarget] = useState<{ client: Client; docTitle: string; docType: string } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Filter for TICs that are in "Pending Review" status
  // Either status is 'pending'/'needs_review' or ticStatus is 'submitted'/'pending'
  const pendingTics = clients.filter(client => {
    const isPendingStatus = 
      client.status === 'pending' || 
      client.status === 'needs_review' || 
      client.ticStatus === 'submitted' ||
      client.ticStatus === 'pending';
    
    // Must have a TIC submitted or pending review
    const hasTicPending = client.ticStatus === 'submitted' || client.ticStatus === 'pending' || client.status === 'pending';

    if (!isPendingStatus && !hasTicPending) return false;

    if (filterProgram !== 'ALL') {
      const clientPrograms = client.programs || (client.program ? [client.program] : []);
      return clientPrograms.some(p => p.toLowerCase().includes(filterProgram.toLowerCase()));
    }
    return true;
  });

  const showToast = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3000);
  };

  const handleJumpToReview = (client: Client) => {
    if (onSelectClient) {
      onSelectClient(client);
    } else {
      navigate(`/certifications?review=${encodeURIComponent(client.id)}`);
      // Scroll to certification progress engine if already on certifications page
      setTimeout(() => {
        document.getElementById('certification-engine-area')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  };

  const handleQuickApprove = (client: Client, e: React.MouseEvent) => {
    e.stopPropagation();
    updateClient(client.id, {
      status: 'approved',
      ticStatus: 'verified',
      complianceNotes: `Approved by Compliance Supervisor on ${new Date().toLocaleDateString()}`
    });
    updateDocumentStatus(client.id, 'TIC', 'verified', 'Verified by Supervisor from Pending Reviews');
    showToast(`Approved TIC for ${client.firstName} ${client.lastName}`);
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden ${className}`}>
      {/* Toast Feedback */}
      {actionFeedback && (
        <div className="bg-emerald-600 text-white text-xs py-2 px-4 flex items-center justify-between font-semibold animate-in fade-in">
          <span>{actionFeedback}</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
        </div>
      )}

      {/* Header */}
      <div className="p-6 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-amber-100 text-amber-700 rounded-lg">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Supervisor Action Required
            </span>
            <span className="text-xs font-mono text-slate-400">• Priority Review Queue</span>
          </div>
          <h2 className="text-lg font-black text-slate-900 mt-1 flex items-center">
            <span>Pending Compliance Reviews</span>
            <span className="ml-2.5 px-2.5 py-0.5 bg-amber-500 text-white text-xs font-black rounded-full shadow-xs">
              {pendingTics.length} Pending
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tenant Income Certifications (TIC) awaiting supervisory review, audit check-off, and final regulatory approval.
          </p>
        </div>

        {/* Program Filter */}
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs font-bold text-slate-600">Program:</span>
          <select
            value={filterProgram}
            onChange={(e) => setFilterProgram(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="ALL">All Programs ({pendingTics.length})</option>
            <option value="LIHTC">LIHTC § 42</option>
            <option value="Section 8">HUD Section 8</option>
            <option value="Bond">Tax-Exempt Bond</option>
            <option value="HOME">HOME</option>
          </select>
        </div>
      </div>

      {/* Review Queue Summary Metric Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-100 border-b border-slate-200 bg-slate-50/40 text-xs">
        <div className="p-3.5 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Pending TICs</span>
          <span className="text-lg font-black text-amber-600">{pendingTics.length}</span>
        </div>
        <div className="p-3.5 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Under 60% AMI Cap</span>
          <span className="text-lg font-black text-slate-800">
            {pendingTics.filter(c => c.annualIncome <= 45000).length}
          </span>
        </div>
        <div className="p-3.5 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Avg Wait Queue</span>
          <span className="text-lg font-black text-slate-800">1.4 Days</span>
        </div>
        <div className="p-3.5 text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Supervisor Role</span>
          <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded inline-block mt-1">
            Ready for Sign-off
          </span>
        </div>
      </div>

      {/* List of Pending Review TICs */}
      {pendingTics.length === 0 ? (
        <div className="p-12 text-center text-slate-500">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <p className="font-bold text-slate-800 text-sm">All Compliance Reviews Cleared</p>
          <p className="text-xs text-slate-400 mt-1">No Tenant Income Certifications currently require supervisory review.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {pendingTics.map((client, idx) => {
            const programs = client.programs || (client.program ? [client.program] : ['LIHTC § 42']);
            const submissionDate = client.createdAt 
              ? new Date(client.createdAt).toLocaleDateString()
              : new Date(Date.now() - 86400000).toLocaleDateString();

            return (
              <div 
                key={client.id}
                className={`p-4 sm:p-5 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  idx % 2 === 0 
                    ? 'bg-white hover:bg-slate-50/80 border-l-4 border-l-amber-500' 
                    : 'bg-slate-50/60 hover:bg-slate-100/70 border-l-4 border-l-teal-500'
                }`}
              >
                {/* Left: Applicant & Unit Details */}
                <div className="flex items-start space-x-3 flex-1">
                  <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-black text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    {client.firstName[0]}{client.lastName[0]}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-slate-900">
                        {client.firstName} {client.lastName}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {client.id}
                      </span>
                      <span className="text-[10px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                        {client.unitNumber || 'Unit 302'}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase bg-amber-100 text-amber-900 border border-amber-200">
                        <Clock className="w-3 h-3 mr-1 text-amber-600" />
                        Pending Review
                      </span>
                    </div>

                    {/* Program Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] font-bold uppercase text-slate-400">Programs:</span>
                      {programs.map(prog => (
                        <span 
                          key={prog} 
                          className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                        >
                          {prog}
                        </span>
                      ))}
                    </div>

                    {/* Pending Documents Chips - Clicking opens Document Review & Approval modal directly */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                      <span className="text-[10px] font-bold uppercase text-slate-400">Review Document:</span>
                      
                      {/* TIC Pending Chip */}
                      <button
                        type="button"
                        onClick={() => setReviewDocTarget({ client, docTitle: 'Tenant Income Certification (TIC)', docType: 'TIC' })}
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 transition-colors shadow-2xs cursor-pointer"
                        title="Click to open Document Review & Approval modal for TIC"
                      >
                        <FileText className="w-3 h-3 mr-1 text-amber-600" />
                        <span>TIC ({client.ticStatus})</span>
                      </button>

                      {/* W-9 Pending Chip */}
                      <button
                        type="button"
                        onClick={() => setReviewDocTarget({ client, docTitle: 'IRS Form W-9', docType: 'W-9' })}
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors shadow-2xs cursor-pointer ${
                          client.w9Status === 'verified'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                        title="Click to open Document Review & Approval modal for W-9"
                      >
                        <FileText className="w-3 h-3 mr-1 text-rose-600" />
                        <span>W-9 ({client.w9Status})</span>
                      </button>

                      {/* Any generated checklist documents */}
                      {(client.generatedChecklistItems || []).slice(0, 2).map((gDoc: any) => (
                        <button
                          key={gDoc.id}
                          type="button"
                          onClick={() => setReviewDocTarget({ client, docTitle: gDoc.label, docType: gDoc.label })}
                          className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 transition-colors shadow-2xs cursor-pointer"
                          title="Click to open Document Review & Approval modal"
                        >
                          <FileText className="w-3 h-3 mr-1 text-teal-600" />
                          <span>{gDoc.label.replace(' Verification Form', '').replace(' Form', '')}</span>
                        </button>
                      ))}
                    </div>

                    {/* Meta info: Income & Household */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                      <div className="flex items-center space-x-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span><strong>{client.householdSize}</strong> Member(s)</span>
                      </div>
                      <div className="flex items-center space-x-1 font-mono">
                        <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-bold text-slate-800">${client.annualIncome.toLocaleString()}/yr</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Submitted: <strong>{submissionDate}</strong></span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 self-end md:self-center">
                  {/* Direct Document Review & Approval Modal Trigger */}
                  <button
                    type="button"
                    onClick={() => setReviewDocTarget({ client, docTitle: 'Tenant Income Certification (TIC)', docType: 'TIC' })}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition-colors shadow-2xs"
                    title="Open Document Review & Approval modal directly"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Review Doc</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInspectingClient(client)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center transition-colors"
                    title="Quick inspect TIC Blob Document"
                  >
                    <Eye className="w-3.5 h-3.5 mr-1 text-blue-600" />
                    Inspect TIC
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleQuickApprove(client, e)}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center transition-colors"
                    title="Quick approve TIC with supervisor sign-off"
                  >
                    <CheckSquare className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    Sign-off
                  </button>

                  {/* Primary "Jump Directly to Review" Button */}
                  <button
                    type="button"
                    onClick={() => handleJumpToReview(client)}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider inline-flex items-center space-x-1.5 shadow-md hover:shadow-lg transition-all hover:scale-102"
                  >
                    <span>Review TIC</span>
                    <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal for viewing the TIC Document (Temporary Blob data only) */}
      {inspectingClient && (
        <OfficialTicDocument
          client={inspectingClient}
          onClose={() => setInspectingClient(null)}
        />
      )}

      {/* Document Review & Approval Modal directly for pending documents */}
      {reviewDocTarget && (
        <DocumentReviewApprovalModal
          isOpen={!!reviewDocTarget}
          onClose={() => setReviewDocTarget(null)}
          client={reviewDocTarget.client}
          documentTitle={reviewDocTarget.docTitle}
          docType={reviewDocTarget.docType}
          onDecisionComplete={(decision, notes) => {
            showToast(`Decision recorded: ${decision.toUpperCase()} for ${reviewDocTarget.client.firstName} ${reviewDocTarget.client.lastName}`);
            setReviewDocTarget(null);
          }}
        />
      )}
    </div>
  );
};

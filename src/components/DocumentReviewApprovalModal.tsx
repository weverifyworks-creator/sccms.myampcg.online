import React, { useState } from 'react';
import { 
  X, 
  Check, 
  AlertTriangle, 
  XCircle, 
  FileText, 
  Printer, 
  ShieldCheck, 
  Clock, 
  Building, 
  DollarSign, 
  User, 
  HelpCircle,
  Sparkles,
  Info
} from 'lucide-react';
import { Client } from '../types';
import { recordDocumentReviewDecision } from '../store';

export interface DocumentReviewApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client;
  documentTitle: string;
  docType?: string;
  initialNotes?: string;
  onDecisionComplete?: (decision: 'approved' | 'denied' | 'corrections_requested', notes: string) => void;
}

interface ChecklistItem {
  id: string;
  label: string;
  rule: string;
  category: string;
}

export const DocumentReviewApprovalModal: React.FC<DocumentReviewApprovalModalProps> = ({
  isOpen,
  onClose,
  client,
  documentTitle,
  docType = 'TIC',
  initialNotes = '',
  onDecisionComplete
}) => {
  // CRITICAL REQUIREMENT:
  // "Do not auto select the input components selected each field should be blank for selecting upon completion of each required item"
  // All checklist item checkboxes start completely blank/unselected (false).
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [supervisorNotes, setSupervisorNotes] = useState(initialNotes);
  const [activeTab, setActiveTab] = useState<'document' | 'differentials'>('document');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  // Determine standard checklist items for this document type
  const checklistItems: ChecklistItem[] = [
    {
      id: 'chk-identity',
      label: 'Head of Household Identity & SSN Verification',
      rule: 'Matches government photo ID and intake SSN records (***-**-' + (client.ssnLast4 || 'XXXX') + ')',
      category: 'Identity'
    },
    {
      id: 'chk-household-size',
      label: 'Certified Household Size & Composition',
      rule: `Affidavit confirms ${client.householdSize} resident(s) on file and active lease agreement`,
      category: 'Occupancy'
    },
    {
      id: 'chk-income-calculation',
      label: 'Gross Annual Income Verification Schedule',
      rule: `Certified annualized income of $${client.annualIncome?.toLocaleString()} supported by paystubs/EV`,
      category: 'Income'
    },
    {
      id: 'chk-statutory-limits',
      label: 'Statutory Area Median Income (AMI) Cap Compliance',
      rule: 'Income verified within designated HUD/LIHTC maximum income limit for household size',
      category: 'Compliance'
    },
    {
      id: 'chk-asset-passbook',
      label: 'Asset Threshold & Statutory Passbook Imputation',
      rule: 'Asset verification complete; HUD 0.06% statutory rate imputed where assets exceed $5,000',
      category: 'Assets'
    },
    {
      id: 'chk-signatures-validity',
      label: 'Signatures & 120-Day Execution Period',
      rule: 'All adult household members have signed; verification executed within statutory validity window',
      category: 'Execution'
    },
    {
      id: 'chk-debarment-exclusion',
      label: 'SAM.gov & State Debarment Clearance',
      rule: 'No federal exclusion or debarment records found for any adult household member',
      category: 'Exclusions'
    }
  ];

  const totalItemsCount = checklistItems.length;
  const verifiedCount = Object.values(checkedItems).filter(Boolean).length;
  const allItemsChecked = verifiedCount === totalItemsCount;

  const toggleItem = (id: string) => {
    setCheckedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleDecision = (decision: 'approved' | 'denied' | 'corrections_requested') => {
    setIsSubmitting(true);
    const checkedItemIds = Object.keys(checkedItems).filter(k => checkedItems[k]);
    const trimmedNotes = supervisorNotes.trim();

    recordDocumentReviewDecision(
      client.id,
      documentTitle || docType,
      decision,
      trimmedNotes || undefined,
      checkedItemIds
    );

    if (onDecisionComplete) {
      onDecisionComplete(decision, trimmedNotes);
    }

    setIsSubmitting(false);
    onClose();
  };

  const handlePrint = () => {
    const iframe = document.getElementById('doc-review-preview-iframe') as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.print();
    } else {
      window.print();
    }
  };

  // Generate document HTML content representation for temporary in-memory display
  const documentHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${documentTitle} - ${client.firstName} ${client.lastName}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; background: #fff; line-height: 1.5; }
        .hdr { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
        .hdr h1 { font-size: 18px; margin: 0; text-transform: uppercase; color: #0f172a; font-weight: 800; }
        .hdr .meta { font-size: 11px; color: #64748b; font-weight: bold; margin-top: 4px; }
        .grid-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; margin-bottom: 12px; font-size: 12px; }
        .grid-row { display: flex; justify-content: space-between; margin-bottom: 6px; }
        .grid-row:last-child { margin-bottom: 0; }
        .label { font-weight: bold; color: #475569; }
        .val { font-weight: 800; color: #0f172a; }
        .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #0f172a; margin-top: 14px; margin-bottom: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
        .legal-text { font-size: 11px; color: #475569; line-height: 1.6; }
        .signatures { margin-top: 24px; border-top: 1px dashed #94a3b8; padding-top: 14px; display: flex; justify-content: space-between; }
        .sig-line { width: 200px; border-bottom: 1px solid #000; height: 32px; margin-bottom: 4px; }
        .sig-desc { font-size: 10px; font-weight: bold; }
        .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; background: #f1f5f9; color: #334155; }
      </style>
    </head>
    <body>
      <div class="hdr">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <h1>${documentTitle}</h1>
          <span class="badge">OFFICIAL REGULATORY RECORD</span>
        </div>
        <div class="meta">AMPCG HOUSING COMPLIANCE • SECTION 42 / HUD 4350.3 REV-1 • TENANT FILE AUDIT</div>
      </div>

      <div class="grid-box">
        <div class="grid-row"><span class="label">Head of Household:</span><span class="val">${client.firstName} ${client.lastName}</span></div>
        <div class="grid-row"><span class="label">Client ID / File Ref:</span><span class="val">${client.id}</span></div>
        <div class="grid-row"><span class="label">Designated Unit #:</span><span class="val">${client.unitNumber || 'Unit 402-B'}</span></div>
        <div class="grid-row"><span class="label">Compliance Program(s):</span><span class="val">${(client.programs || [client.program || 'LIHTC § 42']).join(', ')}</span></div>
        <div class="grid-row"><span class="label">Household Size:</span><span class="val">${client.householdSize} Member(s)</span></div>
        <div class="grid-row"><span class="label">Certified Gross Income:</span><span class="val">$${client.annualIncome?.toLocaleString()} / Year</span></div>
      </div>

      <div class="section-title">Certification Schedule &amp; Regulatory Basis</div>
      <p class="legal-text">
        Under penalty of perjury, this document certifies the household eligibility parameters in accordance with Section 42 of the Internal Revenue Code and HUD Handbook 4350.3. Income from all adult household members has been third-party verified, and assets have been calculated with the statutory HUD 0.06% passbook rate.
      </p>

      <div class="signatures">
        <div>
          <div class="sig-line"></div>
          <div class="sig-desc">Tenant / Head of Household Signature</div>
          <div style="font-size: 9px; color: #64748b;">Date: ${new Date(client.createdAt).toLocaleDateString()}</div>
        </div>
        <div>
          <div class="sig-line"></div>
          <div class="sig-desc">Compliance Case Auditor Signature</div>
          <div style="font-size: 9px; color: #64748b;">Date: ${new Date().toLocaleDateString()}</div>
        </div>
      </div>
    </body>
    </html>
  `;

  return (
    <div className="fixed inset-0 z-[120] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[92vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        
        {/* Modal Top Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-teal-400">
                  Supervisor Audit Portal
                </span>
                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center space-x-1">
                  <Clock className="w-3 h-3 mr-1" />
                  <span>Pending Review</span>
                </span>
              </div>
              <h2 className="text-lg font-black tracking-tight text-white mt-0.5 flex items-center">
                <span>Document Review &amp; Approval</span>
                <span className="ml-2 text-xs font-mono font-medium text-slate-400">
                  [{documentTitle}]
                </span>
              </h2>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-teal-300 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition-colors border border-slate-700 shadow-2xs"
              title="Print document preview via temporary blob"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Preview</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Content: Split View */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          
          {/* Left Column (7 cols): Document Inspection (Temporary Blob Viewer) */}
          <div className="lg:col-span-7 flex flex-col bg-slate-100/70 p-4 sm:p-5">
            {/* Document Header Bar */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200 mb-3 shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Document Under Review
                </span>
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>{documentTitle}</span>
                </h3>
              </div>
              <div className="text-right text-xs">
                <span className="text-slate-400 block text-[10px]">Household Member:</span>
                <span className="font-bold text-slate-900">{client.firstName} {client.lastName}</span>
              </div>
            </div>

            {/* In-Memory Document Preview Frame */}
            <div className="flex-1 bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden flex flex-col min-h-[420px]">
              <iframe
                id="doc-review-preview-iframe"
                srcDoc={documentHtml}
                title="Document Review Preview"
                className="w-full flex-1 border-0 min-h-[420px]"
              />
              <div className="p-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span className="flex items-center space-x-1 text-slate-400">
                  <Info className="w-3.5 h-3.5 text-teal-600" />
                  <span>Rendered via secure in-memory temporary blob data</span>
                </span>
                <span className="text-slate-600 font-mono">Status: Awaiting Supervisor Sign-off</span>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Correction & Checklist Items + Decisions */}
          <div className="lg:col-span-5 flex flex-col p-4 sm:p-6 bg-white overflow-y-auto">
            
            {/* Checklist Section Header */}
            <div className="mb-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  <span>Verification &amp; Correction Checklist</span>
                </h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  allItemsChecked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                }`}>
                  {verifiedCount} of {totalItemsCount} Verified
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Fields start blank by default. Check off items as you verify compliance across each required category.
              </p>
            </div>

            {/* Checklist Items Table (Matches CSS selector path for input verification) */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs mb-5 flex-1">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100/80 text-slate-600 font-bold border-b border-slate-200 text-[10px] uppercase tracking-wider">
                      <th className="py-2.5 px-3 w-10 text-center">Done</th>
                      <th className="py-2.5 px-3">Audit Item</th>
                      <th className="py-2.5 px-3 text-right">Category</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {checklistItems.map((item, idx) => {
                      const isChecked = !!checkedItems[item.id];
                      return (
                        <tr 
                          key={item.id}
                          className={`transition-colors ${
                            idx % 2 === 0 
                              ? 'bg-white hover:bg-slate-50' 
                              : 'bg-slate-50/70 hover:bg-slate-100/70'
                          }`}
                        >
                          {/* Checkbox cell matching table > tbody > tr > td > label > input */}
                          <td className="py-2.5 px-3 text-center align-top">
                            <label className="inline-flex items-center justify-center cursor-pointer p-0.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleItem(item.id)}
                                className="w-4 h-4 rounded text-teal-600 border-slate-300 focus:ring-teal-500 transition-colors cursor-pointer"
                              />
                            </label>
                          </td>

                          <td className="py-2.5 px-3">
                            <p className="font-bold text-slate-900 text-xs">{item.label}</p>
                            <p className="text-[11px] text-slate-500 leading-tight mt-0.5">{item.rule}</p>
                          </td>

                          <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isChecked 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {item.category}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Supervisor Audit Notes & Corrections Field */}
            <div className="mb-5 space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                <span>Supervisor Notes / Correction Instructions</span>
                <span className="text-[10px] text-slate-400 font-normal">Included in client file history</span>
              </label>
              <textarea
                value={supervisorNotes}
                onChange={(e) => setSupervisorNotes(e.target.value)}
                placeholder="Enter corrections needed (e.g. 'Paystub #3 missing overtime verification', 'Clarify bank account ending in 4102', or 'Approved per 2026 LIHTC limits')..."
                rows={3}
                className="w-full text-xs p-3 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500 text-slate-900 transition-colors placeholder:text-slate-400"
              />
            </div>

            {/* Decision Action Buttons: Approve / Deny / Request Corrections */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                Record Supervisory Action
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {/* Approve Button */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDecision('approved')}
                  className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-all active:scale-98 disabled:opacity-50"
                  title="Approve document and clear requirement"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>

                {/* Request Corrections Button */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDecision('corrections_requested')}
                  className="py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-all active:scale-98 disabled:opacity-50"
                  title="Flag document as requiring correction by case manager"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Corrections</span>
                </button>

                {/* Deny Button */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDecision('denied')}
                  className="py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-all active:scale-98 disabled:opacity-50"
                  title="Deny document for compliance non-adherence"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Deny</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-1.5 text-slate-500 hover:text-slate-800 text-xs font-bold text-center transition-colors"
              >
                Cancel / Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

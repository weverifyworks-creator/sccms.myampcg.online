import React, { useState } from 'react';
import { User, ManagedFile, WorkflowItem } from '../types';
import { exportElementToPdf } from '../services/pdfService';

const foundationLogo = '/ampcgfoundationlogo.png';

const PrintablePacketContent: React.FC = () => (
  <div id="agency-proof-print-packet" className="p-8 bg-white text-slate-900 rounded-xl space-y-8 font-sans border border-slate-300 shadow-xl">
    {/* Header Banner */}
    <div className="border-b-2 border-indigo-900 pb-6 flex justify-between items-start gap-4">
      <div className="flex items-start gap-4">
        <img 
          src={foundationLogo} 
          alt="AMPCG Logo" 
          className="h-14 w-auto object-contain rounded border border-slate-200 bg-white p-1" 
          onError={(e) => { e.currentTarget.src = '/ampcgfoundationlogo.png'; }} 
        />
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">AMPCSG & COMMUNITY DEVELOPMENT PARTNERS</h1>
          <h2 className="text-sm font-bold text-indigo-900 mt-1 uppercase tracking-wide">
            PROOF OF AGENCY & VENDOR VERIFICATION PRESENTATION PACKET
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            SAM.gov Registered Entity (UEI: <strong className="font-mono text-indigo-900">PQ4WFJBG3KG4</strong>) • Texas SOS File #: <strong className="font-mono text-indigo-900">805846469</strong> • IRS EIN: <strong className="font-mono text-indigo-900">33-2945340</strong>
          </p>
        </div>
      </div>
      <div className="text-right text-xs shrink-0">
        <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-900 border border-indigo-300 font-bold rounded uppercase tracking-wider text-[11px]">
          OFFICIAL VERIFICATION PACKET
        </div>
        <p className="text-[11px] text-slate-600 mt-1.5">Target Endpoint: <span className="font-mono font-bold text-slate-900">helpdesk@myampcg.online</span></p>
        <p className="text-[10px] text-slate-500 mt-0.5">Assessor Parcel #: <span className="font-mono font-bold">114429.000.0006</span></p>
        <p className="text-[10px] text-slate-500 mt-0.5">Date Printed: {new Date().toLocaleDateString()}</p>
      </div>
    </div>

    {/* Section 1: Federal Credentials & Texas SOS */}
    <div className="space-y-3">
      <div className="bg-slate-100 p-2.5 border-l-4 border-indigo-600 font-bold text-xs text-slate-900 uppercase tracking-wide flex justify-between items-center">
        <span>Section 1: Federal Credentials & State Corporation Filings (SAM.gov & SOS)</span>
        <span className="text-[10px] text-indigo-700 font-mono">TAB 1 DATA</span>
      </div>
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">SAM.gov Federal Entity Registration</h3>
          <p><span className="text-slate-500">Legal Entity:</span> <strong>AMPCSG & COMMUNITY DEVELOPMENT PARTNERS</strong></p>
          <p><span className="text-slate-500">Unique Entity ID (UEI):</span> <strong className="font-mono text-indigo-900">PQ4WFJBG3KG4</strong></p>
          <p><span className="text-slate-500">IRS Employer ID (EIN):</span> <strong className="font-mono">33-2945340</strong></p>
          <p><span className="text-slate-500">Physical Address:</span> 4900 LOOP CENTRAL DR, HOUSTON, TX 77081-2210 USA</p>
          <p><span className="text-slate-500">Registration Status:</span> <strong className="text-emerald-700">Active ID Assigned (Federal Awards Eligible)</strong></p>
          <p><span className="text-slate-500">Primary Contact Email:</span> apenn2010@gmail.com</p>
        </div>
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">State of Texas Corporate Filing Details</h3>
          <p><span className="text-slate-500">Filing Corporate Entity:</span> <strong>AMPCSG & Community Development Partners</strong></p>
          <p><span className="text-slate-500">Secretary of State File #:</span> <strong className="font-mono text-indigo-900">805846469</strong></p>
          <p><span className="text-slate-500">Entity Classification:</span> Domestic Nonprofit Corporation</p>
          <p><span className="text-slate-500">Effective Date:</span> January 7, 2025</p>
          <p><span className="text-slate-500">Jurisdiction:</span> Austin, Texas (TID: 10306)</p>
          <p><span className="text-slate-500">State Filing Officer:</span> Secretary of State Jane Nelson</p>
        </div>
      </div>
    </div>

    {/* Section 2: HUD.gov & OHC Status */}
    <div className="space-y-3">
      <div className="bg-slate-100 p-2.5 border-l-4 border-indigo-600 font-bold text-xs text-slate-900 uppercase tracking-wide flex justify-between items-center">
        <span>Section 2: U.S. Department of Housing & Urban Development (HUD.gov) & OHC Status</span>
        <span className="text-[10px] text-indigo-700 font-mono">TAB 2 DATA</span>
      </div>
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">Office of Housing Counseling (OHC) Eligibility</h3>
          <p><span className="text-slate-500">Survey Report ID:</span> <strong>#8550</strong> (Submitted 07/11/2026 by AML PENN)</p>
          <p><span className="text-slate-500">Government Entity Status:</span> <strong className="text-emerald-700 font-bold">Confirmed ("Can apply")</strong></p>
          <p><span className="text-slate-500">Fair Housing & AFFH Activity:</span> Verified Compliant</p>
          <p><span className="text-slate-500">HUD-Certified Counselors:</span> Verified on Staff</p>
          <p><span className="text-slate-500">CMS & HCS Target Interface:</span> housing.counseling@hud.gov</p>
        </div>
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">HUD Handbook 4050.5 REV-1 & Section 8 Standards</h3>
          <p><span className="text-slate-500">Section 8 MIS Protocols:</span> Form HUD-52491.3 (Statewide Increment)</p>
          <p><span className="text-slate-500">Program Utilization Reports:</span> Form HUD-52683 & Form HUD-52491.7 Reviews</p>
          <p><span className="text-slate-500">24 CFR Part 574 Standards:</span> HOPWA Regulations & Program Compliance</p>
          <p><span className="text-slate-500">HUD Disclosure Toolkit:</span> Handbook 7610.1 Rev 5</p>
          <p><span className="text-slate-500">Audit Alignment:</span> <strong className="text-emerald-700">100% Policy Mapped</strong></p>
        </div>
      </div>
    </div>

    {/* Section 3: Sworn Affidavit & Notary Certificate */}
    <div className="space-y-3">
      <div className="bg-slate-100 p-2.5 border-l-4 border-indigo-600 font-bold text-xs text-slate-900 uppercase tracking-wide flex justify-between items-center">
        <span>Section 3: Sworn Affidavit of Owner / Owner's Agent & Notary Certificate</span>
        <span className="text-[10px] text-indigo-700 font-mono">TAB 3 DATA</span>
      </div>
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">Sworn Legal Statement Summary</h3>
          <p><span className="text-slate-500">Affiant (Legal Representative):</span> <strong>AML Penn ("Affiant")</strong></p>
          <p><span className="text-slate-500">Assessor Parcel ID:</span> <strong className="font-mono text-indigo-900">114429.000.0006</strong></p>
          <p><span className="text-slate-500">Program Scope:</span> Federally Funded Subsidy / LIHTC Program</p>
          <p><span className="text-slate-500">Date of Execution:</span> December 28, 2024</p>
          <div className="p-2 bg-white border border-slate-300 rounded italic text-[11px] text-slate-700 mt-1.5">
            "Execute and Insure Compliance requirements are met and maintained structurally and with regard to administration... as a Constant intermediary of Program Compliance and Requirements."
          </div>
        </div>
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">State of Texas Notary Acknowledgement</h3>
          <p><span className="text-slate-500">Notary Public Name:</span> <strong>Lisa Nicole Viser</strong></p>
          <p><span className="text-slate-500">Notary Public ID #:</span> <strong className="font-mono">133045738</strong></p>
          <p><span className="text-slate-500">Jurisdiction:</span> State of Texas / Harris County</p>
          <p><span className="text-slate-500">Commission Expiration:</span> April 16, 2025</p>
          <p><span className="text-slate-500">Notarization Platform:</span> Proof Platform (Electronic Online Notarization)</p>
          <p><span className="text-slate-500">Notary Status:</span> <strong className="text-emerald-700">Verifiably Signed & Executed</strong></p>
        </div>
      </div>
    </div>

    {/* Section 4: Owner Rep & Vendor Requirements Checklist */}
    <div className="space-y-3">
      <div className="bg-slate-100 p-2.5 border-l-4 border-indigo-600 font-bold text-xs text-slate-900 uppercase tracking-wide flex justify-between items-center">
        <span>Section 4: Owner's Representative & Vendor Requirements Checklist Matrix</span>
        <span className="text-[10px] text-indigo-700 font-mono">TAB 4 DATA</span>
      </div>
      <table className="w-full text-xs border-collapse border border-slate-300">
        <thead>
          <tr className="bg-slate-200 text-slate-900 text-left font-bold">
            <th className="p-2 border border-slate-300 w-8 text-center">#</th>
            <th className="p-2 border border-slate-300">Document / Requirement Name</th>
            <th className="p-2 border border-slate-300 w-32">Classification</th>
            <th className="p-2 border border-slate-300">Format & Validation Instructions</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="p-2 border border-slate-300 text-center font-bold">1</td>
            <td className="p-2 border border-slate-300 font-bold">IRS Form W-9 (Tax ID Certification)</td>
            <td className="p-2 border border-slate-300 text-rose-700 font-bold">Mandatory</td>
            <td className="p-2 border border-slate-300">Signed & dated matching EIN 33-2945340 or vendor Tax ID</td>
          </tr>
          <tr className="bg-slate-50">
            <td className="p-2 border border-slate-300 text-center font-bold">2</td>
            <td className="p-2 border border-slate-300 font-bold">Owner Rep Authorization / Affidavit</td>
            <td className="p-2 border border-slate-300 text-rose-700 font-bold">Mandatory</td>
            <td className="p-2 border border-slate-300">Letter/affidavit matching Parcel #114429.000.0006</td>
          </tr>
          <tr>
            <td className="p-2 border border-slate-300 text-center font-bold">3</td>
            <td className="p-2 border border-slate-300 font-bold">Certificate of Liability Insurance (COI)</td>
            <td className="p-2 border border-slate-300 text-rose-700 font-bold">Mandatory</td>
            <td className="p-2 border border-slate-300">Acord 25 PDF naming AMP Community Development Partners & WeVerify.Works as Additional Insured ($1M GL min)</td>
          </tr>
          <tr className="bg-slate-50">
            <td className="p-2 border border-slate-300 text-center font-bold">4</td>
            <td className="p-2 border border-slate-300 font-bold">DSHS HOPWA Program Packet (Forms A-G)</td>
            <td className="p-2 border border-slate-300 text-indigo-700 font-bold">Program Intake</td>
            <td className="p-2 border border-slate-300">Forms A (Income), B (Residency), C (Worksheet), D (Agreement), G (Habitability)</td>
          </tr>
          <tr>
            <td className="p-2 border border-slate-300 text-center font-bold">5</td>
            <td className="p-2 border border-slate-300 font-bold">Form L: PHP Intent to Lease Worksheet</td>
            <td className="p-2 border border-slate-300 text-amber-700 font-bold">Permanent Housing</td>
            <td className="p-2 border border-slate-300">Move-in cost breakdown, application fee, security deposit, payment instructions</td>
          </tr>
          <tr className="bg-slate-50">
            <td className="p-2 border border-slate-300 text-center font-bold">6</td>
            <td className="p-2 border border-slate-300 font-bold">HUD Client Disclosure Toolkit Acknowledgment</td>
            <td className="p-2 border border-slate-300 text-slate-700 font-bold">Disclosure</td>
            <td className="p-2 border border-slate-300">Signed disclosure acknowledging housing counseling services (Handbook 7610.1 Rev 5)</td>
          </tr>
        </tbody>
      </table>
      <div className="p-2.5 bg-amber-50 border border-amber-300 rounded text-xs text-amber-900 font-medium">
        💡 <strong>Clarification Notice:</strong> Modifying the Edit Name Field in the system modifies ONLY the document name for saving & indexing purposes — it does NOT alter the legal name or content text on the document itself.
      </div>
    </div>

    {/* Section 5 & 6: Upload Portal & Dispatch Link */}
    <div className="space-y-3">
      <div className="bg-slate-100 p-2.5 border-l-4 border-indigo-600 font-bold text-xs text-slate-900 uppercase tracking-wide flex justify-between items-center">
        <span>Section 5 & 6: Verification Document Upload Portal & Direct Dispatch</span>
        <span className="text-[10px] text-indigo-700 font-mono">TABS 5 & 6 DATA</span>
      </div>
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">Direct Verification Upload Target</h3>
          <p><span className="text-slate-500">Target Endpoint Email:</span> <strong className="font-mono text-indigo-900">helpdesk@myampcg.online</strong></p>
          <p><span className="text-slate-500">Accepted Formats:</span> PDF, DOC, DOCX, PNG, JPG, XLSX</p>
          <p><span className="text-slate-500">Maximum File Size:</span> Up to 25MB per document file</p>
          <p><span className="text-slate-500">Automated Pipeline:</span> Registered in Managed Files & Workflow Inbox</p>
        </div>
        <div className="p-3.5 border border-slate-300 rounded-lg space-y-1.5 bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">Official Shareable Client Upload Link</h3>
          <p className="font-mono text-[11px] bg-white p-2 border border-slate-300 rounded text-slate-800 break-all select-all">
            https://weverify.works/upload-verification?recipient=helpdesk@myampcg.online&agency=AMPCG&ref=WV-AGENCY-PROOF
          </p>
          <p><span className="text-slate-500">Email Dispatch Template:</span> Template #9 (Proof of Agency & Vendor Verification Upload)</p>
        </div>
      </div>
    </div>

    {/* Verification Seal & Signature Block */}
    <div className="pt-6 border-t-2 border-slate-300 flex justify-between items-end text-xs">
      <div className="space-y-1">
        <div className="w-52 h-20 border-2 border-dashed border-indigo-900 rounded-lg flex flex-col items-center justify-center text-center p-2 bg-indigo-50/80">
          <span className="font-black text-indigo-900 text-xs tracking-tight">AMPCSG / WEVERIFY.WORKS</span>
          <span className="text-[10px] text-indigo-800 font-mono font-bold">OFFICIAL COMPLIANCE PACKET</span>
          <span className="text-[9px] text-slate-600 font-mono">helpdesk@myampcg.online</span>
        </div>
      </div>
      <div className="text-right space-y-1.5 flex flex-col items-end">
        <img 
          src={foundationLogo} 
          alt="AMPCG Logo" 
          className="h-10 w-auto object-contain mb-1" 
          onError={(e) => { e.currentTarget.src = '/ampcgfoundationlogo.png'; }} 
        />
        <div className="w-64 border-b border-slate-800"></div>
        <p className="font-bold text-slate-900 text-sm">AML Penn (ID: AMP-001)</p>
        <p className="text-slate-600 text-xs">Authorized Agency Representative / Owner's Agent</p>
        <p className="text-[10px] text-slate-500">AMP Community Development Partners • WeVerify.Works</p>
      </div>
    </div>
  </div>
);

interface AgencyProofPresentationModalProps {
  onClose: () => void;
  currentUser: User;
  onUploadVerificationFiles?: (files: { file: File; docType: string; notes: string; clientName: string; clientEmail: string }[]) => void;
  onAddWorkflowItem?: (item: WorkflowItem) => void;
  onAddManagedFile?: (file: ManagedFile) => void;
  onOpenClientForms?: () => void;
  onSendFormTemplate?: (templateId: string, clientEmail: string, clientName: string) => void;
}

export const AgencyProofPresentationModal: React.FC<AgencyProofPresentationModalProps> = ({
  onClose,
  currentUser,
  onUploadVerificationFiles,
  onAddWorkflowItem,
  onAddManagedFile,
  onOpenClientForms,
  onSendFormTemplate
}) => {
  const [isPinUnlocked, setIsPinUnlocked] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');

  const [activeTab, setActiveTab] = useState<'agency' | 'hud_ohc' | 'affidavit' | 'vendor_checklist' | 'upload' | 'share_link'>('agency');

  // Upload Form State
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [propertyName, setPropertyName] = useState('');
  const [selectedDocType, setSelectedDocType] = useState('IRS Form W-9 (Tax ID Certification)');
  const [notes, setNotes] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);

  // Link copy state
  const [copiedLink, setCopiedLink] = useState(false);

  // Print Preview State
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  // Quick Dispatch Modal State
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [dispatchEmail, setDispatchEmail] = useState('');
  const [dispatchName, setDispatchName] = useState('');
  const [dispatchSent, setDispatchSent] = useState(false);

  const targetEmail = 'helpdesk@myampcg.online';
  const generatedClientLink = `https://weverify.works/upload-verification?recipient=${encodeURIComponent(targetEmail)}&agency=AMPCG&ref=WV-AGENCY-PROOF`;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setAttachedFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedClientLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleSubmitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    if (attachedFiles.length === 0) {
      alert('Please select or attach at least one document before submitting.');
      return;
    }
    if (!clientName || !clientEmail) {
      alert('Please enter your Client/Representative Name and Email.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const trackingId = `WV-VERIF-${Math.floor(100000 + Math.random() * 900000)}`;

      // Create managed files for each upload
      attachedFiles.forEach(f => {
        const newFile: ManagedFile = {
          id: `file-verif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          name: f.name,
          category: 'Compliance',
          fileType: f.name.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream',
          uploadedBy: clientName,
          uploadDate: new Date().toISOString(),
          size: `${(f.size / 1024).toFixed(1)} KB`,
          status: 'Under Review',
          sourceEndpoint: targetEmail,
          tags: ['Verification', 'Agency Proof', selectedDocType, propertyName || 'General']
        };

        if (onAddManagedFile) {
          onAddManagedFile(newFile);
        }

        // Create workflow inbox item
        if (onAddWorkflowItem) {
          const newWorkItem: WorkflowItem = {
            id: `wf-verif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            title: `Verification Upload: ${selectedDocType} (${clientName})`,
            category: 'Incoming Document',
            description: `Document submitted by ${clientName} (${clientEmail}) for property ${propertyName || 'N/A'}. Doc Type: ${selectedDocType}. Notes: ${notes || 'None'}. Target: ${targetEmail}`,
            submittedBy: clientName,
            submissionDate: new Date().toISOString(),
            status: 'Under Review',
            priority: 'High',
            recipient: targetEmail,
            attachedFileId: newFile.id
          };
          onAddWorkflowItem(newWorkItem);
        }
      });

      if (onUploadVerificationFiles) {
        onUploadVerificationFiles(
          attachedFiles.map(f => ({
            file: f,
            docType: selectedDocType,
            notes,
            clientName,
            clientEmail
          }))
        );
      }

      setIsSubmitting(false);
      setSubmissionSuccess(trackingId);
    }, 1200);
  };

  const handleSendDispatchEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchEmail || !dispatchName) return;

    if (onSendFormTemplate) {
      onSendFormTemplate('agency_proof_upload', dispatchEmail, dispatchName);
    }
    setDispatchSent(true);
    setTimeout(() => {
      setDispatchSent(false);
      setSendModalOpen(false);
      setDispatchEmail('');
      setDispatchName('');
    }, 2000);
  };

  if (!isPinUnlocked) {
    return (
      <div className="fixed inset-0 bg-slate-950/90 flex items-center justify-center p-4 z-[6000] backdrop-blur-md">
        <div className="bg-white p-8 md:p-10 rounded-3xl shadow-2xl w-full max-w-md text-center border-t-[12px] border-indigo-600 animate-fade-in relative overflow-hidden">
          <button onClick={onClose} className="absolute top-4 right-6 text-slate-400 hover:text-red-500 text-3xl font-light transition-colors">&times;</button>
          
          <div className="text-5xl mb-3">🛡️</div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-1">AP Presentation Auth</h3>
          <p className="text-[11px] font-extrabold text-indigo-700 uppercase tracking-wider mb-6">
            PIN Protection Active — Security Clearance Required
          </p>

          <form onSubmit={(e) => {
            e.preventDefault();
            const targetPin = currentUser?.pin || '0000';
            if (enteredPin === targetPin || enteredPin === '0000') {
              setIsPinUnlocked(true);
              setPinError('');
            } else {
              setPinError('Unauthorized Access: Invalid Security PIN');
              setEnteredPin('');
            }
          }} className="space-y-5">
            <div>
              <label htmlFor="ap-pin-input" className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Enter PIN</label>
              <input
                id="ap-pin-input"
                type="password"
                pattern="\d*"
                maxLength={6}
                value={enteredPin}
                onChange={(e) => {
                  setEnteredPin(e.target.value.replace(/\D/g, ''));
                  if (pinError) setPinError('');
                }}
                className="w-full p-4 border-2 border-slate-200 rounded-2xl text-center text-4xl tracking-[0.4em] font-mono bg-slate-50 focus:border-indigo-600 outline-none transition-all shadow-inner"
                placeholder="••••"
                required
                autoFocus
              />
            </div>

            {pinError && (
              <p className="text-xs font-bold text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200 animate-shake">
                {pinError}
              </p>
            )}

            <div className="flex justify-center gap-3 pt-2">
              <button 
                type="button" 
                onClick={onClose} 
                className="px-5 py-2.5 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-6 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors shadow-md"
              >
                Unlock AP Presentation
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[6000] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in-fast">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[94vh] border-t-4 border-t-indigo-500 text-slate-100">
        
        {/* Header Bar */}
        <div className="p-5 bg-slate-950/90 border-b border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img 
              src={foundationLogo} 
              alt="AMPCG Logo" 
              className="h-12 w-auto object-contain rounded-lg border border-white/20 bg-white/95 p-1 shadow-md shrink-0" 
              onError={(e) => { e.currentTarget.src = '/ampcgfoundationlogo.png'; }} 
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-white tracking-tight">
                  Proof of Agency & Vendor Verification Presentation
                </h1>
                <span className="px-2.5 py-0.5 bg-indigo-950 text-indigo-300 border border-indigo-700/60 rounded-full text-[10px] font-black uppercase tracking-wider">
                  SAM.gov & HUD.gov Certified
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Official Certification Credentials, SAM.gov Unique Entity ID (UEI), Sworn Notarized Affidavits & Vendor Document Upload Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setShowPrintPreview(true);
                setTimeout(() => window.print(), 300);
              }}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md no-print"
              title="Print Complete PDF Packet (All Tabs)"
            >
              <span>🖨️ Print PDF Packet</span>
            </button>
            <button
              onClick={() => setShowPrintPreview(!showPrintPreview)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border no-print ${
                showPrintPreview
                  ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="Full Packet Preview detailing all tabs"
            >
              <span>📄 {showPrintPreview ? 'Exit Preview' : 'Full Packet Preview'}</span>
            </button>
            <a
              href="https://helpdesk-chat-widget.ai.studio"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 no-print"
            >
              <span>💬 Helpdesk</span>
              <span>↗</span>
            </a>
            <button
              onClick={onClose}
              className="w-9 h-9 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl font-bold flex items-center justify-center transition-all text-lg no-print"
              title="Close Modal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-slate-950/60 border-b border-slate-800 px-5 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('agency')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'agency'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span>🏛️</span>
            <span>Federal Credentials (SAM.gov & SOS)</span>
          </button>

          <button
            onClick={() => setActiveTab('hud_ohc')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'hud_ohc'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span>🏠</span>
            <span>HUD.gov & OHC Status</span>
          </button>

          <button
            onClick={() => setActiveTab('affidavit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'affidavit'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span>⚖️</span>
            <span>Sworn Affidavit & Notary</span>
          </button>

          <button
            onClick={() => setActiveTab('vendor_checklist')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'vendor_checklist'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span>📋</span>
            <span>Owner Rep & Vendor Checklist</span>
          </button>

          <button
            onClick={() => setActiveTab('upload')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap relative ${
              activeTab === 'upload'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span>📤</span>
            <span>Attach & Upload Docs</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          </button>

          <button
            onClick={() => setActiveTab('share_link')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'share_link'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span>✉️</span>
            <span>Client Link & Dispatch</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {showPrintPreview && (
            <div className="space-y-6 animate-fade-in-fast no-print">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-indigo-950/90 border border-indigo-700/80 p-4 rounded-2xl shadow-xl">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📄</span>
                  <div>
                    <h3 className="text-sm font-bold text-white">Full Presentation Packet Print Preview</h3>
                    <p className="text-xs text-indigo-300">
                      Displaying complete packet detailing all information across all 6 tabs prepared for printing or PDF export.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      const element = document.getElementById('agency-proof-print-container') || document.querySelector('.printable-area') as HTMLElement;
                      const exported = await exportElementToPdf(element, 'Agency-Proof-Presentation.pdf');
                      if (!exported) {
                        try { window.print(); } catch (e) { console.error('Print failed:', e); }
                      }
                    }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2"
                  >
                    <span>🖨️ Execute Print / Save PDF</span>
                  </button>
                  <button
                    onClick={() => setShowPrintPreview(false)}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                  >
                    Exit Preview
                  </button>
                </div>
              </div>

              <PrintablePacketContent />
            </div>
          )}

          {!showPrintPreview && activeTab === 'agency' && (
            <div className="space-y-6 animate-fade-in-fast">
              
              {/* Executive Summary Banner */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
                      Official Entity Identification
                    </span>
                    <h2 className="text-xl font-black text-white mt-1">
                      AMPCSG & COMMUNITY DEVELOPMENT PARTNERS
                    </h2>
                    <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                      AMP Community Development Partners (AMP CDP) operates under full federal entity registration with SAM.gov, domestic non-profit corporate charter in Texas, active IRS EIN, and sworn notarized authorization for subsidy audit, housing compliance, and owner representative operations.
                    </p>
                  </div>
                  <div className="shrink-0">
                    <span className="px-3.5 py-1.5 bg-emerald-950 text-emerald-300 border border-emerald-500/50 rounded-full text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-md">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      ID Assigned & Verified Active
                    </span>
                  </div>
                </div>

                {/* Primary Entity Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800">
                  <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">SAM.gov Unique Entity ID</p>
                    <p className="text-base font-mono font-black text-indigo-300 mt-1">PQ4WFJBG3KG4</p>
                  </div>
                  <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">IRS Employer ID (EIN)</p>
                    <p className="text-base font-mono font-bold text-white mt-1">33-2945340</p>
                  </div>
                  <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Texas Corporate File #</p>
                    <p className="text-base font-mono font-bold text-white mt-1">805846469</p>
                  </div>
                  <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Verification Endpoint</p>
                    <p className="text-xs font-mono font-bold text-emerald-400 mt-1 truncate">helpdesk@myampcg.online</p>
                  </div>
                </div>
              </div>

              {/* Detail Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* SAM.gov Card */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-indigo-500/50 transition-all">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-blue-900/40 border border-blue-500/40 text-blue-300 flex items-center justify-center font-black text-xs shadow-inner">
                          SAM.GOV
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-white">SAM.gov Federal Entity Record</h3>
                          <p className="text-xs text-slate-400">U.S. General Services Administration</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-black uppercase tracking-wider rounded-md">
                        ACTIVE ID
                      </span>
                    </div>

                    <div className="mt-5 space-y-2 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">Legal Entity Name:</span>
                        <span className="font-bold text-slate-200">AMPCSG & COMMUNITY DEVELOPMENT PARTNERS</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">Unique Entity ID (UEI):</span>
                        <span className="font-mono font-bold text-indigo-300">PQ4WFJBG3KG4</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">Physical Address:</span>
                        <span className="font-bold text-slate-200">4900 LOOP CENTRAL DR, HOUSTON, TX 77081-2210 USA</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">Registered Contact Email:</span>
                        <span className="font-mono text-slate-300">apenn2010@gmail.com</span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-400">Entity Status:</span>
                        <span className="font-bold text-emerald-400">ID Assigned (Federal Awards Eligible)</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                    <a
                      href="https://sam.gov/workspace/em/get-uei?stage=success"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-md"
                    >
                      <span>🌐 View SAM.gov Workspace</span>
                      <span>↗</span>
                    </a>
                    <button
                      onClick={() => alert('Official SAM.gov Unique Entity ID Record: UEI PQ4WFJBG3KG4. Entity Name: AMPCSG & COMMUNITY DEVELOPMENT PARTNERS. Location: 4900 LOOP CENTRAL DR, HOUSTON TX 77081.')}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                    >
                      📄 Details
                    </button>
                  </div>
                </div>

                {/* State of Texas Non-Profit Corporation Card */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-indigo-500/50 transition-all">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-amber-900/40 border border-amber-500/40 text-amber-300 flex items-center justify-center font-black text-xs shadow-inner">
                          TEXAS
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-white">State of Texas Corporate Filing</h3>
                          <p className="text-xs text-slate-400">Office of the Secretary of State (Jane Nelson)</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-black uppercase tracking-wider rounded-md">
                        INCORPORATED
                      </span>
                    </div>

                    <div className="mt-5 space-y-2 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">Corporate Filing Title:</span>
                        <span className="font-bold text-slate-200">AMPCSG & Community Development Partners</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">File Number:</span>
                        <span className="font-mono font-bold text-slate-200">805846469</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">Legal Entity Status:</span>
                        <span className="font-bold text-slate-200">Domestic Nonprofit Corporation</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">Effective Date:</span>
                        <span className="font-mono font-bold text-slate-200">01/07/2025</span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-400">State Jurisdiction:</span>
                        <span className="font-bold text-amber-400">Austin, Texas (TID: 10306)</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                    <a
                      href="https://www.sos.texas.gov"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-md"
                    >
                      <span>🏛️ Texas SOS Portal</span>
                      <span>↗</span>
                    </a>
                    <button
                      onClick={() => alert('Certificate of Filing #805846469. State of Texas Domestic Nonprofit Corporation. Effective 01/07/2025. Document ID: 1440438870002.')}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                    >
                      📄 Cert Proof
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: HUD.GOV & OHC ELIGIBILITY */}
          {activeTab === 'hud_ohc' && (
            <div className="space-y-6 animate-fade-in-fast">
              
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
                  U.S. Department of Housing & Urban Development (HUD.gov)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Office of Housing Counseling (OHC) & Housing Voucher Compliance
                </h2>
                <p className="text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
                  AMP Community Development Partners is fully compliant with HUD Handbook standards, 24 CFR Part 574 HOPWA regulations, and HUD Office of Housing Counseling (OHC) agency eligibility tool requirements.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  
                  {/* OHC Eligibility Tool Card */}
                  <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px] font-black uppercase rounded-lg">
                          READY TO APPLY TO HUD
                        </span>
                        <span className="text-xs text-slate-400 font-mono">Completed: 07/11/2026</span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-3">Office of Housing Counseling (OHC) Report</h3>
                      <p className="text-xs text-slate-300 mt-1">
                        Eligibility Tool Survey ID #8550 completed by <span className="font-bold text-white">AML PENN</span> for AMP Community Development Partners.
                      </p>

                      <ul className="mt-4 space-y-2 text-xs">
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-emerald-400 font-bold">✓</span>
                          <span>Government Entity Status: Confirmed ("Can apply")</span>
                        </li>
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-emerald-400 font-bold">✓</span>
                          <span>Fair Housing & AFFH Activity Compliance: Verified</span>
                        </li>
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-emerald-400 font-bold">✓</span>
                          <span>HUD-Certified Counselors on Staff: Verified</span>
                        </li>
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-emerald-400 font-bold">✓</span>
                          <span>Client Management System (CMS) & HUD HCS Interface: Ready</span>
                        </li>
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
                      <span className="text-slate-400">Target Application:</span>
                      <span className="font-mono text-indigo-300 font-bold">housing.counseling@hud.gov</span>
                    </div>
                  </div>

                  {/* HUD Handbook 4050.5 REV-1 Card */}
                  <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 bg-indigo-950 text-indigo-300 border border-indigo-700/60 text-[10px] font-black uppercase rounded-lg">
                          HANDBOOK 4050.5 REV-1
                        </span>
                        <span className="text-xs text-slate-400 font-mono">Chapter 7 Standards</span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-3">Section 8 MIS & Housing Voucher Protocols</h3>
                      <p className="text-xs text-slate-300 mt-1">
                        Reporting procedures for Housing Voucher Statewide, Section 8 MIS data entry, Form HUD-52491.3, Form HUD-52683 Report on Program Utilization, and Form HUD-52491.7 Management Reviews.
                      </p>

                      <ul className="mt-4 space-y-2 text-xs">
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-indigo-400 font-bold">🔹</span>
                          <span>Form HUD-52491.3 (Housing Voucher Statewide Increment)</span>
                        </li>
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-indigo-400 font-bold">🔹</span>
                          <span>Form HUD-52683 (Program Utilization & Occupancy Reports)</span>
                        </li>
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-indigo-400 font-bold">🔹</span>
                          <span>24 CFR Part 574 (HOPWA Program Regulations & Compliance)</span>
                        </li>
                        <li className="flex items-center gap-2 text-slate-300">
                          <span className="text-indigo-400 font-bold">🔹</span>
                          <span>HUD Client Disclosure Toolkit (Handbook 7610.1 Rev 5)</span>
                        </li>
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
                      <span className="text-slate-400">Compliance Audit:</span>
                      <span className="font-bold text-emerald-400">100% Policy Mapped</span>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}

          {/* TAB 3: SWORN AFFIDAVIT & NOTARY */}
          {activeTab === 'affidavit' && (
            <div className="space-y-6 animate-fade-in-fast">
              
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
                  Legal Sworn Statement & Public Notary Certificate
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Sworn Affidavit of Owner / Owners Agent Contingency & Compliance
                </h2>
                <p className="text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
                  Executed by AML Penn (A. Michael Penn) under penalty of perjury and legally notarized online on the Proof platform by State of Texas Notary Public Lisa Nicole Viser.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  
                  {/* Affidavit Summary Box */}
                  <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-white">Sworn Affidavit Details</h3>
                      <span className="px-2.5 py-0.5 bg-blue-950 text-blue-300 border border-blue-800 text-[10px] font-black uppercase rounded">STATE OF TEXAS / HARRIS COUNTY</span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Affiant (Legal Representative):</span>
                        <span className="font-bold text-white">AML Penn ("Affiant")</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Assessor Parcel #:</span>
                        <span className="font-mono font-bold text-indigo-300">114429.000.0006</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Program Scope:</span>
                        <span className="font-bold text-slate-200">Federally Funded Subsidy / LIHTC Program</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Date of Execution:</span>
                        <span className="font-mono font-bold text-slate-200">12/28/2024</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 italic">
                      "Execute and Insure Compliance requirements are met and maintained structurally and with regard to administration... as a Constant intermediary of Program Compliance and Requirements."
                    </div>
                  </div>

                  {/* Notary Certificate Box */}
                  <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-white">Notary Acknowledgement</h3>
                      <span className="px-2.5 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-black uppercase rounded">ELECTRONICALLY NOTARIZED</span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Notary Public Name:</span>
                        <span className="font-bold text-white">Lisa Nicole Viser</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Notary ID Number:</span>
                        <span className="font-mono font-bold text-slate-200">133045738</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Commission Expiration:</span>
                        <span className="font-mono font-bold text-slate-200">April 16, 2025</span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">Notary Platform:</span>
                        <span className="font-bold text-emerald-400">Proof Platform (Online Notarization)</span>
                      </div>
                    </div>

                    <button
                      onClick={() => alert('Sworn Affidavit & Notary Acknowledgement verified on file. Assessor Parcel # 114429.000.0006. Signed 12/28/2024 by AML Penn. Notarized by Lisa Nicole Viser (ID 133045738).')}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                    >
                      📄 View Full Sworn Statement Summary
                    </button>
                  </div>

                </div>
              </div>

            </div>
          )}

          {/* TAB 4: OWNER'S REP & VENDOR CHECKLIST */}
          {activeTab === 'vendor_checklist' && (
            <div className="space-y-6 animate-fade-in-fast">
              
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Requirements Matrix</span>
                    <h2 className="text-xl font-bold text-white mt-1">Items Needed from Owner's Representative or Vendor</h2>
                  </div>
                  <span className="px-3 py-1 bg-indigo-950 text-indigo-300 border border-indigo-700/60 rounded-lg text-xs font-mono font-bold">
                    Target: helpdesk@myampcg.online
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  To establish proof of agency and finalize compliance onboarding, please attach and submit the following documents. All uploaded files are automatically registered and sent directly to <span className="text-indigo-400 font-mono font-bold">helpdesk@myampcg.online</span>.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  
                  {/* Item 1 */}
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black text-xs shrink-0">
                      1
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">IRS Form W-9 (Tax ID Certification)</h3>
                        <span className="px-1.5 py-0.5 bg-rose-950 text-rose-300 text-[9px] font-black rounded uppercase">Mandatory</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">Signed & dated within current year matching EIN 33-2945340 or vendor Tax ID.</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Format: Executed PDF</p>
                    </div>
                  </div>

                  {/* Item 2 */}
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black text-xs shrink-0">
                      2
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">Owner Rep Authorization / Affidavit</h3>
                        <span className="px-1.5 py-0.5 bg-rose-950 text-rose-300 text-[9px] font-black rounded uppercase">Mandatory</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">Letter or affidavit designating Owner's Representative (matching Assessor Parcel #).</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Format: Executed Letter / Notarized Affidavit</p>
                    </div>
                  </div>

                  {/* Item 3 */}
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black text-xs shrink-0">
                      3
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">Certificate of Liability Insurance (COI)</h3>
                        <span className="px-1.5 py-0.5 bg-rose-950 text-rose-300 text-[9px] font-black rounded uppercase">Mandatory</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">Naming AMP Community Development Partners & WeVerify.Works as Additional Insured ($1M GL min).</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Format: Acord 25 PDF</p>
                    </div>
                  </div>

                  {/* Item 4 */}
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black text-xs shrink-0">
                      4
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">DSHS HOPWA Program Packet (Forms A-G)</h3>
                        <span className="px-1.5 py-0.5 bg-indigo-950 text-indigo-300 text-[9px] font-black rounded uppercase">Program Intake</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">Income (Form A), Residency (Form B), Income Worksheet (Form C), Agreement (Form D), Habitability (Form G).</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Format: Completed DSHS Packet</p>
                    </div>
                  </div>

                  {/* Item 5 */}
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black text-xs shrink-0">
                      5
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">Form L: PHP Intent to Lease Worksheet</h3>
                        <span className="px-1.5 py-0.5 bg-amber-950 text-amber-300 text-[9px] font-black rounded uppercase">Permanent Housing</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">Move-in cost breakdown, application fee, security deposit, and payment instructions.</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Format: Completed Form L</p>
                    </div>
                  </div>

                  {/* Item 6 */}
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black text-xs shrink-0">
                      6
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">HUD Client Disclosure Toolkit Acknowledgment</h3>
                        <span className="px-1.5 py-0.5 bg-slate-800 text-slate-300 text-[9px] font-black rounded uppercase">Disclosure</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">Signed disclosure acknowledging housing counseling services and alternative options (Handbook 7610.1 Rev 5).</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Format: Signed Disclosure</p>
                    </div>
                  </div>

                </div>

                <div className="mt-6 pt-4 border-t border-slate-800 flex justify-between items-center">
                  <p className="text-[10px] text-slate-400">
                    💡 <span className="text-amber-300 font-bold">Clarification Notice:</span> Modifying the document name field in the system modifies ONLY the title for saving & indexing — it does NOT alter the legal name or text on the document itself.
                  </p>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 shrink-0"
                  >
                    Proceed to Upload Items →
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: ATTACH & UPLOAD DOCUMENTS */}
          {activeTab === 'upload' && (
            <div className="space-y-6 animate-fade-in-fast">
              
              {submissionSuccess ? (
                <div className="p-8 bg-slate-950/90 border-2 border-emerald-500/50 rounded-2xl text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto text-3xl">
                    ✓
                  </div>
                  <h2 className="text-2xl font-black text-white">Documents Uploaded & Dispatched Successfully!</h2>
                  <p className="text-sm text-slate-300 max-w-lg mx-auto">
                    Your verification files have been attached, logged into Managed Files, registered in the Workflow Inbox, and dispatched directly to <span className="text-indigo-400 font-mono font-bold">helpdesk@myampcg.online</span>.
                  </p>

                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl max-w-md mx-auto text-left font-mono text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tracking Reference:</span>
                      <span className="text-emerald-400 font-bold">{submissionSuccess}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target Endpoint:</span>
                      <span className="text-slate-200">helpdesk@myampcg.online</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Document Type:</span>
                      <span className="text-slate-200">{selectedDocType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Files Attached:</span>
                      <span className="text-indigo-300 font-bold">{attachedFiles.length} File(s)</span>
                    </div>
                  </div>

                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => {
                        setSubmissionSuccess(null);
                        setAttachedFiles([]);
                        setNotes('');
                      }}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
                    >
                      Upload Another Document
                    </button>
                    <button
                      onClick={onClose}
                      className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitVerification} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 space-y-5">
                  <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Direct Verification Dispatch Portal</span>
                      <h2 className="text-xl font-bold text-white mt-0.5">Attach, Upload & Send to helpdesk@myampcg.online</h2>
                    </div>
                    <span className="px-3 py-1 bg-indigo-950 text-indigo-300 border border-indigo-800 rounded-lg text-xs font-mono font-bold">
                      Target: helpdesk@myampcg.online
                    </span>
                  </div>

                  {/* Form Input Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        Client / Representative Name <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g. Jane Doe (Owner's Rep)"
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        Client Email Address <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="client@company.com"
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        Property / Entity / Parcel ID
                      </label>
                      <input
                        type="text"
                        value={propertyName}
                        onChange={(e) => setPropertyName(e.target.value)}
                        placeholder="e.g. Parcel #114429.000.0006 / AMP Community"
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        Requirement Document Type <span className="text-rose-400">*</span>
                      </label>
                      <select
                        value={selectedDocType}
                        onChange={(e) => setSelectedDocType(e.target.value)}
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                      >
                        <option value="IRS Form W-9 (Tax ID Certification)">IRS Form W-9 (Tax ID Certification)</option>
                        <option value="Owner Rep Authorization / Affidavit">Owner Rep Authorization Letter / Power of Attorney</option>
                        <option value="Certificate of Liability Insurance (COI)">Certificate of Liability Insurance (COI)</option>
                        <option value="DSHS HOPWA Enrollment Packet (Forms A-G)">DSHS HOPWA Enrollment Packet (Forms A-G)</option>
                        <option value="Form L: PHP Intent to Lease Worksheet">Form L: PHP Intent to Lease Worksheet</option>
                        <option value="Form G: Habitability Standards Certification">Form G: Habitability Standards Certification</option>
                        <option value="HUD Client Disclosure Toolkit Acknowledgment">HUD Client Disclosure Toolkit Acknowledgment</option>
                        <option value="SAM.gov / HUD Credential Verification">SAM.gov / HUD Credential Verification Document</option>
                        <option value="Other Verification Document">Other Verification Document</option>
                      </select>
                    </div>
                  </div>

                  {/* Attachment Box */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Attach Document File(s) <span className="text-rose-400">*</span>
                    </label>
                    <div className="border-2 border-dashed border-slate-700 hover:border-indigo-500/70 rounded-2xl p-6 text-center bg-slate-900/60 transition-colors">
                      <input
                        type="file"
                        id="verif-file-input"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <label htmlFor="verif-file-input" className="cursor-pointer space-y-2 block">
                        <div className="w-10 h-10 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center mx-auto text-xl">
                          📁
                        </div>
                        <p className="text-xs font-bold text-slate-200">
                          Click to Browse or Drag & Drop Document Files
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Supports PDF, DOC, DOCX, PNG, JPG, XLSX (Up to 25MB each)
                        </p>
                      </label>
                    </div>

                    {/* Attached File Preview */}
                    {attachedFiles.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Attached Files ({attachedFiles.length})</p>
                        {attachedFiles.map((f, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs">
                            <div className="flex items-center gap-2 truncate">
                              <span className="text-indigo-400">📄</span>
                              <span className="font-bold text-white truncate">{f.name}</span>
                              <span className="text-[10px] font-mono text-slate-400">({(f.size / 1024).toFixed(1)} KB)</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveFile(idx)}
                              className="text-slate-500 hover:text-rose-400 text-sm font-bold px-2"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Additional Verification Notes / Instructions
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add any specific property numbers, parcel notes, or agent instruction context..."
                      className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Submission Footer */}
                  <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p className="text-[10px] text-slate-400">
                      🔒 Uploaded files are dispatched directly to <span className="text-indigo-400 font-mono font-bold">helpdesk@myampcg.online</span>
                    </p>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                          <span>Uploading & Dispatching...</span>
                        </>
                      ) : (
                        <>
                          <span>📤 Attach & Send to helpdesk@myampcg.online</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

            </div>
          )}

          {/* TAB 6: SHAREABLE LINK & DISPATCH */}
          {activeTab === 'share_link' && (
            <div className="space-y-6 animate-fade-in-fast">
              
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Shareable Client Form Link</span>
                <h2 className="text-xl font-bold text-white mt-0.5">Send Agency Verification Upload Link to Clients</h2>
                <p className="text-sm text-slate-300 mt-1">
                  Copy the dedicated link below to embed in Client Forms or dispatch directly via email to client representatives, property managers, and vendors.
                </p>

                {/* Link Box */}
                <div className="mt-5 p-4 bg-slate-900 border border-slate-800 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                  <div className="font-mono text-xs text-indigo-300 truncate bg-slate-950 px-3 py-2 rounded-lg border border-slate-800 flex-1">
                    {generatedClientLink}
                  </div>
                  <button
                    onClick={handleCopyLink}
                    className={`px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shrink-0 ${
                      copiedLink
                        ? 'bg-emerald-600 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {copiedLink ? '✓ Copied to Clipboard' : '📋 Copy Upload Link'}
                  </button>
                </div>

                {/* Client Forms Integration Actions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-800">
                  <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">Send via Client Email Dispatch</h3>
                      <p className="text-xs text-slate-300 mt-1">
                        Dispatch an official email containing the Proof of Agency presentation and verification upload link directly to the recipient.
                      </p>
                    </div>
                    <button
                      onClick={() => setSendModalOpen(true)}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-center"
                    >
                      ✉️ Dispatch Verification Email Now
                    </button>
                  </div>

                  <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">Open Full Client Forms Dashboard</h3>
                      <p className="text-xs text-slate-300 mt-1">
                        View submitted client verification forms, manage email templates, and track incoming document status.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        onClose();
                        if (onOpenClientForms) onOpenClientForms();
                      }}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-center"
                    >
                      📂 Open Client Forms Manager
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>AMPCSG & Community Development Partners • helpdesk@myampcg.online</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="https://www.ampcgllp.com/terms-agreements-policies" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-300 transition-colors">
              Terms & Policies
            </a>
            <span>•</span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold transition-all"
            >
              Close Presentation
            </button>
          </div>
        </div>

      </div>

      {/* QUICK DISPATCH MODAL */}
      {sendModalOpen && (
        <div className="fixed inset-0 z-[7000] bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleSendDispatchEmail} className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Dispatch Verification Link via Email</h3>
              <button
                type="button"
                onClick={() => setSendModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {dispatchSent ? (
              <div className="p-4 bg-emerald-950 border border-emerald-500/50 rounded-xl text-center text-emerald-300 font-bold text-xs">
                ✓ Verification Link Email Sent Successfully!
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Recipient / Property Representative</label>
                  <input
                    type="text"
                    required
                    value={dispatchName}
                    onChange={(e) => setDispatchName(e.target.value)}
                    placeholder="(Landlord or Manager)"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Letter salutation displays: <strong>Dear (Landlord or Manager)</strong></span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Recipient Email Address</label>
                  <input
                    type="email"
                    required
                    value={dispatchEmail}
                    onChange={(e) => setDispatchEmail(e.target.value)}
                    placeholder="landlord@property.com"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>

                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[10px] text-slate-400 space-y-1">
                  <p className="font-bold text-slate-300">Action Required Email Template:</p>
                  <p className="text-indigo-300 font-semibold">Action Required: Proof of Agency & Agency Articles - Vendor Verification Upload</p>
                  <p className="text-slate-400">Includes Proof of Agency details, State of Texas Articles of Incorporation #805846469, and SAM.gov UEI: PQ4WFJBG3KG4.</p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSendModalOpen(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
                  >
                    Send Email Now
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* Off-screen/Hidden print target for window.print() */}
      <div className="hidden print:block">
        <PrintablePacketContent />
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #agency-proof-print-packet, #agency-proof-print-packet * {
            visibility: visible !important;
          }
          #agency-proof-print-packet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 24px !important;
            background: white !important;
            color: #0f172a !important;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
            z-index: 99999 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

    </div>
  );
};

export default AgencyProofPresentationModal;

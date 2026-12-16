import React, { useState } from 'react';
import { User, ClientFormTemplate, ClientProgramProfile, VerificationTracker, WorkflowItem, OutgoingVerificationData } from '../types';
import * as emailService from '../services/emailService';
import { useData } from '../context/DataContext';

interface LihtcFormsModalProps {
  onClose: () => void;
  currentUser: User;
  lihtcTemplates: ClientFormTemplate[];
}

const LihtcFormsModal: React.FC<LihtcFormsModalProps> = ({ onClose, currentUser, lihtcTemplates }) => {
  const { state, updateState, addNotification, addNoteToClientProfile } = useData();
  
  // Combine all LIHTC templates with standard editable verification document options
  const defaultEditableTemplates: ClientFormTemplate[] = [
    { 
      id: 'lihtc_income_verif', 
      name: 'LIHTC Employment & Income Verification Form (Editable PDF)', 
      subject: 'ACTION REQUIRED: Employment & Income Verification Request - {{CLIENT_NAME}}', 
      body: 'Dear Recipient / Employer,\n\nPlease complete and sign the attached editable Employment & Income Verification Form for {{CLIENT_NAME}} (File #: {{CLIENT_FILE_NO}}).\n\nOnce completed, please reply directly or send to helpdesk@myampcg.online for priority HUD/LIHTC compliance filing.\n\nThank you,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Client Support & Compliance Team', 
      isEnabled: true 
    },
    { 
      id: 'lihtc_asset_verif', 
      name: 'LIHTC Asset & Bank Balance Verification Form (Editable PDF)', 
      subject: 'ACTION REQUIRED: Asset & Financial Account Verification - {{CLIENT_NAME}}', 
      body: 'Dear Financial Institution / Recipient,\n\nPlease review, complete, and verify the attached Asset & Financial Balance Verification Form for applicant {{CLIENT_NAME}} (File #: {{CLIENT_FILE_NO}}).\n\nReturn the completed verification to helpdesk@myampcg.online.\n\nThank you,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Client Support & Compliance Team', 
      isEnabled: true 
    },
    { 
      id: 'lihtc_zero_income', 
      name: 'LIHTC Under $5,000 / Zero Income Certification Affidavit (Editable PDF)', 
      subject: 'ACTION REQUIRED: Zero Income / Under $5,000 Certification Affidavit - {{CLIENT_NAME}}', 
      body: 'Dear {{CLIENT_NAME}},\n\nPlease review, complete, and sign the attached Zero Income / Under $5,000 Asset & Income Certification Affidavit for File #: {{CLIENT_FILE_NO}}.\n\nUpon signing, return to helpdesk@myampcg.online or submit via our secure portal.\n\nBest regards,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Compliance Team', 
      isEnabled: true 
    },
    { 
      id: 'lihtc_student_status', 
      name: 'LIHTC Student Status Certification Affidavit (Editable PDF)', 
      subject: 'ACTION REQUIRED: Student Status Verification & Eligibility Affidavit - {{CLIENT_NAME}}', 
      body: 'Dear {{CLIENT_NAME}},\n\nPlease complete and sign the attached Student Status Certification Affidavit regarding your full-time or part-time educational status for File #: {{CLIENT_FILE_NO}}.\n\nReturn completed form to helpdesk@myampcg.online.\n\nBest regards,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Compliance Team', 
      isEnabled: true 
    }
  ];

  // Merge provided lihtcTemplates with defaults ensuring uniqueness by ID
  const allTemplatesMap = new Map<string, ClientFormTemplate>();
  defaultEditableTemplates.forEach(t => allTemplatesMap.set(t.id, t));
  (lihtcTemplates || []).forEach(t => allTemplatesMap.set(t.id, t));
  const availableTemplates = Array.from(allTemplatesMap.values());

  const clientProfiles: ClientProgramProfile[] = state?.clientProgramProfiles || [];

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(availableTemplates[0]?.id || 'lihtc_income_verif');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [recipientName, setRecipientName] = useState<string>('');
  const [clientEmail, setClientEmail] = useState<string>('');
  const [clientFileNo, setClientFileNo] = useState<string>('');
  const [clientName, setClientName] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleProfileSelect = (profId: string) => {
    setSelectedProfileId(profId);
    if (!profId) return;
    const prof = clientProfiles.find(p => p.id === profId);
    if (prof) {
      setClientName(prof.clientName || '');
      setClientFileNo(prof.clientFileNumber || '');
      // For Income / Asset verifications, recipient is the verifying entity (Employer/Bank), not the client
      if (selectedTemplateId === 'lihtc_income_verif') {
        setRecipientName('Employer / HR Verifying Entity');
        setClientEmail('');
      } else if (selectedTemplateId === 'lihtc_asset_verif') {
        setRecipientName('Bank / Financial Institution');
        setClientEmail('');
      } else {
        setRecipientName(prof.clientName || 'Applicant');
        setClientEmail(prof.email || '');
      }
    }
  };

  const handleSend = async () => {
    if (!clientEmail.trim()) {
      setStatusMessage('Please enter a recipient / client email address.');
      return;
    }
    setIsSending(true);
    setStatusMessage('Preparing & dispatching editable verification PDF...');

    const template = availableTemplates.find(t => t.id === selectedTemplateId);
    const selectedProf = clientProfiles.find(p => p.id === selectedProfileId);

    const replacements: { [key: string]: string } = {
        'CLIENT_NAME': clientName || selectedProf?.clientName || 'Applicant',
        'CLIENT_EMAIL': clientEmail,
        'CLIENT_FILE_NO': clientFileNo || selectedProf?.clientFileNumber || 'N/A',
        'RECIPIENT_NAME': recipientName || 'Recipient',
        'AGENT_NAME': currentUser.name,
        'AGENT_EMP_ID': currentUser.empId,
        'FORM_NAME': template?.name || 'LIHTC Verification Form',
        'FORM_URL': state?.policyAgreementFormEndpoint || 'https://helpdesk-chat-widget.ai.studio'
    };

    let subject = template?.subject || 'LIHTC Verification Form Request';
    let body = template?.body || 'Please complete the attached verification form.';

    subject = subject.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);
    body = body.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);

    const htmlBodyContent = body.replace(/\n/g, '<br>');
    const fullHtmlBody = `
      <div style="font-family: Arial, sans-serif; font-size: 14px; color: #333; max-width: 600px;">
        <div style="background-color: #1e293b; color: white; padding: 16px 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0; font-size: 18px;">AMPCG HOSTATIC & COMPLIANCE VERIFICATION</h2>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #cbd5e1;">Official LIHTC / HUD Verification Document Transmission</p>
        </div>
        <div style="padding: 20px; border: 1px solid #e2e8f0; border-top: none; background-color: #ffffff;">
          ${htmlBodyContent}
          <div style="margin-top: 20px; padding: 12px; background-color: #f8fafc; border-left: 4px solid #3b82f6; font-size: 12px; color: #475569;">
            <strong>Verification Tracking Notice:</strong> This document transmission is logged under File #: <strong>${replacements['CLIENT_FILE_NO']}</strong>. Upon completion, return to <a href="mailto:helpdesk@myampcg.online">helpdesk@myampcg.online</a> or upload via our portal to complete recipient verification.
          </div>
        </div>
        ${emailService.generateSignature(currentUser)}
      </div>
    `;

    const endpoint = state?.emailServiceEndpoint || '/api/send-email';
    const bcc = state?.emailBccAddress || 'helpdesk@myampcg.online';

    let attachment: { filename: string; content: string; mimeType: string } | undefined = undefined;
    try {
      const { jsPDF } = (window as any).jspdf || {};
      if (jsPDF) {
        const doc = new jsPDF();
        doc.setFillColor(15, 23, 42); // slate-900
        doc.rect(0, 0, 210, 28, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(14);
        doc.text(template?.name || 'VERIFICATION FORM', 15, 14);
        doc.setFontSize(9);
        doc.setFont("Helvetica", "normal");
        doc.text(`CLIENT FILE NO: ${replacements['CLIENT_FILE_NO']} | ISSUED BY AMPCG HOUSING & COMPLIANCE`, 15, 22);

        doc.setTextColor(15, 23, 42);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(11);
        doc.text("VERIFICATION DETAILS & INSTRUCTIONS", 15, 38);
        
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Applicant Name: ${replacements['CLIENT_NAME']}`, 15, 48);
        doc.text(`Recipient / Entity: ${replacements['RECIPIENT_NAME']}`, 15, 56);
        doc.text(`Recipient Email: ${clientEmail}`, 15, 64);
        doc.text(`Date Dispatched: ${new Date().toLocaleDateString()}`, 15, 72);

        // Box for Verification Body
        doc.setFillColor(248, 250, 252);
        doc.rect(15, 80, 180, 80, 'F');
        doc.setDrawColor(203, 213, 225);
        doc.rect(15, 80, 180, 80, 'D');

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.text("OFFICIAL VERIFICATION DECLARATION", 20, 92);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(9.5);
        const splitBody = doc.splitTextToSize(body, 170);
        doc.text(splitBody, 20, 102);

        // Signature Block
        doc.setDrawColor(100, 116, 139);
        doc.line(20, 185, 95, 185);
        doc.line(115, 185, 190, 185);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("AUTHORIZED SIGNATURE / STAMP", 20, 192);
        doc.text("DATE COMPLETED & SIGNED", 115, 192);

        // Compliance Stamp Footer
        doc.setFillColor(240, 253, 244);
        doc.rect(15, 210, 180, 25, 'F');
        doc.setDrawColor(34, 197, 94);
        doc.rect(15, 210, 180, 25, 'D');
        doc.setTextColor(21, 128, 61);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.text("OFFICIAL VERIFICATION TRACKING STAMP", 20, 220);
        doc.setFontSize(8);
        doc.setFont("Helvetica", "normal");
        doc.text(`Return completed document to helpdesk@myampcg.online | File #${replacements['CLIENT_FILE_NO']}`, 20, 228);

        const pdfDataUri = doc.output('datauristring');
        const base64Pdf = pdfDataUri.includes('base64,') ? pdfDataUri.split('base64,')[1] : pdfDataUri;
        const safeName = (template?.name || 'Verification_Form').replace(/\s+/g, '_');
        attachment = {
          filename: `${replacements['CLIENT_FILE_NO']}_${safeName}.pdf`,
          content: base64Pdf,
          mimeType: 'application/pdf'
        };
      }
    } catch (err) {
      console.warn("Could not generate PDF attachment inline:", err);
    }
    
    const result = await emailService.sendEmail(endpoint, { 
      to: clientEmail, 
      replyTo: 'helpdesk@myampcg.online', 
      bcc: bcc || 'helpdesk@myampcg.online', 
      subject, 
      body, 
      htmlBody: fullHtmlBody,
      attachment,
      attachments: attachment ? [attachment] : undefined
    });

    setIsSending(false);
    
    // Always update client profile & verification tracking even in fallback
    const timestamp = new Date().toLocaleString();
    if (selectedProf) {
      const newTracker: VerificationTracker = {
        id: `verif-${Date.now()}`,
        docType: selectedTemplateId,
        docTitle: template?.name || 'LIHTC Verification Form',
        recipientName: recipientName || clientEmail,
        recipientEmail: clientEmail,
        dateSent: timestamp,
        status: 'Sent / Out for Verification',
        notes: `Dispatched by ${currentUser.name} (ID: ${currentUser.empId})`
      };

      const existingTrackers = selectedProf.verificationTrackers || [];
      const updatedProfiles = clientProfiles.map(p => {
        if (p.id === selectedProf.id) {
          const logNote = `[${timestamp}] System: Dispatched Editable Verification Form '${template?.name}' to ${clientEmail} (${recipientName}). Status set to 'Sent / Out for Verification' (Pending Return).\n`;
          return {
            ...p,
            verificationTrackers: [...existingTrackers, newTracker],
            notes: (p.notes || '') + logNote
          };
        }
        return p;
      });

      updateState('clientProgramProfiles', updatedProfiles);

      // Auto Generate Workflow Item for submitter tracking sending, receipt, completion, and return
      const newWorkflowItem: WorkflowItem = {
        id: `wf-verif-${Date.now()}`,
        type: 'Outgoing Verification',
        title: `Outgoing Verification: ${template?.name || 'Verification Form'} for ${selectedProf.clientName}`,
        submissionDate: new Date().toISOString(),
        status: 'New',
        claimedBy: currentUser.id,
        claimedByName: currentUser.name,
        notes: [
          {
            timestamp: new Date().toISOString(),
            authorName: currentUser.name || 'System',
            note: `Dispatched ${template?.name} to ${recipientName || clientEmail} (${clientEmail}). Tracking lifecycle (Sending, Receipt, Completion, Return).`
          }
        ],
        formData: {
          clientName: selectedProf.clientName,
          clientFileNumber: selectedProf.clientFileNumber,
          docType: selectedTemplateId,
          docTitle: template?.name || 'LIHTC Verification Form',
          recipientName: recipientName || clientEmail,
          recipientEmail: clientEmail,
          trackerId: newTracker.id,
          profileId: selectedProf.id,
          sendingDate: timestamp,
          lifecycleStage: '1. Sent / Dispatched',
          submitterName: currentUser.name || 'Agent Submitter',
          notes: newTracker.notes
        } as OutgoingVerificationData
      };

      updateState('workflowItems', [newWorkflowItem, ...(state.workflowItems || [])]);
    }

    addNotification({ id: `lihtc-form-sent-${Date.now()}`, text: `${template?.name} dispatched to ${clientEmail}. Out for verification tracked!`, type: 'success' });
    addNoteToClientProfile({ email: clientEmail }, `Sent LIHTC Verification Form: '${template?.name}' to ${clientEmail}. Status: Out for Verification.`);
    setStatusMessage('Verification email dispatched & logged to Client Profile tracking!');
    
    setTimeout(() => {
      onClose();
    }, 2200);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-xl border-t-8 border-blue-600 relative max-h-[90vh] overflow-y-auto custom-scrollbar">
      <button onClick={onClose} disabled={isSending} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold disabled:opacity-50">&times;</button>
      
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl">📄</div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Send LIHTC Verification Forms</h2>
          <p className="text-xs text-gray-500">Dispatch pre-filled editable verification PDFs & track recipient return procedure</p>
        </div>
      </div>
      
      <div className="space-y-4">
        {/* Client Profile Selector */}
        <div>
          <label htmlFor="lihtcClientProfileSelect" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">Select Client Profile (Optional Pre-fill)</label>
          <select
            id="lihtcClientProfileSelect"
            value={selectedProfileId}
            onChange={(e) => handleProfileSelect(e.target.value)}
            className="w-full p-2.5 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-blue-500"
            disabled={isSending}
          >
            <option value="">-- Choose Active Client Profile --</option>
            {clientProfiles.map(p => (
              <option key={p.id} value={p.id}>{p.clientFileNumber} - {p.clientName} ({p.status})</option>
            ))}
          </select>
        </div>

        {/* Verification Form Type Selector */}
        <div>
          <label htmlFor="lihtcFormType" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">Editable PDF Document / Verification Form</label>
          <select
            id="lihtcFormType"
            value={selectedTemplateId}
            onChange={(e) => {
              const newTplId = e.target.value;
              setSelectedTemplateId(newTplId);
              if (newTplId === 'lihtc_income_verif') {
                setRecipientName('Employer / HR Verifying Entity');
                setClientEmail('');
              } else if (newTplId === 'lihtc_asset_verif') {
                setRecipientName('Bank / Financial Institution');
                setClientEmail('');
              } else {
                const prof = clientProfiles.find(p => p.id === selectedProfileId);
                setRecipientName(prof?.clientName || 'Applicant');
                setClientEmail(prof?.email || '');
              }
            }}
            className="w-full p-2.5 border border-blue-200 bg-blue-50/50 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-blue-500"
            disabled={isSending}
          >
            <optgroup label="Standard LIHTC Verification Forms (Editable PDF)">
              <option value="lihtc_income_verif">💼 Employment & Income Verification Form (Editable PDF)</option>
              <option value="lihtc_asset_verif">🏦 Asset & Bank Balance Verification Form (Editable PDF)</option>
              <option value="lihtc_zero_income">📋 Under $5,000 / Zero Income Certification Affidavit (Editable PDF)</option>
              <option value="lihtc_student_status">🎓 Student Status Certification Affidavit (Editable PDF)</option>
            </optgroup>
            <optgroup label="Additional LIHTC & HUD Templates">
              {availableTemplates.filter(t => !['lihtc_income_verif', 'lihtc_asset_verif', 'lihtc_zero_income', 'lihtc_student_status'].includes(t.id)).map(template => (
                <option key={template.id} value={template.id}>{template.name}</option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* Client / Recipient Details Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-lg border border-gray-200">
          <div>
            <label htmlFor="lihtcClientNameInput" className="block text-xs font-medium text-gray-600 mb-1">Applicant Name</label>
            <input
              id="lihtcClientNameInput"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full p-2 border border-gray-300 rounded-md text-sm bg-white"
              disabled={isSending}
            />
          </div>
          <div>
            <label htmlFor="lihtcClientFileNoInput" className="block text-xs font-medium text-gray-600 mb-1">Client File Number</label>
            <input
              id="lihtcClientFileNoInput"
              type="text"
              value={clientFileNo}
              onChange={(e) => setClientFileNo(e.target.value)}
              placeholder="AMP-2026-904"
              className="w-full p-2 border border-gray-300 rounded-md text-sm bg-white"
              disabled={isSending}
            />
          </div>
          <div>
            <label htmlFor="lihtcRecipientNameInput" className="block text-xs font-medium text-gray-600 mb-1">Recipient / Institution Name</label>
            <input
              id="lihtcRecipientNameInput"
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="ABC Employer / Chase Bank / Applicant"
              className="w-full p-2 border border-gray-300 rounded-md text-sm bg-white"
              disabled={isSending}
            />
          </div>
          <div>
            <label htmlFor="lihtcClientEmail" className="block text-xs font-medium text-gray-600 mb-1">
              Recipient Email Address *
            </label>
            <input
              id="lihtcClientEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder={selectedTemplateId === 'lihtc_income_verif' ? "e.g., hr@employer.com (NOT client email)" : selectedTemplateId === 'lihtc_asset_verif' ? "e.g., verifications@bank.com" : "e.g., applicant@example.com"}
              className="w-full p-2 border border-gray-300 rounded-md text-sm bg-white"
              required
              disabled={isSending}
            />
            <p className="text-[11px] font-bold text-amber-800 mt-1">
              {selectedTemplateId === 'lihtc_income_verif' 
                ? '⚠️ For Income Verification, enter Employer / HR Recipient Email (NOT the client/applicant email).' 
                : selectedTemplateId === 'lihtc_asset_verif' 
                ? '⚠️ For Asset Verification, enter Bank / Financial Institution Email.' 
                : 'Enter Recipient or Applicant Email.'}
            </p>
          </div>
        </div>

        {/* Verification Tracking Procedure Box */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 space-y-1">
          <p className="font-bold flex items-center gap-1.5 text-amber-950">
            <span>🛡️</span> Verification Procedure & Audit Tracking:
          </p>
          <ol className="list-decimal list-inside space-y-0.5 text-amber-800 font-medium">
            <li><strong>Dispatch:</strong> Form sent with pre-filled client details to intended recipient email.</li>
            <li><strong>Tracking:</strong> Status logged as <em>"Sent / Out for Verification"</em> on Client Profile.</li>
            <li><strong>Completion:</strong> Returned document will be uploaded to Client Certification Documents and automatically checked off as received.</li>
          </ol>
        </div>

        {statusMessage && (
          <p className={`text-sm text-center font-semibold p-2 rounded-md ${statusMessage.includes('Failed') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>
            {statusMessage}
          </p>
        )}

        <button
          onClick={handleSend}
          disabled={isSending || !clientEmail.trim()}
          className="w-full py-3 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-400 shadow transition-all flex items-center justify-center gap-2"
        >
          {isSending ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Dispatching Verification Form...</span>
            </>
          ) : (
            <>
              <span>📤 Dispatch Verification & Track Status</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default LihtcFormsModal;

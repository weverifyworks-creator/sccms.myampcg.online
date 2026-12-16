
import React, { useState } from 'react';
import { AdvanceDirectiveFormData, ManagedFile } from '../types';
import { useData } from '../context/DataContext';
import { sendEmail, blobToBase64 } from '../services/emailService';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';

interface PrintableAdvanceDirectiveProps {
  formData: AdvanceDirectiveFormData;
  onClose: () => void;
  onFileCreated: (file: ManagedFile) => void;
  onClientAndTaskCreated: (name: string, email: string) => void;
}

const Section: React.FC<{title: string, children: React.ReactNode}> = ({ title, children }) => (
  <div className="mb-4">
    <h3 className="text-lg font-bold border-b-2 border-gray-300 pb-1 mb-2">{title}</h3>
    <div className="text-sm space-y-1">{children}</div>
  </div>
);

const Info: React.FC<{label: string, value: string | undefined | null}> = ({ label, value }) => (
  <p><strong className="font-semibold">{label}:</strong> {value || <span className="text-gray-400 italic">Not specified</span>}</p>
);

const PrintableAdvanceDirective: React.FC<PrintableAdvanceDirectiveProps> = ({ formData, onClose, onFileCreated, onClientAndTaskCreated }) => {
  const { logAction, state, setEmailStatus, currentUser } = useData();
  const [status, setStatus] = useState({ type: 'info' as 'info' | 'success' | 'error', message: '' });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isClientCreated, setIsClientCreated] = useState(false);

  const generatePdfBlob = async (): Promise<Blob | null> => {
    const JsPDF = getJsPDFClass();
    const html2canvas = getHtml2Canvas();
    const input = document.getElementById('printable-advance-directive-content');
    if (!input || !JsPDF || !html2canvas) return null;

    try {
      const canvas = await html2canvas(input, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new JsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      return pdf.output('blob');
    } catch (error) {
      console.error("Error generating PDF blob:", error);
      return null;
    }
  };
  
  const handleSaveToManager = async () => {
    setIsProcessing(true);
    setStatus({ type: 'info', message: 'Generating and saving PDF...' });
    const pdfBlob = await generatePdfBlob();
    if (!pdfBlob) {
      setStatus({ type: 'error', message: 'Failed to generate PDF.' });
      setIsProcessing(false);
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(pdfBlob);
    reader.onloadend = () => {
      const base64data = reader.result as string;
      const newFile: ManagedFile = {
        id: `file-adv-directive-${Date.now()}`,
        name: `Advance-Directive-${formData.name.replace(/\s/g, '_')}.pdf`,
        type: 'application/pdf',
        size: pdfBlob.size,
        content: base64data,
        parentId: null
      };
      onFileCreated(newFile);
      logAction('File Manager', `Saved new Advance Directive PDF for ${formData.name}.`);
      setStatus({ type: 'success', message: 'Successfully saved to File Manager!' });
      setIsSaved(true);
      setIsProcessing(false);
    };
  };

  const handleCreateClientAndTask = () => {
    onClientAndTaskCreated(formData.name, formData.principalEmail);
    setStatus({ type: 'success', message: 'Client record and signing task created!' });
    setIsClientCreated(true);
  };
  
  const handleExecutePrint = async () => {
    setIsProcessing(true);
    try {
      const exported = await exportElementToPdf('printable-advance-directive-content', `Advance-Directive-${(formData.name || 'Client').replace(/\s/g, '_')}.pdf`);
      if (!exported) {
        window.print();
      }
    } catch (e) {
      try { window.print(); } catch (err) { console.error("Print fail", err); }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadPdf = async () => {
    setIsProcessing(true);
    setStatus({ type: 'info', message: 'Exporting PDF file...' });
    const success = await exportElementToPdf('printable-advance-directive-content', `Advance-Directive-${formData.name.replace(/\s/g, '_')}`);
    if (success) {
        setStatus({ type: 'success', message: 'PDF downloaded successfully.' });
    } else {
        setStatus({ type: 'error', message: 'Failed to export PDF.' });
    }
    setIsProcessing(false);
    setTimeout(() => setStatus({type: 'info', message: ''}), 3000);
  };

  const handleEmailToClient = async () => {
    if (!state?.emailServiceEndpoint || !currentUser) {
        setStatus({ type: 'error', message: 'Email service not configured.' });
        return;
    };
    setIsProcessing(true);
    setStatus({ type: 'info', message: 'Sending email...' });

    const pdfBlob = await generatePdfBlob();
    if (!pdfBlob) {
        setStatus({ type: 'error', message: 'Failed to generate PDF for attachment.' });
        setIsProcessing(false);
        return;
    }

    try {
        const base64Content = await blobToBase64(pdfBlob);
        const result = await sendEmail(state.emailServiceEndpoint, {
            to: formData.principalEmail,
            replyTo: 'helpdesk@myampcg.online',
            bcc: state.emailBccAddress || 'helpdesk@myampcg.online',
            subject: `Your Advance Directive Document`,
            body: `Dear ${formData.name},\n\nPlease find your completed Advance Directive document attached. Review it carefully.\nThe next step is to schedule a signing session with one of our specialists.\n\nIf you have any questions, please email helpdesk@myampcg.online.\n\nBest regards,\n${currentUser.name}\nAMPCG Compliance & Helpdesk`,
            attachment: {
                filename: `Advance-Directive-${formData.name.replace(/\s/g, '_')}.pdf`,
                content: base64Content,
                mimeType: 'application/pdf',
            },
        });

        if (result.success) {
            setEmailStatus('ok');
            setStatus({ type: 'success', message: 'Email sent successfully to client.' });
            logAction('Directives', `Emailed directive to ${formData.name}.`);
        } else {
            setEmailStatus('error');
            setStatus({ type: 'error', message: result.message });
        }
    } catch (error) {
        setEmailStatus('error');
        setStatus({ type: 'error', message: 'An unexpected error occurred.' });
    } finally {
        setIsProcessing(false);
        setTimeout(() => setStatus({type: 'info', message: ''}), 4000);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-green-600 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Generated Advance Directive</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      <div id="printable-advance-directive-content" className="flex-1 overflow-y-auto p-8 bg-white text-black">
        <header className="text-center mb-8">
            <h2 className="text-3xl font-extrabold text-gray-800">ADVANCE HEALTH CARE DIRECTIVE</h2>
        </header>
        <Section title="Principal Information">
            <Info label="Full Name" value={formData.name} />
            <Info label="Email" value={formData.principalEmail} />
            <Info label="Address" value={formData.address} />
        </Section>
        <Section title="Health Care Agent (Power of Attorney)">
            <Info label="Primary Agent" value={`${formData.primaryAgentName} (${formData.primaryAgentAddress})`} />
            <Info label="First Alternate Agent" value={`${formData.firstAltName} (${formData.firstAltAddress})`} />
            <Info label="Second Alternate Agent" value={`${formData.secondAltName} (${formData.secondAltAddress})`} />
        </Section>
        <Section title="Health Care Wishes (Living Will)">
            <Info label="In a Terminal Condition (Life Support)" value={formData.terminalLifeSupport} />
            <Info label="In a Terminal Condition (Nutrition/Hydration)" value={formData.terminalNutrition} />
            <Info label="In a Permanent Unconscious State (Life Support)" value={formData.unconsciousLifeSupport} />
            <Info label="In a Permanent Unconscious State (Nutrition/Hydration)" value={formData.unconsciousNutrition} />
        </Section>
        <Section title="After Death Decisions">
            <Info label="Organ Donation" value={formData.organDonation} />
            <Info label="Final Arrangements" value={formData.finalArrangements} />
            {formData.finalArrangements === 'specific' && <Info label="Specific Instructions" value={formData.finalArrangementsText} />}
        </Section>
        <div className="mt-12 pt-8 border-t-2 border-dashed text-sm">
            <h3 className="text-lg font-bold text-center mb-8">Part 6. SIGNATURE AND NOTARIZATION</h3>
            
            <div className="mb-8">
                <div className="w-4/5 border-b border-black h-4"></div>
                <p className="text-xs mt-1">Principal Signature ({formData.name})</p>
            </div>

            <div className="mt-12 space-y-2">
                <p>STATE OF TEXAS</p>
                <p>COUNTY OF _________________________</p>
                <p className="mt-4">This instrument was acknowledged before me on _________________________ (date) by {formData.name} (name of principal).</p>
                
                <div className="mt-12">
                     <div className="w-4/5 border-b border-black h-4 mt-8"></div>
                    <p className="text-xs mt-1">Notary Public Signature</p>
                    <p className="text-xs mt-2">My Commission Expires: _________________________</p>
                </div>
            </div>
        </div>
      </div>
      
      <footer className="p-4 bg-gray-50 border-t flex justify-between items-center gap-4 flex-shrink-0">
        <div className="text-sm font-semibold">
          {status.message && <p className={status.type === 'success' ? 'text-green-600' : status.type === 'error' ? 'text-red-600' : 'text-gray-600'}>{status.message}</p>}
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
            <button onClick={handleExecutePrint} className="py-2 px-4 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 text-sm shadow">
                🖨️ Execute Print / Save PDF
            </button>
            <button onClick={handleDownloadPdf} disabled={isProcessing} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300 text-sm shadow">
                📥 Save PDF File
            </button>
            <button onClick={handleEmailToClient} disabled={isProcessing} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300 text-sm">
                Email to Client
            </button>
            <button onClick={handleSaveToManager} disabled={isProcessing || isSaved} className="py-2 px-4 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 disabled:bg-gray-300 text-sm">
                {isSaved ? 'Saved ✔' : 'Save to File Manager'}
            </button>
            <button onClick={handleCreateClientAndTask} disabled={isProcessing || isClientCreated} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300 text-sm">
                {isClientCreated ? 'Client Created ✔' : 'Create Client & Task'}
            </button>
            <button onClick={onClose} className="py-2 px-6 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700">
                Done
            </button>
        </div>
      </footer>
    </div>
  );
};

export default PrintableAdvanceDirective;

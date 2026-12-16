import React, { useState, useEffect } from 'react';
import { DirectiveData, ManagedFile } from '../types';
import { useData } from '../context/DataContext';
import { sendEmail, blobToBase64 } from '../services/emailService';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';

interface PrintableDirectiveProps {
  directive: DirectiveData;
  onClose: () => void;
  onFileCreated: (file: ManagedFile) => void;
}

const Section: React.FC<{title: string, children: React.ReactNode}> = ({ title, children }) => (
    <div className="mb-4">
      <h3 className="text-lg font-bold border-b-2 border-gray-300 pb-1 mb-2">{title}</h3>
      <div className="text-sm space-y-1">{children}</div>
    </div>
);
  
const Info: React.FC<{label: string, value: string}> = ({ label, value }) => (
    <p><strong className="font-semibold">{label}:</strong> {value}</p>
);

const PrintableDirective: React.FC<PrintableDirectiveProps> = ({ directive, onClose, onFileCreated }) => {
  const { addNotification, logAction, state, setEmailStatus, currentUser } = useData();
  const [status, setStatus] = useState<{ type: 'info'|'success'|'error', message: string }>({ type: 'info', message: '' });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    addNotification({
      id: `directive-complete-${directive.id}`,
      text: `Advance Directive document for ${directive.clientInfo.name} has been generated and is ready for review.`,
      type: 'success',
    });
    logAction('Directives', `Generated directive document for ${directive.clientInfo.name}`);
  }, [directive, addNotification, logAction]);

  const generatePdfBlob = async (): Promise<Blob | null> => {
    const JsPDF = getJsPDFClass();
    const html2canvas = getHtml2Canvas();
    const input = document.getElementById('printable-directive-content');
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

  const handleExecutePrint = async () => {
    setIsProcessing(true);
    try {
      const exported = await exportElementToPdf('printable-directive-content', `Advance-Directive-${(directive.clientInfo.name || 'Client').replace(/\s/g, '_')}.pdf`);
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
    setStatus({ type: 'info', message: 'Generating PDF...' });
    const success = await exportElementToPdf('printable-directive-content', `Advance-Directive-${directive.clientInfo.name.replace(/\s/g, '_')}`);
    if (success) {
      setStatus({ type: 'success', message: 'PDF downloaded successfully!' });
    } else {
      setStatus({ type: 'error', message: 'PDF export failed.' });
    }
    setIsProcessing(false);
  };

  const handleSaveToManager = async () => {
    setIsProcessing(true);
    setStatus({ type: 'info', message: 'Saving to File Manager...' });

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
            id: `file-directive-${directive.id}`,
            name: `Advance-Directive-${directive.clientInfo.name.replace(/\s/g, '_')}.pdf`,
            type: 'application/pdf',
            size: pdfBlob.size,
            content: base64data,
            parentId: null 
        };
        onFileCreated(newFile);
        logAction('File Manager', `Saved directive for ${directive.clientInfo.name}.`);
        setStatus({ type: 'success', message: 'Successfully saved to File Manager!' });
        setIsSaved(true);
        setIsProcessing(false);
    };
  };

  const handleEmailToClient = async () => {
    if (!state?.emailServiceEndpoint || !currentUser) return;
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
            to: directive.clientInfo.email,
            replyTo: 'helpdesk@myampcg.online',
            bcc: 'helpdesk@myampcg.online',
            subject: `Your Advance Directive Document`,
            body: `Dear ${directive.clientInfo.name},\n\nPlease find your completed Advance Directive document attached. Review it carefully.\nThe next step is to schedule a signing session with one of our specialists.\n\nBest regards,\n${currentUser.name}\nAMPCG LLP`,
            attachment: {
                filename: `Advance-Directive-${directive.clientInfo.name.replace(/\s/g, '_')}.pdf`,
                content: base64Content,
                mimeType: 'application/pdf',
            },
        });

        if (result.success) {
            setEmailStatus('ok');
            setStatus({ type: 'success', message: 'Email sent successfully to client.' });
            logAction('Directives', `Emailed directive to ${directive.clientInfo.name}.`);
        } else {
            setEmailStatus('error');
            setStatus({ type: 'error', message: result.message });
        }
    } catch (error) {
        setEmailStatus('error');
        setStatus({ type: 'error', message: 'An unexpected error occurred.' });
    } finally {
        setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-green-600 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Generated Advance Directive</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>

      <div id="printable-directive-content" className="flex-1 overflow-y-auto p-8 bg-white">
        <header className="text-center mb-8">
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Logo" className="w-72 h-auto mx-auto mb-4"/>
            <h2 className="text-3xl font-extrabold text-gray-800">ADVANCE DIRECTIVE</h2>
        </header>
        <Section title="Principal Information">
            <Info label="Full Name" value={directive.clientInfo.name} />
            <Info label="Email" value={directive.clientInfo.email} />
            <Info label="Date of Completion" value={directive.completionDate} />
        </Section>
        <Section title="Appointment of Health Care Agent">
            <Info label="Primary Agent" value={`${directive.selections.healthcareAgent.primary.name} (${directive.selections.healthcareAgent.primary.relation})`} />
            <Info label="Alternate Agent" value={`${directive.selections.healthcareAgent.alternate.name} (${directive.selections.healthcareAgent.alternate.relation})`} />
        </Section>
        <Section title="Instructions for Health Care">
             <div>
                <p className="font-semibold">End-Stage Condition:</p>
                <p className="pl-4">{directive.selections.lifeSustainingTreatment.endStageCondition}</p>
            </div>
             <div className="mt-2">
                <p className="font-semibold">Persistent Vegetative State:</p>
                <p className="pl-4">{directive.selections.lifeSustainingTreatment.persistentVegetativeState}</p>
            </div>
        </Section>
        <Section title="Relief From Pain">
            <p>{directive.selections.reliefFromPain}</p>
        </Section>
        <Section title="Other Wishes">
            <p>{directive.selections.otherWishes}</p>
        </Section>
        <div className="mt-12 pt-8 border-t-2 border-dashed">
            <p className="text-center font-bold">SIGNATURES</p>
            <div className="mt-16 flex justify-around">
                <div className="w-2/5 border-t border-black pt-1 text-center text-sm">Principal Signature</div>
                <div className="w-2/5 border-t border-black pt-1 text-center text-sm">Date</div>
            </div>
        </div>
      </div>
      
      <footer className="p-4 bg-gray-50 border-t flex justify-between items-center gap-4 flex-shrink-0">
        <div className="text-sm font-semibold">
          {status.message && <p className={status.type === 'success' ? 'text-green-600' : status.type === 'error' ? 'text-red-600' : 'text-gray-600'}>{status.message}</p>}
        </div>
        <div className="flex gap-2 flex-wrap">
            <button onClick={handleExecutePrint} className="py-2 px-4 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-all flex items-center gap-1.5 shadow">
                <span>🖨️ Execute Print / Save PDF</span>
            </button>
            <button onClick={handleDownloadPdf} disabled={isProcessing} className="py-2 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:bg-blue-300 transition-all flex items-center gap-1.5 shadow">
                <span>📥 Save PDF File</span>
            </button>
            <button onClick={handleSaveToManager} disabled={isProcessing || isSaved} className="py-2 px-4 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-800 disabled:bg-slate-300">
                {isSaved ? 'Saved ✔' : 'Save to File Manager'}
            </button>
            <button onClick={handleEmailToClient} disabled={isProcessing} className="py-2 px-4 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 disabled:bg-emerald-300">
                Email to Client
            </button>
            <button onClick={onClose} className="py-2 px-4 bg-slate-500 text-white font-bold rounded-lg hover:bg-slate-600">
                Done
            </button>
        </div>
      </footer>
    </div>
  );
};

export default PrintableDirective;
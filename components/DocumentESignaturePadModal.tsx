import React, { useRef, useState, useEffect } from 'react';
import { PenTool, RotateCcw, CheckCircle2, ShieldCheck, X, Lock, FileSignature } from 'lucide-react';
import SignaturePad from './SignaturePad';

interface DocumentESignaturePadModalProps {
  documentTitle?: string;
  signerName?: string;
  signerRole?: 'Tenant / Applicant' | 'Co-Tenant' | 'Property Manager / Owner Agent' | 'Notary Public' | 'Compliance Reviewer';
  onClose: () => void;
  onSaveSignature: (signatureDataUrl: string, metadata: { signerName: string; signerRole: string; signedAt: string; verificationId: string }) => void;
}

const DocumentESignaturePadModal: React.FC<DocumentESignaturePadModalProps> = ({
  documentTitle = 'Required Compliance Document',
  signerName = '',
  signerRole = 'Tenant / Applicant',
  onClose,
  onSaveSignature
}) => {
  const sigPadRef = useRef<{ clear: () => void; isEmpty: () => boolean; toDataURL: () => string | null }>(null);
  const [name, setName] = useState(signerName);
  const [role, setRole] = useState(signerRole);
  const [penColor, setPenColor] = useState('#0a2540'); // Dark Navy
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasDrawn, setHasDrawn] = useState(false);

  const verificationId = `ESIG-PAD-${Math.random().toString(36).substring(2, 9).toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const signedAtTimestamp = new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'medium' });

  const handleClear = () => {
    sigPadRef.current?.clear();
    setHasDrawn(false);
    setErrorMsg('');
  };

  const handleConfirmSignature = () => {
    if (!name.trim()) {
      setErrorMsg('Please enter the signer\'s full legal name.');
      return;
    }

    if (!agreeTerms) {
      setErrorMsg('You must agree to the electronic signature legal disclosure.');
      return;
    }

    const isEmpty = sigPadRef.current?.isEmpty() ?? true;
    if (isEmpty && !hasDrawn) {
      setErrorMsg('Please draw your actual signature on the pad canvas above before submitting.');
      return;
    }

    const rawDataUrl = sigPadRef.current?.toDataURL();
    if (!rawDataUrl) {
      setErrorMsg('Failed to capture signature from signature pad. Please try drawing again.');
      return;
    }

    // Create a composite canvas that includes the drawn signature + official verification watermark badge
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw subtle signature line
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(30, 120);
      ctx.lineTo(570, 120);
      ctx.stroke();

      // Load drawn signature image
      const img = new Image();
      img.onload = () => {
        // Draw actual e-signature
        ctx.drawImage(img, 30, 10, 540, 110);

        // Verification Badge Footer
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 135, canvas.width, 45);

        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(`DIGITALLY E-SIGNED VIA SIGNATURE PAD: ${name.toUpperCase()} (${role})`, 20, 152);

        ctx.fillStyle = '#64748b';
        ctx.font = '10px monospace';
        ctx.fillText(`Verification ID: ${verificationId}  |  Date: ${signedAtTimestamp}`, 20, 168);

        const finalizedDataUrl = canvas.toDataURL('image/png');
        onSaveSignature(finalizedDataUrl, {
          signerName: name,
          signerRole: role,
          signedAt: new Date().toISOString(),
          verificationId
        });
      };
      img.src = rawDataUrl;
    } else {
      onSaveSignature(rawDataUrl, {
        signerName: name,
        signerRole: role,
        signedAt: new Date().toISOString(),
        verificationId
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border-t-8 border-indigo-900 flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <header className="p-4 bg-slate-900 text-white flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl">
              <FileSignature size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                Official E-Signature Pad Procedure
              </h2>
              <p className="text-xs text-slate-300">
                Required for: <span className="font-semibold text-indigo-200">{documentTitle}</span>
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-slate-400 hover:text-white transition-colors text-2xl font-bold p-1"
          >
            &times;
          </button>
        </header>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          
          {/* Signer Information Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Full Printed Legal Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Jane M. Doe"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Signer Role / Title *
              </label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as any)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Tenant / Applicant">Head of Household / Tenant</option>
                <option value="Co-Tenant">Co-Tenant / Adult Household Member</option>
                <option value="Property Manager / Owner Agent">Property Manager / Owner Agent</option>
                <option value="Notary Public">Notary Public / Authorized Witness</option>
                <option value="Compliance Reviewer">Compliance Reviewer</option>
              </select>
            </div>
          </div>

          {/* Signature Pad Area */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                <PenTool size={14} className="text-indigo-600" /> Draw E-Signature Below (Finger, Stylus, or Mouse)
              </label>
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition-colors border border-rose-200"
              >
                <RotateCcw size={12} /> Clear Canvas
              </button>
            </div>

            <div className="relative border-2 border-indigo-200 rounded-xl bg-slate-50/50 p-2 shadow-inner group hover:border-indigo-400 transition-colors">
              <div className="h-40 w-full bg-white rounded-lg shadow-sm overflow-hidden relative">
                <SignaturePad
                  ref={sigPadRef}
                  onEnd={() => {
                    setHasDrawn(true);
                    setErrorMsg('');
                  }}
                />
                
                {/* Visual Guidelines inside Canvas */}
                <div className="absolute bottom-6 left-6 right-6 border-b-2 border-dashed border-slate-300 pointer-events-none flex justify-between items-end pb-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">X Sign Here</span>
                  <span className="text-[9px] font-mono text-slate-400">{verificationId}</span>
                </div>
              </div>

              <div className="mt-2 flex justify-between items-center text-[10px] text-slate-500 px-1">
                <span>Ink Color: <strong className="text-slate-800">Navy Blue Ink</strong></span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <ShieldCheck size={12} /> Touch & Mouse Enabled
                </span>
              </div>
            </div>
          </div>

          {/* Legal E-Sign Disclosure */}
          <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-2">
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                id="esignTerms"
                checked={agreeTerms}
                onChange={e => setAgreeTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded"
              />
              <label htmlFor="esignTerms" className="text-xs text-slate-700 leading-snug cursor-pointer">
                I agree that my drawn e-signature above on this digital signature pad is my binding legal signature, equivalent to a physical handwritten signature under the ESIGN Act (15 U.S.C. § 7001).
              </label>
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-2">
              <X size={16} className="text-rose-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

        </div>

        {/* Footer */}
        <footer className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
          <div className="text-[11px] text-slate-500 flex items-center gap-1 font-mono">
            <Lock size={12} className="text-slate-400" />
            <span>Encrypted Audit Trail Enabled</span>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSignature}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg hover:shadow-indigo-500/20 transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 size={16} /> Apply & Verify E-Signature
            </button>
          </div>
        </footer>

      </div>
    </div>
  );
};

export default DocumentESignaturePadModal;

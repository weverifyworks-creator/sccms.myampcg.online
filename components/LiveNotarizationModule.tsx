import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, FileText, Upload, CheckCircle, Video, PenTool, CreditCard, X, Mic, MicOff, Video as VideoIcon, VideoOff, Maximize, PhoneCall, ShieldCheck, FileSignature, Stamp, Plus, FileImage, Send, Copy, Share2, Bookmark } from 'lucide-react';

interface LiveNotarizationModuleProps {
  onClose: () => void;
}

const LiveNotarizationModule: React.FC<LiveNotarizationModuleProps> = ({ onClose }) => {
  const [step, setStep] = useState(1);
  const [idFront, setIdFront] = useState<string | null>(null);
  const [idBack, setIdBack] = useState<string | null>(null);
  const [idVerified, setIdVerified] = useState(false);
  const [document, setDocument] = useState<string | null>(null);
  const [documentAccepted, setDocumentAccepted] = useState(false);
  
  // Invitation details
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitationUrl, setInvitationUrl] = useState('');
  const [invitationSent, setInvitationSent] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Signature and Notary fields
  const [fields, setFields] = useState<any[]>([]);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  
  // Video chat state
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);

  // Transaction state
  const [transactionProcessed, setTransactionProcessed] = useState(false);

  // Refs for uploads
  const idFrontInputRef = useRef<HTMLInputElement>(null);
  const idBackInputRef = useRef<HTMLInputElement>(null);
  const docUploadRef = useRef<HTMLInputElement>(null);
  const layoutContainerRef = useRef<HTMLDivElement>(null);

  const handleIdFileUpload = (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (side === 'front') setIdFront(event.target?.result as string);
        else setIdBack(event.target?.result as string);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleVerifyId = () => {
    setIdVerified(true);
  };

  const handleSendInvitation = (e: React.FormEvent) => {
    e.preventDefault();
    const sessionId = Math.random().toString(36).substr(2, 9).toUpperCase();
    const accessUrl = `${window.location.origin}/notarize/session-${sessionId}`;
    setInvitationUrl(accessUrl);
    setInvitationSent(true);
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(invitationUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setDocument(event.target?.result as string);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const addField = (type: string) => {
    let customText = '';
    if (type === 'notary_disclaimer') {
      customText = 'This digital notarization was performed via secure two-way audio-video communication pursuant to State remote online notarization (RON) laws.';
    } else if (type === 'notary_affirmation') {
      customText = 'The principal solemnly affirms under penalty of perjury that the signatures and statements herein are true and correct.';
    } else if (type === 'notary_acknowledgement') {
      customText = 'State of Compliance. Subscribed, sworn to, and acknowledged before me this day via remote audio-video communication by the principal.';
    }
    setFields([...fields, { id: Date.now(), type, x: 100, y: 150 + fields.length * 40, text: customText }]);
  };

  const handleSignatureComplete = () => {
    setSignatureData('SIGNED_BY_USER');
    addField('client_signature');
  };

  const renderStep1 = () => (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="text-3xl font-black text-slate-800 tracking-tighter uppercase mb-2">Identity Verification</h2>
        <p className="text-slate-500 font-medium text-sm">Upload clear images of both sides of the principal's government-issued ID to proceed with verification.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <input 
          type="file" 
          ref={idFrontInputRef} 
          onChange={(e) => handleIdFileUpload(e, 'front')} 
          accept="image/*" 
          className="hidden" 
        />
        <div 
          className="border-4 border-dashed border-slate-200 rounded-[2rem] p-8 flex flex-col items-center justify-center gap-4 bg-slate-50 hover:bg-slate-100/80 hover:border-indigo-400 transition-all cursor-pointer min-h-[250px] overflow-hidden relative group" 
          onClick={() => idFrontInputRef.current?.click()}
        >
          {idFront ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/5 group-hover:bg-black/20 transition-all">
              <img src={idFront} alt="ID Front" className="w-full h-full object-cover" />
              <div className="absolute top-4 right-4 bg-emerald-500 text-white p-2 rounded-full shadow-lg">
                <CheckCircle size={16} />
              </div>
              <span className="absolute bottom-4 bg-black/60 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">Change Front Image</span>
            </div>
          ) : (
            <>
              <div className="p-4 bg-white rounded-full shadow-md text-slate-400 group-hover:text-indigo-600 group-hover:scale-110 transition-all duration-300">
                <User size={36} />
              </div>
              <div className="text-center">
                <p className="font-black text-slate-700 uppercase tracking-widest text-xs">Upload ID (Front)</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">PNG, JPG, or WEBP</p>
              </div>
            </>
          )}
        </div>
        
        <input 
          type="file" 
          ref={idBackInputRef} 
          onChange={(e) => handleIdFileUpload(e, 'back')} 
          accept="image/*" 
          className="hidden" 
        />
        <div 
          className="border-4 border-dashed border-slate-200 rounded-[2rem] p-8 flex flex-col items-center justify-center gap-4 bg-slate-50 hover:bg-slate-100/80 hover:border-indigo-400 transition-all cursor-pointer min-h-[250px] overflow-hidden relative group" 
          onClick={() => idBackInputRef.current?.click()}
        >
          {idBack ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/5 group-hover:bg-black/20 transition-all">
              <img src={idBack} alt="ID Back" className="w-full h-full object-cover" />
              <div className="absolute top-4 right-4 bg-emerald-500 text-white p-2 rounded-full shadow-lg">
                <CheckCircle size={16} />
              </div>
              <span className="absolute bottom-4 bg-black/60 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">Change Back Image</span>
            </div>
          ) : (
            <>
              <div className="p-4 bg-white rounded-full shadow-md text-slate-400 group-hover:text-indigo-600 group-hover:scale-110 transition-all duration-300">
                <CreditCard size={36} />
              </div>
              <div className="text-center">
                <p className="font-black text-slate-700 uppercase tracking-widest text-xs">Upload ID (Back)</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">PNG, JPG, or WEBP</p>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex justify-center mt-8">
        <button 
          onClick={handleVerifyId}
          disabled={!idFront || !idBack || idVerified}
          className={`py-4 px-12 rounded-2xl font-black uppercase tracking-widest transition-all shadow-lg ${
            idVerified 
              ? 'bg-emerald-500 text-white shadow-emerald-500/20 cursor-default'
              : !idFront || !idBack 
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20 active:scale-95'
          }`}
        >
          {idVerified ? 'Identity Verified ✅' : 'Verify Identity'}
        </button>
      </div>

      {idVerified && (
        <div className="flex justify-end mt-12 border-t pt-8">
          <button onClick={() => setStep(2)} className="py-3 px-8 bg-slate-800 text-white rounded-xl font-bold hover:bg-black transition-colors flex items-center gap-2">
            Next: Upload Document <span className="text-lg">&rarr;</span>
          </button>
        </div>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="p-8 max-w-7xl mx-auto flex flex-col h-[85vh]">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tighter uppercase">Document Preparation</h2>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-1">Upload and arrange notarization fields</p>
        </div>
        
        {document && (
          <div className="flex gap-4 w-full lg:w-auto">
            <button 
              onClick={() => { setDocumentAccepted(true); setStep(3); }} 
              className="flex-1 lg:flex-none py-3.5 px-8 bg-emerald-600 text-white rounded-xl font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20 hover:bg-emerald-700 active:scale-95 transition-all text-xs text-center"
            >
              Accept & Begin Live Notarization
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-8 min-h-0">
        {/* Left tools/invite panel */}
        <div className="w-full lg:w-80 bg-slate-50 border-2 border-slate-100 rounded-3xl p-6 flex flex-col gap-6 overflow-y-auto">
          {/* Invitation block */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px] mb-3 border-b-2 border-slate-100 pb-2 flex items-center gap-2">
              <Share2 size={12} className="text-indigo-500" />
              Invite Principal to RON
            </h3>
            {!invitationSent ? (
              <form onSubmit={handleSendInvitation} className="space-y-3">
                <div>
                  <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Email Address</label>
                  <input 
                    type="email" 
                    required
                    value={inviteEmail} 
                    onChange={e => setInviteEmail(e.target.value)}
                    placeholder="principal@example.com"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Send size={10} /> Send Invitation
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-start gap-2 text-emerald-800">
                  <CheckCircle size={16} className="shrink-0 mt-0.5" />
                  <div className="text-[10px]">
                    <p className="font-bold">Invitation Dispatched</p>
                    <p className="text-[9px] opacity-80 mt-0.5">Sent to {inviteEmail}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Secure Access Link</label>
                  <div className="flex gap-1.5">
                    <input 
                      type="text" 
                      readOnly 
                      value={invitationUrl} 
                      className="flex-1 p-2 bg-slate-100 border rounded-lg text-[9px] font-mono outline-none"
                    />
                    <button 
                      onClick={handleCopyUrl}
                      className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"
                      title="Copy URL"
                    >
                      {copiedUrl ? <CheckCircle size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Notary Tools */}
          <div>
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px] mb-3 border-b-2 border-slate-200 pb-2 flex items-center gap-2">
              <Stamp size={12} className="text-indigo-500" />
              Notary Tools
            </h3>
            
            <div className="grid grid-cols-1 gap-2.5">
              <button onClick={() => addField('notary_seal')} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-all text-left group shadow-sm">
                <Stamp className="text-indigo-500 group-hover:scale-110 transition-transform" size={16} />
                <span className="font-bold text-[10px] text-slate-700 uppercase tracking-wider">Notary Seal</span>
              </button>
              
              <button onClick={() => addField('notary_sig')} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-all text-left group shadow-sm">
                <PenTool className="text-indigo-500 group-hover:scale-110 transition-transform" size={16} />
                <span className="font-bold text-[10px] text-slate-700 uppercase tracking-wider">Notary Signature</span>
              </button>

              <button onClick={() => addField('date')} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-all text-left group shadow-sm">
                <span className="text-base">📅</span>
                <span className="font-bold text-[10px] text-slate-700 uppercase tracking-wider">Date Field</span>
              </button>

              <button onClick={() => addField('client_sig_req')} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-rose-300 transition-all text-left group shadow-sm">
                <FileSignature className="text-rose-500 group-hover:scale-110 transition-transform" size={16} />
                <span className="font-bold text-[10px] text-slate-700 uppercase tracking-wider">Req. Client Sig</span>
              </button>
            </div>
          </div>

          {/* RON Disclaimers & Acknowledgements */}
          <div>
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-[10px] mb-3 border-b-2 border-slate-200 pb-2 flex items-center gap-2">
              <Bookmark size={12} className="text-indigo-500" />
              RON Disclaimers & Affirmations
            </h3>

            <div className="grid grid-cols-1 gap-2.5">
              <button 
                onClick={() => addField('notary_disclaimer')} 
                className="p-3 bg-slate-100/50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left group shadow-sm transition-all flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 text-indigo-600 font-black text-[9px] uppercase tracking-wider">
                  <Plus size={12} /> RON Disclaimer
                </div>
                <p className="text-[9px] text-slate-500 font-medium line-clamp-2">"This digital notarization was performed via secure two-way audio-video communication pursuant to State remote online notarization (RON) laws."</p>
              </button>

              <button 
                onClick={() => addField('notary_affirmation')} 
                className="p-3 bg-slate-100/50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left group shadow-sm transition-all flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 text-indigo-600 font-black text-[9px] uppercase tracking-wider">
                  <Plus size={12} /> Affirmation Statement
                </div>
                <p className="text-[9px] text-slate-500 font-medium line-clamp-2">"The principal solemnly affirms under penalty of perjury that the signatures and statements herein are true and correct."</p>
              </button>

              <button 
                onClick={() => addField('notary_acknowledgement')} 
                className="p-3 bg-slate-100/50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left group shadow-sm transition-all flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 text-indigo-600 font-black text-[9px] uppercase tracking-wider">
                  <Plus size={12} /> Certificate of Acknowledgement
                </div>
                <p className="text-[9px] text-slate-500 font-medium line-clamp-2">"State of Compliance. Subscribed, sworn to, and acknowledged before me this day via remote audio-video communication by the principal."</p>
              </button>
            </div>
          </div>
        </div>

        {/* Document Viewer */}
        <div className="flex-1 bg-slate-200 rounded-3xl border-4 border-slate-300 overflow-hidden relative flex flex-col" ref={layoutContainerRef}>
          {!document ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
              <input type="file" ref={docUploadRef} onChange={handleDocUpload} accept="application/pdf,image/*" className="hidden" />
              <button 
                onClick={() => docUploadRef.current?.click()}
                className="w-full max-w-md border-4 border-dashed border-slate-400 rounded-[3rem] p-16 hover:bg-slate-300/50 hover:border-indigo-400 transition-all group flex flex-col items-center"
              >
                <div className="bg-white p-6 rounded-full shadow-md group-hover:scale-110 transition-transform duration-300 mb-6">
                  <Upload size={48} className="text-indigo-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-700 uppercase tracking-tight mb-2">Upload Document</h3>
                <p className="text-slate-500 font-medium">PDF, PNG, JPG accepted</p>
              </button>
            </div>
          ) : (
            <div className="relative w-full h-full overflow-auto bg-slate-900/5 p-8 flex justify-center items-start">
              <div className="relative shadow-2xl bg-white min-w-[600px] min-h-[800px] max-w-full">
                {document.startsWith('data:image') ? (
                  <img src={document} alt="Document" className="w-full h-auto pointer-events-none" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-20">
                    <FileText size={64} className="mb-4" />
                    <p className="font-bold uppercase tracking-widest text-sm text-center">Document Preview</p>
                    <p className="text-xs mt-2">In a real environment, PDF rendering would occur here.</p>
                  </div>
                )}

                {/* Draggable Fields */}
                {fields.map(field => (
                  <motion.div
                    key={field.id}
                    drag
                    dragConstraints={layoutContainerRef}
                    dragMomentum={false}
                    className="absolute cursor-move z-10"
                    style={{ x: field.x, y: field.y }}
                  >
                    {field.type === 'notary_seal' && (
                      <div className="w-32 h-32 rounded-full border-4 border-indigo-600 border-double flex items-center justify-center bg-white/90 backdrop-blur-sm shadow-xl">
                        <div className="text-center">
                          <ShieldCheck size={32} className="mx-auto text-indigo-600 mb-1" />
                          <div className="text-[6px] font-black uppercase text-indigo-900">Official Notary Seal</div>
                        </div>
                      </div>
                    )}
                    {field.type === 'notary_sig' && (
                      <div className="border-b-2 border-slate-800 pb-1 px-4 min-w-[200px] text-center bg-yellow-100/50 backdrop-blur-sm border border-yellow-300 border-dashed">
                        <span className="text-2xl font-serif text-slate-800 italic">Notary Signature</span>
                      </div>
                    )}
                    {field.type === 'date' && (
                      <div className="border-b border-slate-800 pb-1 px-4 text-center text-sm font-mono bg-blue-50/50 border border-blue-200 border-dashed">
                        {new Date().toLocaleDateString()}
                      </div>
                    )}
                    {field.type === 'client_sig_req' && (
                      <div className="border-2 border-rose-500 border-dashed p-4 bg-rose-50/80 min-w-[250px] flex flex-col items-center justify-center relative">
                        <div className="absolute -top-3 bg-rose-500 text-white text-[8px] font-black px-2 py-1 uppercase tracking-widest rounded">Sign Here</div>
                        <FileSignature size={24} className="text-rose-400 opacity-50" />
                      </div>
                    )}
                    {field.type === 'client_signature' && (
                      <div className="border-b-2 border-slate-800 pb-1 px-4 min-w-[200px] text-center">
                        <span className="text-3xl font-serif text-slate-800 italic">{signatureData || 'Signed Name'}</span>
                      </div>
                    )}
                    
                    {/* RON disclaimers */}
                    {field.type === 'notary_disclaimer' && (
                      <div className="max-w-[250px] p-3 border-2 border-indigo-500 bg-indigo-50/90 text-indigo-950 font-medium text-[9px] rounded-xl shadow-lg border-dashed">
                        <div className="text-[7px] font-black uppercase tracking-widest text-indigo-600 mb-1">RON Disclaimer</div>
                        {field.text}
                      </div>
                    )}
                    {field.type === 'notary_affirmation' && (
                      <div className="max-w-[250px] p-3 border-2 border-indigo-500 bg-indigo-50/90 text-indigo-950 font-medium text-[9px] rounded-xl shadow-lg border-dashed">
                        <div className="text-[7px] font-black uppercase tracking-widest text-indigo-600 mb-1">Affirmation Statement</div>
                        {field.text}
                      </div>
                    )}
                    {field.type === 'notary_acknowledgement' && (
                      <div className="max-w-[250px] p-3 border-2 border-indigo-500 bg-indigo-50/90 text-indigo-950 font-medium text-[9px] rounded-xl shadow-lg border-dashed">
                        <div className="text-[7px] font-black uppercase tracking-widest text-indigo-600 mb-1">Certificate of Acknowledgement</div>
                        {field.text}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="w-full h-[90vh] flex flex-col bg-slate-950 rounded-3xl overflow-hidden relative shadow-2xl border border-slate-800">
      <header className="bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
            <span className="text-white font-black uppercase tracking-widest text-xs">Live Notarization Session</span>
          </div>
          <div className="h-4 w-px bg-slate-700 mx-2"></div>
          <span className="text-slate-400 text-xs font-mono">Session ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setStep(4)} className="py-2 px-6 bg-indigo-600 text-white text-xs font-black uppercase tracking-widest rounded-lg hover:bg-indigo-500 transition-colors">
            Process Transaction
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Left: Video Panel */}
        <div className="w-1/3 min-w-[320px] bg-slate-900 border-r border-slate-800 flex flex-col p-4 gap-4 overflow-y-auto">
          {/* Participant 1 */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-800 aspect-video border border-slate-700 group">
            <img src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&q=80" alt="Signer" className="w-full h-full object-cover" />
            <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg flex items-center gap-2">
              <User size={12} className="text-slate-300" />
              <span className="text-white text-[10px] font-bold uppercase tracking-widest">Signer (Client)</span>
            </div>
          </div>
          
          {/* Notary */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-800 aspect-video border border-slate-700 group">
            <img src="https://images.unsplash.com/photo-1560250097-0b93528c311a?w=800&q=80" alt="Notary" className="w-full h-full object-cover" />
            <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg flex items-center gap-2">
              <ShieldCheck size={12} className="text-emerald-400" />
              <span className="text-white text-[10px] font-bold uppercase tracking-widest">Notary Public</span>
            </div>
          </div>

          {/* Invitation status indicator in Live Session */}
          {invitationSent && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-[10px] space-y-1 text-slate-300">
              <div className="flex justify-between items-center">
                <span className="font-bold text-white uppercase tracking-wider">Secure Access Link</span>
                <span className="text-emerald-400 font-bold uppercase tracking-widest">Session Active</span>
              </div>
              <p className="font-mono text-slate-400 select-all truncate">{invitationUrl}</p>
              <button 
                onClick={handleCopyUrl}
                className="w-full mt-1.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded font-black uppercase tracking-widest flex items-center justify-center gap-1.5"
              >
                {copiedUrl ? <CheckCircle size={10} /> : <Copy size={10} />}
                {copiedUrl ? 'Copied' : 'Copy Access Link'}
              </button>
            </div>
          )}

          {/* Controls */}
          <div className="mt-auto flex justify-center gap-4 py-4">
            <button onClick={() => setMicOn(!micOn)} className={`p-4 rounded-full transition-all ${micOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-500 text-white shadow-lg shadow-red-500/20'}`}>
              {micOn ? <Mic size={20} /> : <MicOff size={20} />}
            </button>
            <button onClick={() => setVideoOn(!videoOn)} className={`p-4 rounded-full transition-all ${videoOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-red-500 text-white shadow-lg shadow-red-500/20'}`}>
              {videoOn ? <VideoIcon size={20} /> : <VideoOff size={20} />}
            </button>
            <button className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/20 transition-all">
              <PhoneCall size={20} />
            </button>
          </div>
        </div>

        {/* Right: Document Viewer */}
        <div className="flex-1 bg-slate-200 relative flex flex-col">
          <div className="absolute top-4 right-4 z-20 flex gap-2">
             {!signatureData && (
                <button 
                  onClick={handleSignatureComplete} 
                  className="py-2.5 px-6 bg-indigo-600 text-white text-xs font-black uppercase tracking-widest rounded-xl shadow-lg shadow-indigo-900/20 flex items-center gap-2 hover:bg-indigo-700 active:scale-95 transition-all"
                >
                  <PenTool size={16} /> Sign Document
                </button>
             )}
             <button onClick={() => addField('notary_seal')} className="py-2.5 px-4 bg-white text-slate-800 text-xs font-black uppercase tracking-widest rounded-xl shadow-lg border border-slate-200 flex items-center gap-2 hover:bg-slate-50 active:scale-95 transition-all">
                <Stamp size={16} className="text-indigo-600" /> Notary Seal
             </button>
          </div>

          <div className="flex-1 overflow-auto p-8 flex justify-center bg-slate-900/10">
            <div className="relative shadow-2xl bg-white min-w-[600px] min-h-[800px] max-w-full">
              {document && document.startsWith('data:image') ? (
                <img src={document} alt="Document" className="w-full h-auto pointer-events-none" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-20">
                  <FileText size={64} className="mb-4" />
                  <p className="font-bold uppercase tracking-widest text-sm text-center">Approved Document</p>
                </div>
              )}

              {/* Draggable Fields for Live Session */}
              {fields.map(field => (
                <motion.div
                  key={field.id}
                  drag
                  dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }} // Simulate locked or limited drag if needed, but requirements say notary can place fields.
                  className="absolute cursor-move z-10"
                  style={{ x: field.x, y: field.y }}
                >
                  {field.type === 'notary_seal' && (
                    <div className="w-32 h-32 rounded-full border-4 border-indigo-600 border-double flex items-center justify-center bg-white/90 backdrop-blur-sm shadow-xl">
                      <div className="text-center">
                        <ShieldCheck size={32} className="mx-auto text-indigo-600 mb-1" />
                        <div className="text-[6px] font-black uppercase text-indigo-900">Official Notary Seal</div>
                      </div>
                    </div>
                  )}
                  {field.type === 'notary_sig' && (
                    <div className="border-b-2 border-slate-800 pb-1 px-4 min-w-[200px] text-center bg-yellow-100/50 backdrop-blur-sm border border-yellow-300 border-dashed">
                      <span className="text-2xl font-serif text-slate-800 italic">Notary Signature</span>
                    </div>
                  )}
                  {field.type === 'client_signature' && (
                    <div className="border-b-2 border-slate-800 pb-1 px-4 min-w-[200px] text-center">
                      <span className="text-3xl font-serif text-slate-800 italic text-blue-800">{signatureData || 'Signed Name'}</span>
                    </div>
                  )}
                  {/* Disclaimers & Affirmations */}
                  {field.type === 'notary_disclaimer' && (
                    <div className="max-w-[250px] p-3 border-2 border-indigo-500 bg-indigo-50/90 text-indigo-950 font-medium text-[9px] rounded-xl shadow-lg border-dashed">
                      <div className="text-[7px] font-black uppercase tracking-widest text-indigo-600 mb-1">RON Disclaimer</div>
                      {field.text}
                    </div>
                  )}
                  {field.type === 'notary_affirmation' && (
                    <div className="max-w-[250px] p-3 border-2 border-indigo-500 bg-indigo-50/90 text-indigo-950 font-medium text-[9px] rounded-xl shadow-lg border-dashed">
                      <div className="text-[7px] font-black uppercase tracking-widest text-indigo-600 mb-1">Affirmation Statement</div>
                      {field.text}
                    </div>
                  )}
                  {field.type === 'notary_acknowledgement' && (
                    <div className="max-w-[250px] p-3 border-2 border-indigo-500 bg-indigo-50/90 text-indigo-950 font-medium text-[9px] rounded-xl shadow-lg border-dashed">
                      <div className="text-[7px] font-black uppercase tracking-widest text-indigo-600 mb-1">Certificate of Acknowledgement</div>
                      {field.text}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="flex flex-col items-center justify-center h-[80vh] p-8">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-center">
        <div className="bg-slate-900 p-8 text-white">
          <ShieldCheck size={64} className="mx-auto mb-4 text-emerald-400" />
          <h2 className="text-3xl font-black uppercase tracking-tighter">Process Transaction</h2>
          <p className="text-slate-400 mt-2 font-medium">Finalize the notarization session and complete payment.</p>
        </div>
        
        <div className="p-8 bg-slate-50">
          <div className="aspect-video bg-white rounded-2xl border-2 border-slate-200 overflow-hidden mb-8 shadow-inner flex items-center justify-center relative">
            {/* Stripe Iframe Simulator */}
            <iframe 
              src="https://buy.stripe.com/00w3cvbH81Xzd9y8dn5sA01" 
              className="w-full h-full border-0"
              title="Stripe Payment"
              onError={(e) => {
                 (e.target as any).style.display = 'none';
              }}
            />
            <div className="absolute text-slate-400 flex flex-col items-center pointer-events-none">
               <CreditCard size={48} className="mb-4 opacity-50" />
               <p className="text-xs font-black uppercase tracking-widest text-center px-8">Secure Payment Gateway<br/>(If blocked by browser, use direct link)</p>
            </div>
          </div>

          <div className="flex gap-4">
            <button onClick={onClose} className="flex-1 py-4 bg-white border-2 border-slate-200 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-100 transition-colors">
              Cancel
            </button>
            <button 
              onClick={() => { setTransactionProcessed(true); setTimeout(onClose, 2000); }} 
              className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 active:scale-95 transition-all"
            >
              Complete Notarization
            </button>
          </div>
          
          {transactionProcessed && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 text-emerald-600 font-bold flex justify-center items-center gap-2">
              <CheckCircle size={20} /> Transaction Completed Successfully!
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-fade-in-fast">
      <div className="w-full max-w-[1400px] bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <header className="bg-slate-50 border-b border-slate-200 p-6 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/20">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Live Remote Notarization</h1>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">AMPCG Compliance Gateway</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all shadow-sm">
            <X size={24} />
          </button>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-white custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {step === 1 && renderStep1()}
              {step === 2 && renderStep2()}
              {step === 3 && renderStep3()}
              {step === 4 && renderStep4()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default LiveNotarizationModule;


import React, { useState, useEffect, useRef } from 'react';
import * as emailService from '../services/emailService';
import { draftEmailWithAi } from '../services/geminiService';
import { Email, User } from '../types';
import { useData } from '../context/DataContext';
const headerLogo = '/header_logo.png';

const foundationLogo = '/ampcgfoundationlogo.png';

interface ComposeEmailProps {
  currentUser: User;
  onClose: () => void;
  onEmailSent: (email: Email) => void;
  data: { to: string; subject: string; body: string };
  onDataChange: (data: { to: string; subject: string; body: string }) => void;
  onOpenContacts: () => void;
  onOpenTemplates: () => void;
  isReply: boolean;
  users: User[];
  bccAddress: string;
  attachment?: { filename: string; content: string; mimeType: string; } | null;
  onAttachmentChange?: (attachment: { filename: string; content: string; mimeType: string; } | null) => void;
  attachments?: Array<{ filename: string; content: string; mimeType: string; }>;
  onAttachmentsChange?: (attachments: Array<{ filename: string; content: string; mimeType: string; }>) => void;
  managedFiles?: Array<{ id: string; name: string; type?: string; size?: number; content: string; }>;
}

const ComposeEmail: React.FC<ComposeEmailProps> = ({ 
  currentUser, 
  onClose, 
  onEmailSent, 
  data, 
  onDataChange, 
  onOpenContacts, 
  onOpenTemplates, 
  isReply, 
  users, 
  bccAddress, 
  attachment, 
  onAttachmentChange,
  attachments,
  onAttachmentsChange,
  managedFiles
}) => {
  const { state, setEmailStatus } = useData();
  const fromAddress = 'helpdesk@myampcg.online';
  const availableFiles = managedFiles || state?.managedFiles || [];

  const [showPortalDocPicker, setShowPortalDocPicker] = useState(false);
  const [docSearch, setDocSearch] = useState('');

  // Support both array props and legacy single attachment prop
  const activeAttachments = attachments 
    ? attachments 
    : (attachment ? [attachment] : []);

  const updateAttachments = (newList: Array<{ filename: string; content: string; mimeType: string; }>) => {
    if (onAttachmentsChange) {
      onAttachmentsChange(newList);
    }
    if (onAttachmentChange) {
      onAttachmentChange(newList.length > 0 ? newList[0] : null);
    }
  };

  useEffect(() => {
    if (!data.subject) {
      onDataChange({ ...data, subject: 'Compliance' });
    }
  }, []);
  
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusIsError, setStatusIsError] = useState(false);
  
  const [showAiDrafter, setShowAiDrafter] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [aiError, setAiError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentDate = new Date().toLocaleString();
  
  const signaturePlainText = `
--
${currentUser.name} (ID: ${currentUser.empId})
AMPCG LLP Client Support Team
Agent/Client Relations & Operative Support Team

Please direct all correspondence to the Helpdesk:
w: www.ampcgfoundation.org
e: helpdesk@myampcg.online

Sent on: ${currentDate}
`;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      onDataChange({ ...data, [name]: value });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newAttachments = [...activeAttachments];
    let addedCount = 0;

    for (const file of files) {
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        setStatusMessage(`File "${file.name}" exceeds the 100MB limit.`);
        continue;
      }
      try {
        const base64Content = await emailService.blobToBase64(file);
        newAttachments.push({
          filename: file.name,
          content: base64Content,
          mimeType: file.type || 'application/octet-stream'
        });
        addedCount++;
      } catch (error) {
        console.error("Error reading file:", error);
        setStatusMessage(`Error reading attachment "${file.name}".`);
      }
    }

    if (addedCount > 0) {
      setStatusMessage(''); // clear error message
      updateAttachments(newAttachments);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (indexToRemove: number) => {
    const updated = activeAttachments.filter((_, idx) => idx !== indexToRemove);
    updateAttachments(updated);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClearAllAttachments = () => {
    updateAttachments([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    setStatusMessage('');
    setStatusIsError(false);

    const targetEndpoint = state?.emailServiceEndpoint || '/api/email/send';

    const fullBody = data.body + '\n\n' + signaturePlainText;
    const htmlBodyContent = data.body.replace(/\n/g, '<br>');
    const fullHtmlBody = `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #333;">${htmlBodyContent}${emailService.generateSignature(currentUser)}</div>`;

    const result = await emailService.sendEmail(targetEndpoint, {
      to: data.to,
      bcc: bccAddress || 'helpdesk@myampcg.online',
      replyTo: 'helpdesk@myampcg.online',
      subject: data.subject,
      body: fullBody,
      htmlBody: fullHtmlBody,
      attachment: activeAttachments.length > 0 ? activeAttachments[0] : undefined,
      attachments: activeAttachments.length > 0 ? activeAttachments : undefined,
    });

    setIsSending(false);
    setStatusMessage(result.message);
    setStatusIsError(!result.success);

    if (result.success) {
      setEmailStatus('ok');
      const recipientUser = users.find(u => u.email && u.email.toLowerCase() === data.to.toLowerCase());
      const sentEmail: Email = {
        id: `EML-SENT-${Date.now()}`,
        from: currentUser.name,
        to: data.to,
        senderId: currentUser.id,
        recipientId: recipientUser ? recipientUser.id : undefined,
        subject: data.subject,
        body: data.body,
        htmlBody: fullHtmlBody,
        timestamp: new Date().toISOString(),
        attachment: activeAttachments.length > 0 ? activeAttachments[0] : undefined,
        attachments: activeAttachments.length > 0 ? activeAttachments : undefined,
      };

      updateAttachments([]);
      if (fileInputRef.current) {
          fileInputRef.current.value = '';
      }

      onEmailSent(sentEmail);
      onClose();
    } else {
      setEmailStatus('error');
    }
  };

  const handleGenerateDraft = async () => {
    if (!aiPrompt.trim()) return;
    setIsDrafting(true);
    setAiError('');

    try {
        const result = await draftEmailWithAi(aiPrompt, currentUser.name);
        onDataChange({
            ...data,
            subject: result.subject,
            body: result.body,
        });
        setShowAiDrafter(false);
        setAiPrompt('');
    } catch (error) {
        setAiError(error instanceof Error ? error.message : 'An unknown error occurred.');
    } finally {
        setIsDrafting(false);
    }
  };

  return (
    <div style={{ width: '640px', height: 'auto', resize: 'both', overflow: 'auto' }} className="relative bg-white rounded-xl shadow-2xl p-6 border-t-8 border-blue-600 flex flex-col max-h-[90vh]">
      <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-200 shrink-0">
        <div className="flex items-center gap-3">
          <img 
            src={foundationLogo} 
            alt="AMPCG Logo" 
            className="h-11 w-auto object-contain rounded drop-shadow-sm border border-slate-200/80 bg-white p-0.5" 
            onError={(e) => { e.currentTarget.src = headerLogo; }}
          />
          <div>
            <h2 className="text-xl font-black text-gray-900 tracking-tight leading-tight">
              {isReply ? 'Reply to Official Correspondence' : 'Compose Official Correspondence'}
            </h2>
            <p className="text-[11px] text-slate-500 font-medium">
              AMP Client Support &bull; Official Agency Correspondence &amp; Verification Suite
            </p>
          </div>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="space-y-4 shrink-0">
          <div className="p-2 bg-gray-100 rounded-md text-sm">
            <span className="font-semibold text-gray-600">From:</span>
            <span className="ml-2 text-gray-800">{fromAddress}</span>
          </div>
          <div>
            <label htmlFor="to" className="sr-only">To:</label>
            <div className="flex gap-2">
              <input
                  id="to"
                  name="to"
                  type="email"
                  placeholder="To:"
                  value={data.to}
                  onChange={handleChange}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  readOnly={isReply}
              />
              <button type="button" onClick={onOpenContacts} className="py-2 px-3 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 text-sm">To...</button>
            </div>
          </div>
          <div>
            <label htmlFor="subject" className="sr-only">Subject:</label>
            <div className="flex gap-2">
              <input
                  id="subject"
                  name="subject"
                  type="text"
                  placeholder="Subject:"
                  value={data.subject}
                  onChange={handleChange}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
              />
              <button type="button" onClick={onOpenTemplates} className="py-2 px-3 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 text-sm">Templates</button>
            </div>
          </div>
        </div>
        
        <div className="flex-1 flex flex-col border border-gray-300 rounded-lg overflow-hidden my-4 min-h-[160px]">
          <textarea
            id="body"
            name="body"
            placeholder="Message..."
            value={data.body}
            onChange={handleChange}
            className="w-full p-2 focus:outline-none resize-none flex-1"
            required
            autoFocus={!isReply}
          />
          <div className="p-3 bg-slate-50 text-gray-700 text-xs border-t shrink-0">
            <div className="flex items-start gap-3">
              <img 
                src={foundationLogo} 
                alt="AMPCG Header Logo" 
                className="w-24 sm:w-28 h-auto object-contain rounded border border-slate-200 bg-white p-1 shrink-0 shadow-xs" 
                onError={(e) => { e.currentTarget.src = headerLogo; }}
              />
              <div className="text-xs text-slate-700 leading-snug">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <span>{currentUser.name}</span>
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded">
                    ID: {currentUser.empId}
                  </span>
                </div>
                <div className="text-[11px] text-indigo-900 font-semibold mt-0.5">
                  AMPCG &amp; Community Partners &bull; Client Support Team
                </div>
                <div className="text-[10px] text-slate-500">
                  Agent/Client Relations &amp; Operative Support Team
                </div>
                <div className="text-[10px] text-slate-600 mt-1 border-t border-slate-200 pt-1">
                  <strong>Helpdesk:</strong> <span className="text-blue-600 font-mono">helpdesk@myampcg.online</span> &bull; <strong>Web:</strong> <span className="text-blue-600">www.ampcgfoundation.org</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {activeAttachments.length > 0 && (
          <div className="mb-4 bg-slate-50 border border-slate-200 rounded-lg p-3 shrink-0">
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <span>📎 Attachments ({activeAttachments.length})</span>
              </div>
              <button 
                type="button" 
                onClick={handleClearAllAttachments} 
                className="text-[11px] font-semibold text-red-600 hover:text-red-800 hover:underline"
              >
                Clear All
              </button>
            </div>

            <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto p-1">
              {activeAttachments.map((att, idx) => (
                <div 
                  key={idx} 
                  className="flex items-center gap-2 bg-white border border-slate-300 shadow-sm px-2.5 py-1.5 rounded-md text-xs group hover:border-blue-400 transition-all max-w-[280px]"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8 4a3 3 0 00-3 3v4a3 3 0 006 0V7a1 1 0 112 0v4a5 5 0 01-10 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium text-slate-800 truncate" title={att.filename}>{att.filename}</span>
                  <button 
                    type="button" 
                    onClick={() => handleRemoveAttachment(idx)} 
                    className="text-slate-400 hover:text-red-600 font-bold text-sm ml-1 shrink-0"
                    title="Remove attachment"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto shrink-0">
            <div className="flex justify-between items-center pt-2">
                <div className="flex items-center gap-2">
                    <button
                    type="submit"
                    disabled={isSending || isDrafting}
                    className="py-2 px-8 rounded-lg font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:bg-blue-300 shadow-sm"
                    >
                    {isSending ? 'Sending...' : 'Send'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowAiDrafter(!showAiDrafter)}
                        disabled={isSending || isDrafting}
                        className="py-2 px-4 rounded-lg font-semibold text-purple-700 bg-purple-100 hover:bg-purple-200 transition-colors disabled:opacity-50 flex items-center gap-2"
                        title="Draft with AI"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                        <span>Draft with AI</span>
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      multiple 
                      className="hidden" 
                    />
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isSending || isDrafting}
                        className="py-2 px-3 rounded-lg font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300 transition-colors disabled:opacity-50 flex items-center gap-1.5 text-xs"
                        title="Upload local files"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8 4a3 3 0 00-3 3v4a3 3 0 006 0V7a1 1 0 112 0v4a5 5 0 01-10 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z" clipRule="evenodd" /></svg>
                        <span>Attach Files</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowPortalDocPicker(true)}
                        disabled={isSending || isDrafting}
                        className="py-2 px-3 rounded-lg font-bold text-blue-800 bg-blue-100 hover:bg-blue-200 transition-colors disabled:opacity-50 flex items-center gap-1.5 text-xs border border-blue-300 shadow-sm"
                        title="Select existing verification or client document from portal"
                    >
                        <span>📂 Select Portal Document</span>
                    </button>
                </div>
                <div className="text-sm flex-1 text-right">
                    {statusMessage && <p className={`font-semibold ${statusIsError ? 'text-red-600' : 'text-green-600'}`}>{statusMessage}</p>}
                </div>
            </div>

            {/* Portal Document Selector Modal */}
            {showPortalDocPicker && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 flex flex-col max-h-[85vh]">
                  <div className="flex justify-between items-center pb-3 border-b mb-4">
                    <div>
                      <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <span>📂</span> Select Document from Portal Repository
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">Choose a verification PDF or client file to attach to this email</p>
                    </div>
                    <button 
                      type="button"
                      onClick={() => setShowPortalDocPicker(false)} 
                      className="text-gray-400 hover:text-gray-600 font-bold text-xl px-2"
                    >
                      &times;
                    </button>
                  </div>

                  <div className="mb-4">
                    <input 
                      type="text"
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                      placeholder="Search documents by filename or client name..."
                      className="w-full p-2.5 border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[220px]">
                    {availableFiles.filter(f => !docSearch || f.name.toLowerCase().includes(docSearch.toLowerCase())).length === 0 ? (
                      <div className="p-8 text-center text-gray-500 text-xs bg-gray-50 rounded-xl border border-dashed">
                        No portal documents found matching "{docSearch}".
                      </div>
                    ) : (
                      availableFiles
                        .filter(f => !docSearch || f.name.toLowerCase().includes(docSearch.toLowerCase()))
                        .map((file) => {
                          const isAlreadyAttached = activeAttachments.some(a => a.filename === file.name);
                          return (
                            <div 
                              key={file.id} 
                              className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                                isAlreadyAttached ? 'bg-emerald-50 border-emerald-300' : 'bg-gray-50 border-gray-200 hover:bg-blue-50/50 hover:border-blue-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-lg shrink-0">📄</span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-gray-900 truncate" title={file.name}>{file.name}</p>
                                  <p className="text-[11px] text-gray-500">
                                    {file.size ? `${(file.size / 1024).toFixed(1)} KB` : 'PDF Document'} &bull; Managed File
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={isAlreadyAttached}
                                onClick={async () => {
                                  let cleanContent = file.content || '';
                                  if (cleanContent.startsWith('blob:') || cleanContent.startsWith('http://') || cleanContent.startsWith('https://')) {
                                    try {
                                      const res = await fetch(cleanContent);
                                      const blob = await res.blob();
                                      cleanContent = await emailService.blobToBase64(blob);
                                    } catch (e) {
                                      console.warn("Failed to convert blob URL for attachment:", e);
                                    }
                                  } else if (cleanContent.includes('base64,')) {
                                    cleanContent = cleanContent.split('base64,')[1];
                                  } else if (cleanContent.includes(',')) {
                                    cleanContent = cleanContent.split(',')[1];
                                  }
                                  const newAtt = {
                                    filename: file.name,
                                    content: cleanContent,
                                    mimeType: file.type || 'application/pdf'
                                  };
                                  updateAttachments([...activeAttachments, newAtt]);
                                  setShowPortalDocPicker(false);
                                  setStatusMessage(`Attached "${file.name}" to email.`);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors ${
                                  isAlreadyAttached 
                                    ? 'bg-emerald-200 text-emerald-800 cursor-default' 
                                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                                }`}
                              >
                                {isAlreadyAttached ? '✓ Attached' : '📎 Attach Document'}
                              </button>
                            </div>
                          );
                        })
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowPortalDocPicker(false)}
                      className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
            {showAiDrafter && (
                <div className="mt-4 pt-4 border-t-2 border-dashed border-gray-200">
                    <label htmlFor="ai-prompt" className="block text-sm font-medium text-gray-700 mb-2">Describe the email you want to write:</label>
                    <div className="flex gap-2">
                    <input
                        id="ai-prompt"
                        type="text"
                        value={aiPrompt}
                        onChange={e => setAiPrompt(e.target.value)}
                        placeholder="e.g., Follow up with Jane Doe about our meeting"
                        className="flex-1 p-2 border border-gray-300 rounded-lg"
                        disabled={isDrafting}
                    />
                    <button
                        type="button"
                        onClick={handleGenerateDraft}
                        disabled={isDrafting || !aiPrompt.trim()}
                        className="py-2 px-4 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 disabled:bg-purple-300"
                    >
                        {isDrafting ? '...' : 'Generate'}
                    </button>
                    </div>
                    {aiError && <p className="text-red-500 text-sm mt-2">{aiError}</p>}
                </div>
            )}
        </div>
      </form>
    </div>
  );
};

export default ComposeEmail;

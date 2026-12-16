
import React, { useState } from 'react';
import { LinkCard, User, Notification, Invoice, ClientFormTemplate, AppState, SearchResultItem } from '../types';
import * as emailService from '../services/emailService';
import { generateInvoicePdfAsBase64 } from '../services/pdfService';
import GlobalSearch from './GlobalSearch';
import sidebarLogoGif from '../src/assets/images/regenerated_image_1797144923237.gif';
const sidebarLogo = '/amp_compliance_cms_logo.png';
const sidebarLogoFallback = '/ampcgfoundationlogo.png';
const ampCmsLogo = '/ampcgfoundationlogo.png';

interface MainSidebarProps {
  cards: LinkCard[];
  activeView: string;
  onNavSelect: (view: string) => void;
  currentUser: User;
  intakeFormEndpoint: string;
  advanceDirectiveFormEndpoint: string;
  policyAgreementFormEndpoint: string;
  emailServiceEndpoint: string;
  clientFormTemplates: ClientFormTemplate[];
  emailBccAddress: string;
  addNotification: (notification: Omit<Notification, 'read' | 'timestamp'>) => void;
  addNoteToClientProfile: (clientInfo: { email: string; name?: string }, noteText: string) => void;
  searchState: AppState;
  isSupervisor: boolean;
  onSearchResultClick: (type: SearchResultItem['type'], item: any) => void;
  onAction: (action: string) => void;
  onLogout?: () => void;
}

const MainSidebar: React.FC<MainSidebarProps> = ({ 
    cards, 
    activeView, 
    onNavSelect, 
    currentUser, 
    intakeFormEndpoint,
    advanceDirectiveFormEndpoint,
    policyAgreementFormEndpoint,
    emailServiceEndpoint,
    clientFormTemplates,
    emailBccAddress,
    addNotification,
    addNoteToClientProfile,
    searchState,
    isSupervisor,
    onSearchResultClick,
    onAction,
    onLogout
}) => {
    const [isExpanded, setIsExpanded] = useState(true);
    const [isClientFormsCollapsed, setIsClientFormsCollapsed] = useState(false);
    const enabledTemplates = (clientFormTemplates || []).filter(t => t.isEnabled);

    const [selectedForm, setSelectedForm] = useState<ClientFormTemplate['id']>(enabledTemplates[0]?.id || 'intake');
    const [clientEmail, setClientEmail] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [receiptAmount, setReceiptAmount] = useState('');
    const [formStatus, setFormStatus] = useState<{ type: 'success' | 'error' | ''; message: string }>({ type: '', message: '' });

    const [showPinModal, setShowPinModal] = useState(false);
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');

    const getClientName = (email: string) => {
        const matchingLead = searchState?.leads?.find(l => l.email.toLowerCase() === email.toLowerCase());
        return matchingLead ? matchingLead.fullName : email;
    };

    const sendReceiptEmail = async () => {
        setIsSending(true);
        setFormStatus({ type: '', message: 'Sending receipt...' });
        const template = clientFormTemplates.find(t => t.id === 'invoice_receipt');
        if (!template) {
            setFormStatus({ type: 'error', message: 'Receipt template not found.' });
            setIsSending(false);
            return;
        }

        const replacements: { [key: string]: string } = {
            'CLIENT_EMAIL': clientEmail, 'FORM_NAME': template.name, 'FORM_URL': '',
            'AGENT_NAME': currentUser.name, 'AGENT_EMP_ID': currentUser.empId,
        };
        let subject = template.subject.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);
        let body = template.body.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);
        let attachment: { filename: string; content: string; mimeType: string; } | undefined = undefined;

        try {
            const amountPaid = parseFloat(receiptAmount);
            const clientName = getClientName(clientEmail);
            const tempReceipt: Invoice = {
                id: `receipt-${Date.now()}`,
                client: clientName, 
                email: clientEmail, 
                subtotal: amountPaid, 
                tax: 0,
                total: amountPaid, 
                status: 'Paid', 
                date: new Date().toISOString().split('T')[0],
                description: `Payment received for services rendered. Thank you.`,
                stamps: [{ id: `stamp-paid-${Date.now()}`, type: 'Paid', date: new Date().toLocaleDateString('en-US'), x: 85, y: 15, }],
            };
            const pdfBase64 = await generateInvoicePdfAsBase64(tempReceipt);
            attachment = { filename: `Receipt-${tempReceipt.id}.pdf`, content: pdfBase64, mimeType: 'application/pdf' };
        } catch (error) {
            setFormStatus({ type: 'error', message: 'Failed to generate receipt PDF.' });
            setIsSending(false);
            return;
        }

        const htmlBodyContent = body.replace(/\n/g, '<br>');
        const fullHtmlBody = `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #333;">${htmlBodyContent}${emailService.generateSignature(currentUser)}</div>`;
        const result = await emailService.sendEmail(emailServiceEndpoint, { to: clientEmail, replyTo: 'helpdesk@myampcg.online', bcc: emailBccAddress || 'helpdesk@myampcg.online', subject, body, htmlBody: fullHtmlBody, attachment });

        setIsSending(false);
        if (result.success) {
            setFormStatus({ type: 'success', message: `Receipt sent to ${clientEmail}.` });
            addNoteToClientProfile({ email: clientEmail }, `Sent payment receipt for $${receiptAmount} to client.`);
            setClientEmail('');
            setReceiptAmount('');
            setTimeout(() => setFormStatus({ type: '', message: '' }), 4000);
        } else {
            setFormStatus({ type: 'error', message: result.message });
        }
    };

    const handlePinSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (pinInput === currentUser.pin) {
            setShowPinModal(false);
            setPinInput('');
            setPinError('');
            await sendReceiptEmail();
        } else {
            setPinError('Incorrect PIN. Please try again.');
            setPinInput('');
        }
    };

    const handleSendGenericForm = async () => {
        setIsSending(true);
        setFormStatus({ type: '', message: 'Sending email...' });
        const template = clientFormTemplates.find(t => t.id === selectedForm);
        if (!template) {
            setFormStatus({ type: 'error', message: 'Could not find selected template.' });
            setIsSending(false);
            return;
        }

        let formUrl = '';
        if (selectedForm === 'tic_0059_external') formUrl = `${window.location.origin}/?apply=0059`;
        else if (selectedForm === 'intake') formUrl = intakeFormEndpoint;
        else if (selectedForm === 'directive') formUrl = 'https://directive.myadvancedirective.life';
        else if (selectedForm === 'policy') formUrl = `${policyAgreementFormEndpoint}?email=${encodeURIComponent(clientEmail)}`;
        else if (selectedForm === 'notarization' || selectedForm === 'notarization_invoice') formUrl = 'https://proof.ampcgllp.online';
        else if (selectedForm === 'agency_proof_upload' || selectedForm === 'landlord_letter') formUrl = 'https://weverify.works/upload-verification?recipient=helpdesk@myampcg.online';
        
        const replacements: { [key: string]: string } = {
            'CLIENT_NAME': getClientName(clientEmail), 'CLIENT_EMAIL': clientEmail, 'FORM_NAME': template.name, 'FORM_URL': formUrl,
            'AGENT_NAME': currentUser.name, 'AGENT_EMP_ID': currentUser.empId,
        };
        let subject = template.subject.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);
        let body = template.body.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);
        let attachment: { filename: string; content: string; mimeType: string; } | undefined = undefined;

        if (selectedForm === 'notarization_invoice') {
            try {
                const invoiceSubtotal = 35.00;
                const invoiceTax = invoiceSubtotal * 0.0625;
                const invoiceTotal = invoiceSubtotal + invoiceTax;
                const clientName = getClientName(clientEmail);
                
                const tempInvoice: Invoice = {
                    id: `inv-ron-${Date.now()}`,
                    client: clientName,
                    email: clientEmail,
                    subtotal: invoiceSubtotal,
                    tax: invoiceTax,
                    total: invoiceTotal,
                    status: 'Pending',
                    date: new Date().toISOString().split('T')[0],
                    description: 'Remote Online Notarization (RON) Service Fee',
                    stamps: [],
                };
                const pdfBase64 = await generateInvoicePdfAsBase64(tempInvoice);
                attachment = { filename: `Invoice-RON-${tempInvoice.id}.pdf`, content: pdfBase64, mimeType: 'application/pdf' };
            } catch (error) {
                setFormStatus({ type: 'error', message: 'Failed to generate invoice PDF.' });
                setIsSending(false);
                return;
            }
        }
        
        const htmlBodyContent = body.replace(/\n/g, '<br>');
        const fullHtmlBody = `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #333;">${htmlBodyContent}${emailService.generateSignature(currentUser)}</div>`;
        const result = await emailService.sendEmail(emailServiceEndpoint, { to: clientEmail, replyTo: 'helpdesk@myampcg.online', bcc: emailBccAddress || 'helpdesk@myampcg.online', subject, body, htmlBody: fullHtmlBody, attachment });

        setIsSending(false);
        if (result.success) {
            setFormStatus({ type: 'success', message: `${template.name} sent successfully!` });
            addNoteToClientProfile({ email: clientEmail }, `Sent '${template.name}' to client via email.`);
            setClientEmail('');
            setTimeout(() => setFormStatus({ type: '', message: '' }), 4000);
        } else {
            setFormStatus({ type: 'error', message: result.message });
        }
    };

    const handleSendForm = async () => {
        setFormStatus({ type: '', message: '' });
        if (!clientEmail.trim()) {
            setFormStatus({ type: 'error', message: 'Please enter a client email address.' });
            return;
        }
        if (selectedForm === 'invoice_receipt') {
            if (!receiptAmount || isNaN(parseFloat(receiptAmount))) {
                setFormStatus({ type: 'error', message: 'Please enter a valid amount.' });
                return;
            }
            if (!currentUser.pin) {
                setFormStatus({ type: 'error', message: 'PIN not configured. Contact admin.' });
                return;
            }
            setShowPinModal(true);
            setPinInput('');
            setPinError('');
        } else {
            await handleSendGenericForm();
        }
    };


    return (
        <>
            {showPinModal && (
                <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-[2000]">
                    <form onSubmit={handlePinSubmit} className="bg-white p-6 rounded-lg shadow-xl w-full max-w-sm text-center">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">PIN Required</h3>
                        <p className="text-sm text-gray-600 mb-4">Enter your 4-digit PIN to approve and send the payment receipt.</p>
                        <input
                            type="password"
                            pattern="\d{4}"
                            maxLength={4}
                            value={pinInput}
                            onChange={(e) => {
                                setPinInput(e.target.value.replace(/\D/g, ''));
                                if (pinError) setPinError('');
                            }}
                            className="w-40 mx-auto p-2 border rounded-md text-center text-3xl tracking-[0.5em] font-mono"
                            autoFocus
                        />
                        {pinError && <p className="text-red-500 text-sm mt-2">{pinError}</p>}
                        <div className="flex justify-center gap-4 mt-6">
                            <button type="button" onClick={() => { setShowPinModal(false); setPinError(''); setPinInput(''); }} className="py-2 px-6 bg-gray-200 text-gray-800 rounded-md font-semibold">Cancel</button>
                            <button type="submit" className="py-2 px-6 bg-blue-600 text-white rounded-md font-semibold">Confirm</button>
                        </div>
                    </form>
                </div>
            )}
            <aside className={`bg-gray-800 text-white flex flex-col transition-all duration-300 ease-in-out sticky top-0 h-screen ${isExpanded ? 'w-[340px]' : 'w-20'}`}>
                <div className={`flex items-center p-3 border-b border-gray-700 ${isExpanded ? 'justify-between' : 'justify-center'} relative overflow-hidden`}>
                    {isExpanded ? (
                        <div className="w-full flex flex-col items-center">
                            <img 
                                id="sidebar-logo-img" 
                                src={sidebarLogoGif} 
                                alt="AMPCG Logo" 
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                    const img = e.currentTarget;
                                    if (!img.dataset.fallbackApplied) {
                                        img.dataset.fallbackApplied = 'true';
                                        img.src = sidebarLogoFallback;
                                    }
                                }}
                                style={{ width: '300px', height: '150.997px' }}
                                className="w-[300px] h-[150.997px] object-contain rounded-md drop-shadow-sm" 
                            />
                            <button
                                type="button"
                                id="sidebar-program-award-proof-btn"
                                onClick={() => onAction('toggleAgencyProof')}
                                title="Program Award Proof Docs & SAM.gov Verification"
                                className="w-full mt-2.5 py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 hover:from-indigo-900 hover:to-indigo-800 text-indigo-100 hover:text-white border border-indigo-500/50 flex items-center justify-between text-xs font-bold shadow-md transition-all active:scale-[0.98] cursor-pointer group"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[11px] font-black font-serif shadow-sm group-hover:scale-110 group-hover:bg-indigo-400 transition-all ring-2 ring-indigo-400/40">
                                        i
                                    </span>
                                    <span className="text-[11px] font-bold tracking-tight text-white group-hover:text-indigo-100">
                                        Program Award Proof Docs
                                    </span>
                                </div>
                                <span className="text-[9px] font-black font-mono px-2 py-0.5 bg-indigo-950 text-indigo-300 rounded border border-indigo-700/60 shadow-inner">
                                    SAM.GOV
                                </span>
                            </button>
                        </div>
                    ) : (
                        <div className="w-full flex flex-col items-center gap-3 pt-5 pb-1">
                            <img 
                                id="sidebar-logo-img-collapsed" 
                                src={sidebarLogo} 
                                alt="AMPCG Logo" 
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                    const img = e.currentTarget;
                                    if (!img.dataset.fallbackApplied) {
                                        img.dataset.fallbackApplied = 'true';
                                        img.src = sidebarLogoFallback;
                                    }
                                }}
                                className="h-10 w-auto object-contain opacity-90 rounded-md" 
                            />
                            <button
                                type="button"
                                id="sidebar-program-award-proof-collapsed-btn"
                                onClick={() => onAction('toggleAgencyProof')}
                                title="Program Award Proof Docs & SAM.gov Verification"
                                className="w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white border-2 border-indigo-300 flex items-center justify-center text-sm font-black font-serif shadow-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer ring-2 ring-indigo-500/30"
                            >
                                i
                            </button>
                        </div>
                    )}
                    <button 
                        onClick={() => setIsExpanded(!isExpanded)} 
                        title={isExpanded ? 'Collapse' : 'Expand'} 
                        className="p-1.5 rounded-md hover:bg-gray-700 z-30 absolute top-2 right-2 text-gray-300 hover:text-white transition-colors"
                    >
                        {isExpanded ? '‹' : '›'}
                    </button>
                </div>
                
                {isExpanded && (
                    <div className="p-4 border-b border-gray-700">
                        <GlobalSearch 
                            state={searchState} 
                            isSupervisor={isSupervisor}
                            onResultClick={onSearchResultClick}
                        />
                    </div>
                )}
                
                <nav className="flex-1 overflow-y-auto p-2 space-y-1">
                    
                    <button
                        onClick={() => onAction('newIntake')}
                        title="New Intake"
                        className={`w-full flex items-center gap-4 p-3 rounded-md text-left transition-colors hover:bg-gray-700 ${!isExpanded ? 'justify-center' : ''}`}
                    >
                        <span className="text-xl">📝</span>
                        {isExpanded && <span className="font-semibold">New Intake</span>}
                    </button>

                    <button
                        onClick={() => onAction('toggleDailyMotivation')}
                        title="Daily Inspiration"
                        className={`w-full flex items-center gap-4 p-3 rounded-md text-left transition-colors hover:bg-amber-600/30 text-amber-300 ${!isExpanded ? 'justify-center' : ''}`}
                    >
                        <span className="text-xl">✨</span>
                        {isExpanded && <span className="font-semibold">Daily Inspiration</span>}
                    </button>

                    {cards.filter(card => ['AMP LIHTC Compliance', 'Helpdesk Support', 'File Manager', 'AMPCAP CMS'].includes(card.name)).map(card => (
                        <button 
                            key={card.name}
                            onClick={() => onNavSelect(card.name)}
                            title={card.name}
                            className={`w-full flex items-center gap-4 p-3 rounded-md text-left transition-colors ${activeView === card.name ? 'bg-blue-600' : 'hover:bg-gray-700'} ${!isExpanded ? 'justify-center' : ''}`}
                        >
                            <span className="text-xl">{card.icon}</span>
                            {isExpanded && <span className="font-semibold truncate">{card.name}</span>}
                        </button>
                    ))}
                </nav>

                {isExpanded && (
                    <div className="p-4 border-t border-gray-700">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Client Forms</h3>
                            <button
                                type="button"
                                onClick={() => setIsClientFormsCollapsed(prev => !prev)}
                                className="text-[10px] font-mono text-gray-300 hover:text-white bg-gray-700 hover:bg-gray-600 px-2 py-0.5 rounded transition-colors flex items-center gap-1 border border-gray-600"
                                title={isClientFormsCollapsed ? "Expand Client Forms Module" : "Collapse Client Forms Module"}
                            >
                                <span>{isClientFormsCollapsed ? '▶ Expand' : '▼ Collapse'}</span>
                            </button>
                        </div>
                        {!isClientFormsCollapsed && (
                            enabledTemplates.length > 0 ? (
                                <div className="space-y-3">
                                    <select
                                        value={selectedForm}
                                        onChange={(e) => {
                                            setSelectedForm(e.target.value as ClientFormTemplate['id']);
                                            setReceiptAmount('');
                                        }}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-sm"
                                    >
                                        {enabledTemplates.map(template => (
                                            <option key={template.id} value={template.id}>{template.name}</option>
                                        ))}
                                    </select>
                                    <input
                                        type="email"
                                        value={clientEmail}
                                        onChange={(e) => setClientEmail(e.target.value)}
                                        placeholder="Client's email..."
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-sm"
                                        disabled={isSending}
                                    />
                                    {selectedForm === 'invoice_receipt' && (
                                        <input
                                            type="number"
                                            value={receiptAmount}
                                            onChange={(e) => setReceiptAmount(e.target.value)}
                                            placeholder="Amount Paid ($)"
                                            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-sm"
                                            disabled={isSending}
                                        />
                                    )}
                                    <button
                                        onClick={handleSendForm}
                                        disabled={isSending || !clientEmail.trim()}
                                        className="w-full py-2 px-4 bg-blue-600 text-white font-semibold rounded-md text-sm hover:bg-blue-700 disabled:bg-blue-400"
                                    >
                                        {isSending ? 'Sending...' : 'Send Form'}
                                    </button>
                                    {formStatus.message && (
                                        <p className={`text-xs mt-2 text-center ${formStatus.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                                            {formStatus.message}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="text-xs text-gray-400 italic">No client forms are enabled. A supervisor can enable them in the Supervisor Panel.</p>
                            )
                        )}
                    </div>
                )}

                {/* User Session & Logout Footer */}
                <div className="p-3 border-t border-gray-700 bg-gray-900/60">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-extrabold flex items-center justify-center text-xs flex-shrink-0 shadow-sm border border-indigo-400">
                                {currentUser?.name?.charAt(0) || 'A'}
                            </div>
                            {isExpanded && (
                                <div className="truncate">
                                    <p className="text-xs font-bold text-white truncate leading-tight">{currentUser?.name}</p>
                                    <p className="text-[10px] text-indigo-300 font-mono truncate">ID: {currentUser?.empId}</p>
                                </div>
                            )}
                        </div>
                        {onLogout && (
                            <button
                                type="button"
                                onClick={onLogout}
                                className="p-2 bg-rose-600/90 hover:bg-rose-600 text-white rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold flex-shrink-0 shadow-md active:scale-95"
                                title="Log Out of System (Auto Log Off after 15m inactivity)"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l3 3m0 0-3 3m3-3H2.25" />
                                </svg>
                                {isExpanded && <span>Log Out</span>}
                            </button>
                        )}
                    </div>
                    {isExpanded && (
                        <div className="flex items-center justify-between text-[9px] text-gray-400 mt-2 pt-1.5 border-t border-gray-800 font-mono">
                            <span className="flex items-center gap-1 text-emerald-400 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Active
                            </span>
                            <span className="text-amber-400 font-bold" title="Auto log off occurs after 15 minutes without activity">⏱️ Auto-Off: 15m idle</span>
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
};
export default MainSidebar;

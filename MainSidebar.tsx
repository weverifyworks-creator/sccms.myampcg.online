import React, { useState } from 'react';
import { LinkCard, User, Notification, Invoice } from '../types';
import * as emailService from '../services/emailService';
import { generateInvoicePdfAsBase64 } from '../services/pdfService';

interface MainSidebarProps {
  cards: LinkCard[];
  activeView: string;
  onNavSelect: (view: string) => void;
  currentUser: User;
  intakeFormEndpoint: string;
  advanceDirectiveFormEndpoint: string;
  policyAgreementFormEndpoint: string;
  emailServiceEndpoint: string;
  addNotification: (notification: Omit<Notification, 'read' | 'timestamp'>) => void;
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
    addNotification
}) => {
    const [isExpanded, setIsExpanded] = useState(true);

    const [selectedForm, setSelectedForm] = useState('intake');
    const [clientEmail, setClientEmail] = useState('');
    const [isSending, setIsSending] = useState(false);

    const handleSendForm = async () => {
        if (!clientEmail.trim()) {
            addNotification({ id: `form-send-err-${Date.now()}`, text: `Please enter a client email address.`, type: 'warning' });
            return;
        }
        setIsSending(true);

        let subject = '';
        let body = '';
        let htmlBodyContent = '';
        let formName = '';
        let attachment: { filename: string; content: string; mimeType: string; } | undefined = undefined;

        if (selectedForm === 'intake') {
            const formUrl = intakeFormEndpoint;
            formName = 'Client Intake Form';
            subject = `Invitation to Complete our ${formName}`;
            body = `Dear ${clientEmail},\n\nPlease complete our ${formName} at your earliest convenience by clicking the link below:\n\n${formUrl}\n\nWe look forward to hearing from you.\n\nBest regards,\n${currentUser.name}\nAMPCG LLP`;
            htmlBodyContent = `<p>Dear ${clientEmail},</p><p>Please complete our ${formName} at your earliest convenience by clicking the link below:</p><p><a href="${formUrl}">${formUrl}</a></p><p>Best regards,</p>`;
        } else if (selectedForm === 'directive') {
            formName = 'Advance Health Care Directive';
            subject = `Invitation to Complete our Advance Health Care Directive`;
            body = `Dear ${clientEmail},

This email is an invitation to complete your Advance Health Care Directive.
Our secure online wizard makes the process simple and straightforward.

To get started, please visit the link below:
https://directive.myadvancedirective.life

If you would like to learn more about Advance Directives before you begin, please visit our informational website:
https://www.myadvancedirective.life

We appreciate you taking this important step. If you have any questions, please don't hesitate to contact us.

Sincerely,
${currentUser.name} (ID: ${currentUser.empId})
AMPCG Client Support
clientsupport@myadvancedirective.life`;
            
            htmlBodyContent = `<p>Dear ${clientEmail},</p>
<p>This email is an invitation to complete your Advance Health Care Directive.<br>Our secure online wizard makes the process simple and straightforward.</p>
<p><strong>To get started, please click the link below:</strong><br>
<a href="https://directive.myadvancedirective.life">https://directive.myadvancedirective.life</a></p>
<p>If you would like to learn more about Advance Directives before you begin, please visit our informational website:<br>
<a href="https://www.myadvancedirective.life">https://www.myadvancedirective.life</a></p>
<p>We appreciate you taking this important step. If you have any questions, please don't hesitate to contact us.</p>
<p>Sincerely,</p>`;
        } else if (selectedForm === 'policy') {
            const formUrl = `${policyAgreementFormEndpoint}?email=${encodeURIComponent(clientEmail)}`;
            formName = 'Policy Agreement Form';
            subject = `Action Required: Please Review and Sign Our Policy Agreement`;
            body = `Dear ${clientEmail},\n\nPlease review and sign our policy agreement at your earliest convenience by visiting the link below:\n\n${formUrl}\n\nYour agreement is important for our records. If you have any questions, please contact us.\n\nBest regards,\n${currentUser.name}\nAMPCG LLP`;
            htmlBodyContent = `<p>Dear ${clientEmail},</p><p>Please review and sign our policy agreement at your earliest convenience by visiting the link below:</p><p><a href="${formUrl}">${formUrl}</a></p><p>Your agreement is important for our records. If you have any questions, please contact us.</p><p>Best regards,</p>`;
        } else if (selectedForm === 'notarization') {
            formName = 'Remote Online Notarization';
            const proofUrl = 'https://proof.ampcgllp.online';
            const notaryInfoUrl = 'https://www.AMPNotaryNow.website';
            subject = `Invitation: Remote Online Notarization with AMPCG & Proof®`;
            body = `Dear ${clientEmail},\n\nThis is an invitation to begin your Remote Online Notarization (RON) session for your documents with AMPCG.\n\nWe use Proof® for secure and legally compliant online notarizations.\n\nTo get started, please visit the link below:\n${proofUrl}\n\nFor more information about our notary services, you can visit:\n${notaryInfoUrl}\n\nIf you have any questions, please feel free to contact us.\n\nSincerely,\n${currentUser.name} (ID: ${currentUser.empId})\nAMPCG Client Support\nclientsupport@myadvancedirective.life`;
            htmlBodyContent = `<p>Dear ${clientEmail},</p>
<p>This is an invitation to begin your Remote Online Notarization (RON) session for your documents with AMPCG.</p>
<p>We use Proof® for secure and legally compliant online notarizations.</p>
<p><strong>To get started, please click the link below:</strong><br>
<a href="${proofUrl}">${proofUrl}</a></p>
<p>For more information about our notary services, you can visit:<br>
<a href="${notaryInfoUrl}">${notaryInfoUrl}</a></p>
<p>If you have any questions, please don't hesitate to contact us.</p>
<p>Sincerely,</p>`;
        } else if (selectedForm === 'notarization_invoice') {
            formName = 'Remote Notarization w/ Invoice';
            const proofUrl = 'https://proof.ampcgllp.online';
            const notaryInfoUrl = 'https://www.AMPNotaryNow.website';
            const paymentUrl = 'https://payment.ampcgllp.com';
            subject = `Action Required: Invoice & Remote Notarization with AMPCG & Proof®`;
            body = `Dear ${clientEmail},\n\nThis email contains your invoice for Remote Online Notarization (RON) services and the invitation to begin your session.\n\nInvoice Amount: $35.00\nTo submit payment, please visit our secure portal: ${paymentUrl}\n\nOnce payment is complete, you can begin your notarization session using Proof®.\nTo get started, please visit the link below:\n${proofUrl}\n\nFor more information about our notary services, you can visit:\n${notaryInfoUrl}\n\nIf you have any questions, please feel free to contact us.\n\nSincerely,\n${currentUser.name} (ID: ${currentUser.empId})\nAMPCG Client Support\nclientsupport@myadvancedirective.life`;
            htmlBodyContent = `<p>Dear ${clientEmail},</p>
<p>This email contains your invoice for Remote Online Notarization (RON) services and the invitation to begin your session.</p>
<p><strong>Invoice Amount: $35.00</strong><br>To submit payment, please visit our secure portal: <a href="${paymentUrl}">${paymentUrl}</a></p>
<p>Once payment is complete, you can begin your notarization session using Proof®.</p>
<p><strong>To get started, please click the link below:</strong><br><a href="${proofUrl}">${proofUrl}</a></p>
<p>For more information about our notary services, you can visit:<br><a href="${notaryInfoUrl}">${notaryInfoUrl}</a></p>
<p>If you have any questions, please don't hesitate to contact us.</p>
<p>Sincerely,</p>`;

            try {
                const invoiceSubtotal = 35.00;
                const invoiceTax = 0;
                const invoiceTotal = invoiceSubtotal + invoiceTax;
                const tempInvoice: Invoice = {
                    // FIX: The `id` property of an Invoice must be a string. Changed `Date.now()` to a string template literal to fix the type error.
                    id: `inv-ron-${Date.now()}`,
                    client: clientEmail,
                    email: clientEmail,
                    subtotal: invoiceSubtotal,
                    tax: invoiceTax,
                    total: invoiceTotal,
                    status: 'Pending',
                    date: new Date().toISOString().split('T')[0],
                    description: 'Remote Online Notarization Service',
                    stamps: [],
                };
                const pdfBase64 = await generateInvoicePdfAsBase64(tempInvoice);
                attachment = {
                    filename: `Invoice-RON-${tempInvoice.id}.pdf`,
                    content: pdfBase64,
                    mimeType: 'application/pdf',
                };
            } catch (error) {
                addNotification({ id: `invoice-gen-fail-${Date.now()}`, text: `Failed to generate invoice PDF: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'warning' });
                setIsSending(false);
                return;
            }
        }
        
        const fullHtmlBody = `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #333;">${htmlBodyContent}${emailService.generateSignature(currentUser)}</div>`;
        const result = await emailService.sendEmail(emailServiceEndpoint, { to: clientEmail, replyTo: currentUser.email, subject, body, htmlBody: fullHtmlBody, attachment });

        setIsSending(false);
        if (result.success) {
            addNotification({ id: `form-send-succ-${Date.now()}`, text: `${formName} invitation successfully sent to ${clientEmail}.`, type: 'success' });
            setClientEmail('');
        } else {
            addNotification({ id: `form-send-fail-${Date.now()}`, text: `Failed to send ${formName} invitation: ${result.message}`, type: 'warning' });
        }
    };


    return (
        <aside className={`bg-gray-800 text-white flex flex-col transition-all duration-300 ease-in-out sticky top-0 h-screen ${isExpanded ? 'w-72' : 'w-20'}`}>
            <div className={`flex items-center p-4 border-b border-gray-700 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                {isExpanded && <h2 className="text-xl font-bold">Navigation</h2>}
                <button onClick={() => setIsExpanded(!isExpanded)} title={isExpanded ? 'Collapse' : 'Expand'} className="p-2 rounded-md hover:bg-gray-700">
                    {isExpanded ? '‹' : '›'}
                </button>
            </div>
            
            <nav className="flex-1 overflow-y-auto p-2 space-y-1">
                <button
                    onClick={() => onNavSelect('Dashboard')}
                    title="Dashboard"
                    className={`w-full flex items-center gap-4 p-3 rounded-md text-left transition-colors ${activeView === 'Dashboard' ? 'bg-blue-600' : 'hover:bg-gray-700'} ${!isExpanded ? 'justify-center' : ''}`}
                >
                    <span className="text-xl">🏠</span>
                    {isExpanded && <span className="font-semibold">Dashboard</span>}
                </button>
                {cards.map(card => (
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
                    <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Client Forms</h3>
                    <div className="space-y-3">
                        <select
                            value={selectedForm}
                            onChange={(e) => setSelectedForm(e.target.value)}
                            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-sm"
                        >
                            <option value="intake">Client Intake Form</option>
                            <option value="directive">Advance Directive</option>
                            <option value="policy">Policy Agreement</option>
                            <option value="notarization">Remote Online Notarization</option>
                            <option value="notarization_invoice">Remote Notarization w/ Invoice</option>
                        </select>
                        <input
                            type="email"
                            value={clientEmail}
                            onChange={(e) => setClientEmail(e.target.value)}
                            placeholder="Client's email..."
                            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md text-sm"
                            disabled={isSending}
                        />
                        <button
                            onClick={handleSendForm}
                            disabled={isSending || !clientEmail.trim()}
                            className="w-full py-2 px-4 bg-blue-600 text-white font-semibold rounded-md text-sm hover:bg-blue-700 disabled:bg-blue-400"
                        >
                            {isSending ? 'Sending...' : 'Send Form'}
                        </button>
                    </div>
                </div>
            )}
        </aside>
    );
};
export default MainSidebar;
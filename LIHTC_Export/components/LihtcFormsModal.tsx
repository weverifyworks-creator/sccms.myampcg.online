import React, { useState } from 'react';
import { User, ClientFormTemplate } from '../types';
import * as emailService from '../services/emailService';
import { useData } from '../context/DataContext';

interface LihtcFormsModalProps {
  onClose: () => void;
  currentUser: User;
  lihtcTemplates: ClientFormTemplate[];
}

const LihtcFormsModal: React.FC<LihtcFormsModalProps> = ({ onClose, currentUser, lihtcTemplates }) => {
  // FIX: Destructure addNoteToClientProfile from useData hook.
  const { state, addNotification, addNoteToClientProfile } = useData();
  const [selectedTemplateId, setSelectedTemplateId] = useState<ClientFormTemplate['id']>(lihtcTemplates[0]?.id || 'lihtc_initial');
  const [clientEmail, setClientEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleSend = async () => {
    if (!clientEmail.trim()) {
      setStatusMessage('Please enter a client email address.');
      return;
    }
    setIsSending(true);
    setStatusMessage('Sending email...');

    const template = lihtcTemplates.find(t => t.id === selectedTemplateId);
    if (!template || !state?.emailServiceEndpoint || !state.emailBccAddress) {
      setStatusMessage('Error: Email configuration is missing.');
      setIsSending(false);
      return;
    }
    
    const replacements: { [key: string]: string } = {
        'CLIENT_EMAIL': clientEmail,
        'AGENT_NAME': currentUser.name,
        'AGENT_EMP_ID': currentUser.empId,
    };
    let subject = template.subject.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);
    let body = template.body.replace(/\{\{([^}]+)\}\}/g, (match, key) => replacements[key.trim()] || match);

    const htmlBodyContent = body.replace(/\n/g, '<br>');
    const fullHtmlBody = `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #333;">${htmlBodyContent}${emailService.generateSignature(currentUser)}</div>`;
    
    const result = await emailService.sendEmail(state.emailServiceEndpoint, { 
      to: clientEmail, 
      replyTo: currentUser.email, 
      bcc: state.emailBccAddress, 
      subject, 
      body, 
      htmlBody: fullHtmlBody 
    });

    setIsSending(false);
    if (result.success) {
      addNotification({ id: `lihtc-form-sent-${Date.now()}`, text: `${template.name} sent to ${clientEmail}.`, type: 'success' });
      addNoteToClientProfile({ email: clientEmail }, `Sent LIHTC form: '${template.name}'.`);
      setStatusMessage('Email sent successfully!');
      setTimeout(() => {
        onClose();
      }, 2000);
    } else {
      addNotification({ id: `lihtc-form-fail-${Date.now()}`, text: `Failed to send form: ${result.message}`, type: 'warning' });
      setStatusMessage(`Failed to send: ${result.message}`);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-lg border-t-8 border-blue-600 relative">
      <button onClick={onClose} disabled={isSending} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold disabled:opacity-50">&times;</button>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Send LIHTC Form</h2>
      
      <div className="space-y-4">
        <div>
          <label htmlFor="lihtcFormType" className="block text-sm font-medium text-gray-700">Form Type</label>
          <select
            id="lihtcFormType"
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value as ClientFormTemplate['id'])}
            className="mt-1 w-full p-2 border border-gray-300 rounded-md bg-white"
            disabled={isSending}
          >
            {lihtcTemplates.map(template => (
              <option key={template.id} value={template.id}>{template.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="lihtcClientEmail" className="block text-sm font-medium text-gray-700">Client Email Address</label>
          <input
            id="lihtcClientEmail"
            type="email"
            value={clientEmail}
            onChange={(e) => setClientEmail(e.target.value)}
            placeholder="property.manager@example.com"
            className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            required
            disabled={isSending}
          />
        </div>
        {statusMessage && <p className={`text-sm text-center font-semibold ${statusMessage.includes('Failed') ? 'text-red-600' : 'text-green-600'}`}>{statusMessage}</p>}
        <button
          onClick={handleSend}
          disabled={isSending || !clientEmail.trim()}
          className="w-full py-3 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-400"
        >
          {isSending ? 'Sending...' : 'Send Form Email'}
        </button>
      </div>
    </div>
  );
};

export default LihtcFormsModal;

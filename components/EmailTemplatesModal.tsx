import React from 'react';
import { EMAIL_TEMPLATES } from '../constants';

interface EmailTemplatesModalProps {
  onClose: () => void;
  onSelect: (template: { subject: string, body: string }) => void;
}

const EmailTemplatesModal: React.FC<EmailTemplatesModalProps> = ({ onClose, onSelect }) => {
  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-blue-600 max-h-[70vh] flex flex-col p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Select a Template</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </div>
      <div className="flex-1 overflow-y-auto space-y-2 pr-2">
        {EMAIL_TEMPLATES.map(template => (
          <button
            key={template.name}
            onClick={() => { onSelect({ subject: template.subject, body: template.body }); onClose(); }}
            className="w-full text-left p-3 bg-gray-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <p className="font-semibold text-gray-800">{template.name}</p>
            <p className="text-sm text-gray-600 truncate italic">"{template.subject}"</p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default EmailTemplatesModal;


import React, { useState } from 'react';
import { User, DirectiveClientInfo } from '../types';
import { useData } from '../context/DataContext';

type InitiationMethod = 'email' | 'live' | 'ai';

interface DirectiveWizardModalProps {
  onClose: () => void;
  currentUser: User;
  onInitiate: (clientInfo: DirectiveClientInfo, method: InitiationMethod) => void;
}

const DirectiveWizardModal: React.FC<DirectiveWizardModalProps> = ({ onClose, currentUser, onInitiate }) => {
  const [formData, setFormData] = useState<DirectiveClientInfo>({ name: '', email: '', phone: '' });
  
  const handleInitiate = (method: InitiationMethod) => {
    if (!formData.email || !formData.name) {
      alert('Please enter the client\'s name and email address.');
      return;
    }
    onInitiate(formData, method);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div style={{ width: '600px', height: 'auto' }} className="bg-white rounded-xl shadow-2xl p-8 border-t-8 border-indigo-600 relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <div className="mb-6 flex justify-center">
        <img src="/amp_compliance_cms_logo.png" alt="AMPCG Official Logo" className="w-40 h-auto" />
      </div>
      <h1 className="text-3xl font-bold text-center mb-2 text-black">Adv. Directive Wizard</h1>
      <p className="text-black text-center mb-6">
        Enter the client's details and choose how they will complete their advance directive.
      </p>

      <div className="space-y-6">
        <div>
          <label htmlFor="name" className="block text-black font-medium mb-2">Client Full Name</label>
          <input type="text" name="name" id="name" className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="John Doe" value={formData.name} onChange={handleChange} required />
        </div>
        <div>
          <label htmlFor="email" className="block text-black font-medium mb-2">Client Email Address</label>
          <input type="email" name="email" id="email" className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="client.email@example.com" value={formData.email} onChange={handleChange} required />
        </div>
        <div>
          <label htmlFor="phone" className="block text-black font-medium mb-2">Client Phone Number (Optional)</label>
          <input type="tel" name="phone" id="phone" className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="(555) 123-4567" value={formData.phone} onChange={handleChange} />
        </div>
        
        <div className="pt-6 border-t">
          <h2 className="text-xl font-semibold text-center text-black mb-4">Choose Completion Method</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button onClick={() => handleInitiate('email')} className="flex flex-col items-center p-4 border rounded-lg hover:bg-indigo-50 hover:border-indigo-400 transition-colors h-full">
              <span className="text-3xl">📧</span>
              <span className="font-bold mt-2 text-center">Send Online Wizard Invite</span>
              <span className="text-xs text-gray-500 mt-1 text-center">Client completes the form on their own time.</span>
            </button>
            <button onClick={() => handleInitiate('live')} className="flex flex-col items-center p-4 border rounded-lg hover:bg-indigo-50 hover:border-indigo-400 transition-colors h-full">
              <span className="text-3xl">👥</span>
              <span className="font-bold mt-2 text-center">Initiate Live Agent Session</span>
              <span className="text-xs text-gray-500 mt-1 text-center">Creates a task for you to guide the client.</span>
            </button>
            <button onClick={() => handleInitiate('ai')} className="flex flex-col items-center p-4 border rounded-lg hover:bg-indigo-50 hover:border-indigo-400 transition-colors h-full">
               <span className="text-3xl">🤖</span>
              <span className="font-bold mt-2 text-center">Start AI-Powered Session</span>
              <span className="text-xs text-gray-500 mt-1 text-center">An AI assistant guides the client verbally.</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DirectiveWizardModal;
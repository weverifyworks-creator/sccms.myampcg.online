import React, { useState } from 'react';

interface InviteAgentModalProps {
  onClose: () => void;
  // FIX: Updated prop type to expect a required message.
  onInvite: (details: { name: string; email: string }) => Promise<{ success: boolean; message: string }>;
}

const InviteAgentModal: React.FC<InviteAgentModalProps> = ({ onClose, onInvite }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | ''; message: string }>({ type: '', message: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    setIsSending(true);
    setStatus({ type: '', message: 'Sending invitation...' });

    const result = await onInvite({ name, email });
    
    setIsSending(false);
    // FIX: Removed fallback for message as it is now required by the onInvite prop type.
    setStatus({ type: result.success ? 'success' : 'error', message: result.message });

    if (result.success) {
      setTimeout(() => {
        onClose();
      }, 3000);
    }
  };

  const statusColor = status.type === 'success' ? 'text-green-600' : status.type === 'error' ? 'text-red-600' : 'text-gray-600';

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-lg border-t-8 border-blue-600 relative">
      <button onClick={onClose} disabled={isSending} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold disabled:opacity-50">&times;</button>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Invite New Agent</h2>
      
      {status.message && status.type !== '' ? (
        <div className="text-center py-8">
            <p className={`text-lg font-semibold ${statusColor}`}>{status.message}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div>
                <label htmlFor="agentName" className="block text-gray-700 font-medium mb-2">New Agent's Full Name</label>
                <input 
                    id="agentName" 
                    type="text" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    required 
                    placeholder="e.g., Jane Doe"
                    disabled={isSending}
                />
            </div>
            <div>
                <label htmlFor="agentEmail" className="block text-gray-700 font-medium mb-2">New Agent's Email Address</label>
                <input 
                    id="agentEmail" 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    required 
                    placeholder="e.g., jane.doe@example.com"
                    disabled={isSending}
                />
            </div>
            <p className="text-sm text-gray-500">
                This will create a new agent account and send an email with login credentials and a welcome message.
            </p>
            <button 
                type="submit" 
                disabled={isSending}
                className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl shadow-lg hover:bg-blue-700 transition-colors duration-300 disabled:bg-blue-400"
            >
                {isSending ? 'Processing...' : 'Send Invitation'}
            </button>
            {isSending && <p className="text-sm text-center text-gray-600">{status.message}</p>}
        </form>
      )}
    </div>
  );
};

export default InviteAgentModal;

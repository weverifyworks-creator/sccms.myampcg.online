import React, { useState } from 'react';
import { User, Lead } from '../types';

interface ContactListModalProps {
  onClose: () => void;
  onSelect: (email: string) => void;
  users: User[];
  leads: Lead[];
}

const ContactListModal: React.FC<ContactListModalProps> = ({ onClose, onSelect, users, leads }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const contacts = [
    ...users.filter(u => u.email).map(u => ({ name: `${u.name} (Agent)`, email: u.email! })),
    ...leads.map(l => ({ name: l.fullName, email: l.email })),
  ].filter((value, index, self) =>
    index === self.findIndex((t) => (t.email === value.email))
  );

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-blue-600 max-h-[70vh] flex flex-col p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Select a Contact</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </div>
      <input
        type="text"
        placeholder="Search contacts..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full p-2 border border-gray-300 rounded-lg mb-4"
      />
      <div className="flex-1 overflow-y-auto space-y-2 pr-2">
        {filteredContacts.map(contact => (
          <button
            key={contact.email}
            onClick={() => { onSelect(contact.email); onClose(); }}
            className="w-full text-left p-3 bg-gray-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <p className="font-semibold text-gray-800">{contact.name}</p>
            <p className="text-sm text-gray-600">{contact.email}</p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default ContactListModal;

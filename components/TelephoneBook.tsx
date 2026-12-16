
import React, { useState, useMemo } from 'react';
import { User, Contact } from '../types';

interface TelephoneBookProps {
  currentUser: User;
  contacts: Contact[];
  onUpdateContacts: (contacts: Contact[]) => void;
  onClose: () => void;
  onAction: (action: string, param?: any) => void;
}

const TelephoneBook: React.FC<TelephoneBookProps> = ({ currentUser, contacts, onUpdateContacts, onClose, onAction }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<Contact['category'] | 'All'>('All');
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<Omit<Contact, 'id' | 'timestamp'>>({
    name: '',
    phone: '',
    email: '',
    organization: '',
    category: 'Client',
    notes: ''
  });

  const filteredContacts = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return contacts.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(term) || 
                          c.phone.includes(term) || 
                          (c.organization && c.organization.toLowerCase().includes(term));
      const matchesTab = activeTab === 'All' || c.category === activeTab;
      return matchesSearch && matchesTab;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, searchTerm, activeTab]);

  // FIX: Moved selectedItemId declaration before its usage in the selectedContact useMemo below
  const selectedItemId = selectedContactId;
  const selectedContact = useMemo(() => contacts.find(c => c.id === selectedItemId), [contacts, selectedItemId]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      onUpdateContacts(contacts.map(c => c.id === editingId ? { ...formData, id: editingId, timestamp: new Date().toISOString() } : c));
    } else {
      onUpdateContacts([{ ...formData, id: `con-${Date.now()}`, timestamp: new Date().toISOString() }, ...contacts]);
    }
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Confirm deletion of this contact entry?")) {
      onUpdateContacts(contacts.filter(c => c.id !== id));
      if (selectedContactId === id) setSelectedContactId(null);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', phone: '', email: '', organization: '', category: 'Client', notes: '' });
    setEditingId(null);
    setShowAddForm(false);
  };

  const categoryStyles = {
    Client: 'bg-blue-100 text-blue-700',
    Vendor: 'bg-emerald-100 text-emerald-700',
    Partner: 'bg-purple-100 text-purple-700',
    Personal: 'bg-amber-100 text-amber-700',
    Other: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="bg-slate-50 rounded-[3rem] shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden border-t-[12px] border-indigo-600 animate-fade-in-fast">
      <header className="p-8 border-b flex justify-between items-center bg-white flex-shrink-0">
        <div className="flex items-center gap-5">
            <div className="bg-indigo-600 text-white p-3 rounded-2xl font-black text-lg shadow-lg">📒</div>
            <div>
                <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Organizational Directory</h1>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">Institutional Contact Ledger & Notes</p>
            </div>
        </div>
        <div className="flex gap-4">
            <button onClick={() => setShowAddForm(true)} className="py-2.5 px-6 bg-indigo-600 text-white font-black rounded-xl text-[10px] uppercase tracking-widest shadow-md hover:bg-indigo-700 transition-all">+ Add Entry</button>
            <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-4xl font-light leading-none transition-colors">&times;</button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
          <aside className="w-80 border-r p-6 bg-white flex flex-col gap-6 flex-shrink-0 overflow-y-auto custom-scrollbar">
              <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Search Rolodex..." 
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full p-3 pl-10 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all" 
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30">🔍</span>
              </div>

              <div className="space-y-1">
                  <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2 mb-2">Category Filter</h4>
                  {(['All', 'Client', 'Vendor', 'Partner', 'Personal', 'Other'] as const).map(cat => (
                      <button 
                        key={cat} 
                        onClick={() => setActiveTab(cat)}
                        className={`w-full text-left px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === cat ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
                      >
                          {cat}
                      </button>
                  ))}
              </div>

              <div className="mt-auto space-y-2">
                  <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2">Directory Health</h4>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-500">Global Records</span>
                      <span className="font-black text-slate-800">{contacts.length}</span>
                  </div>
              </div>
          </aside>

          <main className="flex-1 overflow-hidden flex bg-slate-100/50">
              <div className="w-1/2 border-r overflow-y-auto custom-scrollbar p-6 space-y-3">
                  {filteredContacts.map(contact => (
                      <button 
                        key={contact.id} 
                        onClick={() => { setSelectedContactId(contact.id); setShowAddForm(false); }}
                        className={`w-full p-5 rounded-[2rem] border-2 transition-all text-left group relative ${selectedContactId === contact.id ? 'bg-white border-indigo-400 shadow-xl ring-4 ring-indigo-500/5' : 'bg-white/60 border-transparent hover:border-slate-200'}`}
                      >
                          <div className="flex justify-between items-start mb-2">
                              <h4 className="font-black text-slate-800 uppercase text-xs tracking-tight truncate leading-none">{contact.name}</h4>
                              <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${categoryStyles[contact.category]}`}>
                                  {contact.category}
                              </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-bold truncate">{contact.organization || 'No Organization'}</p>
                          <p className="text-[10px] text-slate-500 font-mono mt-1">{contact.phone}</p>
                      </button>
                  ))}
                  {filteredContacts.length === 0 && (
                      <div className="h-full flex flex-col items-center justify-center opacity-20 grayscale py-32">
                          <span className="text-8xl mb-6">📂</span>
                          <p className="font-black uppercase tracking-[0.3em] text-[10px]">No matches found</p>
                      </div>
                  )}
              </div>

              <div className="w-1/2 flex flex-col overflow-hidden bg-white">
                  {showAddForm ? (
                      <div className="p-8 h-full flex flex-col overflow-y-auto animate-fade-in-fast custom-scrollbar">
                           <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-8 border-b pb-4">
                                {editingId ? 'Modify Entry' : 'New Directory Entry'}
                           </h3>
                           <form onSubmit={handleSave} className="space-y-6">
                               <div className="grid grid-cols-1 gap-4">
                                   <div>
                                       <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 px-1">Full Legal Name*</label>
                                       <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none" required />
                                   </div>
                                   <div className="grid grid-cols-2 gap-4">
                                       <div>
                                           <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 px-1">Telephone*</label>
                                           <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none" required />
                                       </div>
                                       <div>
                                           <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 px-1">Email Address</label>
                                           <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none" />
                                       </div>
                                   </div>
                                   <div>
                                       <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 px-1">Organization / Entity</label>
                                       <input value={formData.organization} onChange={e => setFormData({...formData, organization: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none" />
                                   </div>
                                   <div>
                                       <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 px-1">Directory Category</label>
                                       <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as any})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none">
                                            <option>Client</option>
                                            <option>Vendor</option>
                                            <option>Partner</option>
                                            <option>Personal</option>
                                            <option>Other</option>
                                       </select>
                                   </div>
                                   <div>
                                       <label className="block text-[9px] font-black text-indigo-600 uppercase tracking-widest mb-1 px-1">Interaction Notes & Context</label>
                                       <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full h-40 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none resize-none" />
                                   </div>
                               </div>
                               <div className="flex gap-4 pt-4">
                                   <button type="button" onClick={resetForm} className="flex-1 py-4 bg-slate-100 text-slate-600 font-black rounded-xl uppercase text-[10px]">Cancel</button>
                                   <button type="submit" className="flex-[2] py-4 bg-indigo-600 text-white font-black rounded-xl uppercase text-[10px] shadow-lg">Commit to Directory</button>
                               </div>
                           </form>
                      </div>
                  ) : selectedContact ? (
                      <div className="h-full flex flex-col animate-fade-in-fast">
                          <div className="p-8 border-b space-y-4">
                              <div className="flex justify-between items-start">
                                  <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center font-black text-2xl shadow-xl ${categoryStyles[selectedContact.category]}`}>
                                      {selectedContact.name.charAt(0)}
                                  </div>
                                  <div className="flex gap-2">
                                      <button onClick={() => { setEditingId(selectedContact.id); setFormData(selectedContact); setShowAddForm(true); }} className="p-3 bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-xl transition-all">✏️</button>
                                      <button onClick={() => handleDelete(selectedContact.id)} className="p-3 bg-slate-50 text-slate-400 hover:text-red-600 rounded-xl transition-all">🗑️</button>
                                  </div>
                              </div>
                              <div>
                                  <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">{selectedContact.name}</h2>
                                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{selectedContact.organization || 'Independent Operator'}</p>
                              </div>
                              <div className="flex gap-3">
                                   <button onClick={() => onAction('toggleDialer', { number: selectedContact.phone })} className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-black uppercase text-[9px] tracking-widest shadow-lg hover:bg-indigo-700 active:scale-95 transition-all">📞 Call</button>
                                   <button onClick={() => onAction('toggleComposeEmail', { to: selectedContact.email })} className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-black uppercase text-[9px] tracking-widest shadow-lg hover:bg-black active:scale-95 transition-all">📧 Email</button>
                              </div>
                          </div>

                          <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                              <div className="grid grid-cols-1 gap-6">
                                  <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Electronic Contact</p>
                                      <p className="text-xs font-bold text-indigo-600 select-all">{selectedContact.email || 'N/A'}</p>
                                  </div>
                                  <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Telephone Record</p>
                                      <p className="text-xs font-bold text-slate-800 select-all">{selectedContact.phone || 'N/A'}</p>
                                  </div>
                              </div>

                              <div>
                                  <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] mb-4 border-b pb-2">Interaction Notes</h4>
                                  <div className="bg-indigo-50/30 p-6 rounded-3xl border border-indigo-100 min-h-[150px]">
                                      {selectedContact.notes ? (
                                          <p className="text-sm text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">{selectedContact.notes}</p>
                                      ) : (
                                          <p className="text-xs text-slate-400 italic">No historical notes recorded for this contact.</p>
                                      )}
                                  </div>
                              </div>
                          </div>

                          <footer className="p-4 bg-slate-50 border-t flex justify-between items-center px-8">
                              <p className="text-[8px] font-black text-slate-400 uppercase">Created: {new Date(selectedContact.timestamp).toLocaleDateString()}</p>
                              <p className="text-[8px] font-black text-slate-400 uppercase">UID: {selectedContact.id}</p>
                          </footer>
                      </div>
                  ) : (
                      <div className="h-full flex flex-col items-center justify-center text-slate-200 opacity-30 select-none p-12 text-center">
                          <span className="text-[120px] mb-4">👤</span>
                          <h3 className="text-2xl font-black uppercase tracking-tighter">Directory Inactive</h3>
                          <p className="font-bold uppercase tracking-widest text-[10px] mt-2">Select an entry from the ledger to view full profile details and history.</p>
                      </div>
                  )}
              </div>
          </main>
      </div>
    </div>
  );
};

export default TelephoneBook;

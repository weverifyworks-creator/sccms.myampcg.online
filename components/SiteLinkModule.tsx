import React, { useState, useMemo } from 'react';
import { SiteLink } from '../types';

interface SiteLinkModuleProps {
  onClose: () => void;
  links: SiteLink[];
  onUpdateLinks: (links: SiteLink[]) => void;
  isSupervisor: boolean;
}

const categoryIcons = {
    Regulatory: '🏛️',
    Banking: '🏦',
    Tools: '🛠️',
    Partners: '🤝',
    Other: '🌐'
};

const SiteLinkModule: React.FC<SiteLinkModuleProps> = ({ onClose, links, onUpdateLinks, isSupervisor }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState<SiteLink['category'] | 'All'>('All');
    const [showAddForm, setShowAddForm] = useState(false);
    
    // Form State
    const [name, setName] = useState('');
    const [url, setUrl] = useState('');
    const [category, setCategory] = useState<SiteLink['category']>('Other');
    const [icon, setIcon] = useState('🌐');

    const filteredLinks = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return links.filter(l => {
            const matchesSearch = l.name.toLowerCase().includes(term) || l.url.toLowerCase().includes(term);
            const matchesTab = activeTab === 'All' || l.category === activeTab;
            return matchesSearch && matchesTab;
        });
    }, [links, searchTerm, activeTab]);

    const handleAddLink = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !url.trim()) return;

        const newLink: SiteLink = {
            id: `link-${Date.now()}`,
            name: name.trim(),
            url: url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`,
            category,
            icon
        };

        onUpdateLinks([...links, newLink]);
        resetForm();
    };

    const handleDelete = (id: string) => {
        if (window.confirm("Confirm deletion of this resource link?")) {
            onUpdateLinks(links.filter(l => l.id !== id));
        }
    };

    const resetForm = () => {
        setName(''); setUrl(''); setCategory('Other'); setIcon('🌐');
        setShowAddForm(false);
    };

    return (
        <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border-t-[14px] border-indigo-600 animate-fade-in-fast relative max-h-[90vh] overflow-y-auto">
            <header className="p-8 border-b flex justify-between items-center bg-slate-50 flex-shrink-0 z-10 shadow-sm">
                <div className="flex items-center gap-5">
                    <div className="bg-indigo-600 text-white p-3 rounded-2xl font-black text-xl shadow-lg shadow-indigo-900/20">🔗</div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Site Link Registry</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1.5">Authorized Organizational Resource Library</p>
                    </div>
                </div>
                <div className="flex gap-4">
                    {isSupervisor && (
                        <button 
                            onClick={() => setShowAddForm(!showAddForm)} 
                            className={`py-2.5 px-6 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-md active:scale-95 ${showAddForm ? 'bg-slate-800 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                        >
                            {showAddForm ? 'Cancel' : '+ Register Link'}
                        </button>
                    )}
                    <button onClick={onClose} className="text-slate-300 hover:text-red-500 text-5xl font-thin leading-none transition-colors">&times;</button>
                </div>
            </header>

            <div className="p-6 border-b flex flex-col md:flex-row gap-6 bg-white flex-shrink-0">
                <div className="flex-1 relative">
                    <input 
                        type="text" 
                        placeholder="Search resource registry..." 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full p-4 pl-12 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                    />
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 opacity-30">🔍</span>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-2xl no-scrollbar overflow-x-auto">
                    {(['All', 'Regulatory', 'Banking', 'Tools', 'Partners', 'Other'] as const).map(tab => (
                        <button 
                            key={tab} 
                            onClick={() => setActiveTab(tab)}
                            className={`px-6 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            </div>

            <main className="flex-1 overflow-y-auto p-10 bg-slate-50/50 custom-scrollbar relative">
                {/* WATERMARK */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[15deg] pointer-events-none opacity-[0.03] select-none">
                    <div className="text-[140px] font-black text-black border-[20px] border-black p-24 rounded-full">LINKS</div>
                </div>

                {showAddForm ? (
                    <div className="max-w-xl mx-auto bg-white p-10 rounded-[3rem] shadow-2xl border-2 border-slate-50 animate-fade-in-fast relative z-10 max-h-[90vh] overflow-y-auto">
                        <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-8 border-b pb-4">Provision New Site Link</h3>
                        <form onSubmit={handleAddLink} className="space-y-6">
                            <div>
                                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Resource Name*</label>
                                <input value={name} onChange={e => setName(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500" placeholder="e.g. Secretary of State" required />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Target URL*</label>
                                <input value={url} onChange={e => setUrl(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-xs outline-none focus:ring-2 focus:ring-indigo-500" placeholder="https://..." required />
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Category</label>
                                    <select value={category} onChange={e => setCategory(e.target.value as any)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-xs appearance-none outline-none">
                                        <option>Regulatory</option><option>Banking</option><option>Tools</option><option>Partners</option><option>Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1">Display Icon</label>
                                    <input value={icon} onChange={e => setIcon(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center text-xl outline-none" />
                                </div>
                            </div>
                            <button type="submit" className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl hover:bg-indigo-700 transition-all uppercase tracking-widest text-xs mt-4">Execute Registration</button>
                        </form>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10">
                        {filteredLinks.map(link => (
                            <div key={link.id} className="bg-white p-8 rounded-[3rem] border-2 border-slate-50 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all group flex flex-col items-center text-center max-h-[90vh] overflow-y-auto">
                                <div className="text-5xl mb-6 group-hover:scale-125 transition-transform duration-500 drop-shadow-sm">
                                    {link.icon || categoryIcons[link.category]}
                                </div>
                                <h4 className="text-base font-black text-slate-900 uppercase tracking-tight mb-2 leading-tight">{link.name}</h4>
                                <span className="px-3 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[8px] font-black uppercase tracking-widest mb-6">{link.category}</span>
                                
                                <div className="w-full flex gap-2">
                                    <a 
                                        href={link.url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="flex-1 py-3.5 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-[9px] hover:bg-black transition-all shadow-lg flex items-center justify-center gap-2"
                                    >
                                        <span>🌐</span> Launch Site
                                    </a>
                                    {isSupervisor && (
                                        <button 
                                            onClick={() => handleDelete(link.id)}
                                            className="p-3.5 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-100 transition-all shadow-sm"
                                            title="Remove Link"
                                        >
                                            🗑️
                                        </button>
                                    )}
                                </div>
                                <p className="mt-4 text-[8px] font-bold text-slate-300 truncate w-full uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity">
                                    {link.url}
                                </p>
                            </div>
                        ))}
                        {filteredLinks.length === 0 && (
                             <div className="col-span-full py-40 text-center opacity-10 grayscale select-none">
                                <span className="text-[160px] block mb-10 leading-none">🚫</span>
                                <p className="font-black uppercase tracking-[1em] text-sm">No Matching Resources Found</p>
                            </div>
                        )}
                    </div>
                )}
            </main>

            <footer className="p-6 bg-white border-t flex justify-between items-center text-[9px] font-black text-slate-400 uppercase tracking-widest flex-shrink-0">
                <p>Integrated Resource Management • v11.46 SECURE</p>
                <img src="/ampcgfoundationlogo.png" alt="Seal" className="h-8 grayscale opacity-40" />
            </footer>
        </div>
    );
};

export default SiteLinkModule;
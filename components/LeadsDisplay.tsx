import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Lead, AgentGroup, User } from '../types';

interface LeadsDisplayProps {
  onClose: () => void;
  leads: Lead[];
  onUpdateLeads: (leads: Lead[]) => void;
  agentGroups: AgentGroup[];
  isSupervisor: boolean;
  initialLeadId?: string | null;
  currentUser: User;
  onDeleteLead: (leadId: string) => void;
  onInitiateCall: (number: string, name: string) => void;
}

const statusStyles = {
    'New': 'bg-blue-100 text-blue-800',
    'Contacted': 'bg-green-100 text-green-800',
    'Archived': 'bg-gray-100 text-gray-800',
    'Prospect': 'bg-purple-100 text-purple-800',
};

const DetailSection: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-4">
        <h4 className="text-md font-semibold text-black border-b pb-1 mb-2">{title}</h4>
        <div className="text-black text-sm space-y-1">{children}</div>
    </div>
);

const DetailItem: React.FC<{ label: string, value?: string | string[] }> = ({ label, value }) => {
    if (!value || (Array.isArray(value) && value.length === 0)) return null;
    return (
        <p>
            <span className="font-semibold">{label}:</span>{' '}
            {Array.isArray(value) ? value.join(', ') : value}
        </p>
    );
};

const LeadsDisplay: React.FC<LeadsDisplayProps> = ({ onClose, leads, onUpdateLeads, agentGroups, isSupervisor, initialLeadId, currentUser, onDeleteLead, onInitiateCall }) => {
    const [expandedLeadId, setExpandedLeadId] = useState<string | null>(initialLeadId || null);
    const [groupFilter, setGroupFilter] = useState<string>('all');
    const leadRefs = useRef<Record<string, HTMLDivElement | null>>({});

    useEffect(() => {
        if (initialLeadId) {
            setExpandedLeadId(initialLeadId);
            setTimeout(() => {
                leadRefs.current[initialLeadId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 100);
        }
    }, [initialLeadId]);
    
    const filteredLeads = useMemo(() => {
      if (groupFilter === 'all') return leads;
      if (groupFilter === 'unassigned') return leads.filter(l => !l.groupId);
      return leads.filter(l => l.groupId === groupFilter);
    }, [leads, groupFilter]);

    const handleToggleExpand = (id: string) => {
        setExpandedLeadId(expandedLeadId === id ? null : id);
    };

    const handleUpdateStatus = (id: string, status: Lead['status']) => {
        const updatedLeads = leads.map(lead => lead.id === id ? { ...lead, status } : lead);
        onUpdateLeads(updatedLeads);
    };

    const handleDeleteClick = (leadId: string) => {
        const password = prompt("To confirm deletion, please enter your password:");
        if (password === null) return; // User cancelled

        if (password === currentUser.password) {
            if (window.confirm("Are you absolutely sure you want to permanently delete this lead? This action cannot be undone.")) {
                onDeleteLead(leadId);
            }
        } else {
            alert("Incorrect password. Deletion cancelled.");
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-5xl w-full border-t-8 border-blue-600 overflow-y-auto max-h-[90vh] relative">
            <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            <header className="text-center mb-6">
                <h1 className="text-3xl md:text-4xl font-extrabold text-black">Leads & New Client Projects</h1>
                <p className="text-black mt-2">Submissions from the client intake form.</p>
            </header>
            
            {isSupervisor && (
              <div className="mb-4 flex justify-end">
                <select onChange={(e) => setGroupFilter(e.target.value)} value={groupFilter} className="p-2 border rounded-md bg-white">
                  <option value="all">All Groups</option>
                  <option value="unassigned">Unassigned</option>
                  {agentGroups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
                </select>
              </div>
            )}

            <div className="space-y-4">
                {filteredLeads.length > 0 ? filteredLeads.map(lead => {
                    const groupName = agentGroups.find(g => g.id === lead.groupId)?.name;
                    return (
                        <div key={lead.id} className="border border-gray-200 rounded-lg overflow-hidden" ref={el => { if(el) leadRefs.current[lead.id] = el; }}>
                            <div 
                                className="p-4 flex justify-between items-center cursor-pointer bg-gray-50 hover:bg-gray-100"
                                onClick={() => handleToggleExpand(lead.id)}
                                role="button"
                                aria-expanded={expandedLeadId === lead.id}
                                aria-controls={`lead-details-${lead.id}`}
                            >
                                <div>
                                    <h3 className="font-bold text-lg text-black">{lead.fullName}</h3>
                                    <p className="text-sm text-black">{lead.companyName || 'Individual Inquiry'}</p>
                                    {groupName && <p className="text-xs text-purple-700 font-semibold mt-1">Group: {groupName}</p>}
                                </div>
                                <div className="text-right">
                                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${statusStyles[lead.status]}`}>{lead.status}</span>
                                    <p className="text-xs text-gray-600 mt-1">{new Date(lead.submissionDate).toLocaleString()}</p>
                                </div>
                            </div>
                            {expandedLeadId === lead.id && (
                                 <div id={`lead-details-${lead.id}`} className="p-6 bg-white border-t border-gray-200">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                                        <div>
                                            <DetailSection title="Contact Information">
                                                <DetailItem label="Full Name" value={lead.fullName} />
                                                <DetailItem label="Company" value={lead.companyName} />
                                                <DetailItem label="Email" value={lead.email} />
                                                <p>
                                                    <span className="font-semibold">Phone:</span>{' '}
                                                    {lead.phone || 'N/A'}
                                                    {lead.phone && (
                                                        <button onClick={(e) => { e.stopPropagation(); onInitiateCall(lead.phone!, lead.fullName); }} className="ml-2 p-1 rounded-full hover:bg-blue-100 text-blue-600" title={`Call ${lead.fullName}`}>
                                                          📞
                                                        </button>
                                                    )}
                                                </p>
                                            </DetailSection>
                                            <DetailSection title="Business Details">
                                                <DetailItem label="Description" value={lead.businessDescription} />
                                                <DetailItem label="Products/Services" value={lead.productsServices} />
                                                <DetailItem label="Target Audience" value={lead.targetAudience} />
                                                <DetailItem label="Competitors" value={lead.competitors} />
                                            </DetailSection>
                                        </div>
                                        <div>
                                            <DetailSection title="Project Details">
                                                <DetailItem label="Current URL" value={lead.currentUrl} />
                                                <DetailItem label="Website Goals" value={lead.websiteGoals} />
                                                <DetailItem label="Marketing Goals" value={lead.marketingGoals} />
                                                <DetailItem label="Monthly Budget" value={lead.budget} />
                                            </DetailSection>
                                            <DetailSection title="Final Details">
                                                <DetailItem label="Desired Deadline" value={lead.deadline} />
                                                <DetailItem label="Additional Info" value={lead.additionalInfo} />
                                            </DetailSection>
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-4 border-t flex justify-between items-center">
                                        <div>
                                            {isSupervisor && (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleDeleteClick(lead.id); }}
                                                    className="py-2 px-4 rounded-lg text-sm font-bold text-white bg-red-600 hover:bg-red-700"
                                                >
                                                    Delete Lead
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex gap-3">
                                            <button onClick={(e) => { e.stopPropagation(); handleUpdateStatus(lead.id, 'Contacted'); }} className="py-2 px-4 rounded-lg text-sm font-bold text-white bg-green-600 hover:bg-green-700">Contacted</button>
                                            <button onClick={(e) => { e.stopPropagation(); handleUpdateStatus(lead.id, 'Prospect'); }} className="py-2 px-4 rounded-lg text-sm font-bold text-white bg-purple-600 hover:bg-purple-700">Prospect</button>
                                            <button onClick={(e) => { e.stopPropagation(); handleUpdateStatus(lead.id, 'Archived'); }} className="py-2 px-4 rounded-lg text-sm font-bold text-white bg-gray-500 hover:bg-gray-600">Archive</button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                }) : (
                    <p className="text-center text-gray-500 p-8">No leads match the current filters.</p>
                )}
            </div>
        </div>
    );
};

export default LeadsDisplay;

import React, { useState, useMemo, useEffect } from 'react';
import { Lead } from '../types';

interface LeadProcessorProps {
  onClose: () => void;
  leads: Lead[];
  onUpdateLeads: (leads: Lead[]) => void;
  onLeadProcessed: (lead: Lead) => void;
}

const DetailSection: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-4">
        <h4 className="text-md font-semibold text-gray-600 border-b pb-1 mb-2">{title}</h4>
        <div className="text-gray-800 text-sm space-y-1">{children}</div>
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


const LeadProcessor: React.FC<LeadProcessorProps> = ({ onClose, leads, onUpdateLeads, onLeadProcessed }) => {
    const newLeads = useMemo(() => leads.filter(lead => lead.status === 'New'), [leads]);
    
    const [currentIndex, setCurrentIndex] = useState(0);
    const [currentNotes, setCurrentNotes] = useState('');
    const [currentStatus, setCurrentStatus] = useState<Lead['status']>('New');

    const currentLead = useMemo(() => newLeads[currentIndex], [newLeads, currentIndex]);
    
    useEffect(() => {
        if (currentLead) {
            setCurrentNotes(currentLead.notes || '');
            setCurrentStatus(currentLead.status);
        }
    }, [currentLead]);


    const handleSaveAndNext = () => {
        if (!currentLead) return;

        const updatedLeads = leads.map(lead => {
            if (lead.id === currentLead.id) {
                return { ...lead, status: currentStatus, notes: currentNotes };
            }
            return lead;
        });
        onUpdateLeads(updatedLeads);
        onLeadProcessed({ ...currentLead, status: currentStatus, notes: currentNotes });

        if (currentIndex < newLeads.length - 1) {
            setCurrentIndex(currentIndex + 1);
        } else {
           // All leads processed, maybe show a message or close
        }
    };

    if (newLeads.length === 0) {
        return (
            <div className="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full text-center">
                 <h1 className="text-2xl font-bold text-gray-800 mb-4">Lead Processor</h1>
                 <p className="text-green-600 font-semibold">All new leads have been processed!</p>
                 <button onClick={onClose} className="mt-6 py-2 px-8 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Close</button>
            </div>
        );
    }
    
    if (!currentLead) return null; // Should not happen if newLeads has items

    return (
        <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full border-t-8 border-purple-600 overflow-hidden flex flex-col max-h-[90vh]">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50">
                <h1 className="text-2xl font-bold text-gray-800">
                    Lead Processor <span className="text-gray-600 font-normal">| Processing Lead {currentIndex + 1} of {newLeads.length}</span>
                </h1>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>

            <div className="flex-1 overflow-y-auto p-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    <div>
                        <DetailSection title="Contact Information">
                            <DetailItem label="Full Name" value={currentLead.fullName} />
                            <DetailItem label="Company" value={currentLead.companyName} />
                            <DetailItem label="Email" value={currentLead.email} />
                            <DetailItem label="Phone" value={currentLead.phone} />
                            <DetailItem label="Submitted" value={currentLead.submissionDate} />
                        </DetailSection>
                        <DetailSection title="Business Details">
                            <DetailItem label="Description" value={currentLead.businessDescription} />
                            <DetailItem label="Products/Services" value={currentLead.productsServices} />
                            <DetailItem label="Target Audience" value={currentLead.targetAudience} />
                            <DetailItem label="Competitors" value={currentLead.competitors} />
                        </DetailSection>
                    </div>
                    <div>
                        <DetailSection title="Project Details">
                            <DetailItem label="Current URL" value={currentLead.currentUrl} />
                            <DetailItem label="Website Goals" value={currentLead.websiteGoals} />
                            <DetailItem label="Marketing Goals" value={currentLead.marketingGoals} />
                            <DetailItem label="Monthly Budget" value={currentLead.budget} />
                        </DetailSection>
                        <DetailSection title="Final Details">
                            <DetailItem label="Desired Deadline" value={currentLead.deadline} />
                            <DetailItem label="Additional Info" value={currentLead.additionalInfo} />
                        </DetailSection>
                    </div>
                </div>

                <div className="mt-6 pt-4 border-t">
                     <h3 className="text-lg font-bold text-gray-800 mb-2">Agent Notes & Actions</h3>
                     <textarea 
                        value={currentNotes}
                        onChange={(e) => setCurrentNotes(e.target.value)}
                        placeholder="Add notes about your interaction with this lead..."
                        rows={5}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                     />
                     <div className="mt-3 flex items-center gap-4">
                        <label className="font-semibold">Update Status:</label>
                        <button onClick={() => setCurrentStatus('Contacted')} className={`py-1 px-3 rounded-full text-sm font-semibold ${currentStatus === 'Contacted' ? 'bg-green-600 text-white' : 'bg-green-100 text-green-800 hover:bg-green-200'}`}>Contacted</button>
                        <button onClick={() => setCurrentStatus('Archived')} className={`py-1 px-3 rounded-full text-sm font-semibold ${currentStatus === 'Archived' ? 'bg-gray-600 text-white' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}>Archive</button>
                     </div>
                </div>
            </div>

            <footer className="p-4 bg-gray-50 border-t flex justify-end">
                <button 
                    onClick={handleSaveAndNext} 
                    className="py-3 px-8 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition-colors"
                >
                   {currentIndex < newLeads.length - 1 ? 'Save & Next Lead' : 'Save & Finish'}
                </button>
            </footer>
        </div>
    );
};

export default LeadProcessor;

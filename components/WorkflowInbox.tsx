import React, { useState, useMemo } from 'react';
import { WorkflowItem, User, WorkflowNote, DirectiveWorkflowData, ClientOnboardingData, AccountReviewData, EmailSubmissionData, ManagedFile, ImportedTaskData, FollowUpData, HelpdeskTicketData, IntakeApprovalData, ClientProgramProfile, OutgoingVerificationData } from '../types';
import PdfCanvasViewer from './PdfCanvasViewer';

interface WorkflowInboxProps {
  onClose?: () => void;
  embedUrl?: string;
  isDashboardWidget?: boolean;
  workflowItems: WorkflowItem[];
  onUpdateWorkflowItems: (items: WorkflowItem[]) => void;
  currentUser: User;
  onOpenItem?: (itemId: string) => void;
  initialSelectedItemId?: string | null;
  onOpenFileInViewer?: (file: ManagedFile) => void;
  onRefreshItems?: () => Promise<void>;
  isSupervisor?: boolean;
  onDeleteWorkflowItem?: (itemId: string) => void;
  users?: User[];
  managedFiles?: ManagedFile[];
  clientProfiles?: ClientProgramProfile[];
}

type FilterType = 'New' | 'Claimed' | 'My Items' | 'Completed';

const statusStyles: { [key in WorkflowItem['status']]: string } = {
    'New': 'bg-blue-100 text-blue-800',
    'Claimed': 'bg-yellow-100 text-yellow-800',
    'Completed': 'bg-green-100 text-green-800',
};

const DetailSection: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-4">
        <h4 className="text-md font-semibold text-gray-600 border-b pb-1 mb-2">{title}</h4>
        <div className="text-gray-800 text-sm space-y-1">{children}</div>
    </div>
);

const DetailItem: React.FC<{ label: string, value?: string | string[] }> = ({ label, value }) => {
    if (!value || (Array.isArray(value) && value.length === 0)) return null;
    return (
        <p><strong className="font-semibold">{label}:</strong>{' '}{Array.isArray(value) ? value.join(', ') : value}</p>
    );
};

const WorkflowInbox: React.FC<WorkflowInboxProps> = ({ onClose, isDashboardWidget, workflowItems, onUpdateWorkflowItems, currentUser, onOpenItem, initialSelectedItemId, onOpenFileInViewer, onRefreshItems, isSupervisor, onDeleteWorkflowItem, users, managedFiles = [], clientProfiles = [] }) => {
    const [selectedItemId, setSelectedItemId] = useState<string | null>(initialSelectedItemId || null);
    const [isEditing, setIsEditing] = useState(false);
    const [editedData, setEditedData] = useState<ClientOnboardingData | null>(null);

    const getInitialFilter = (): FilterType => {
        if (initialSelectedItemId) {
            const item = workflowItems.find(i => i.id === initialSelectedItemId);
            if (item) {
                if (item.status === 'New') return 'New';
                if (item.status === 'Completed') return 'Completed';
                if (item.claimedBy === currentUser.id) return 'My Items';
                if (item.status === 'Claimed') return 'Claimed';
            }
        }
        return 'New'; // Default
    };
    
    const [filter, setFilter] = useState<FilterType>(getInitialFilter());
    const [newNote, setNewNote] = useState('');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [fallbackPreviewFile, setFallbackPreviewFile] = useState<ManagedFile | null>(null);

    const handleRefresh = async () => {
        if (!onRefreshItems) return;
        setIsRefreshing(true);
        await onRefreshItems();
        // Add a small delay so the user sees the spinner and knows the action happened
        setTimeout(() => setIsRefreshing(false), 500);
    };

    const filteredItems = useMemo(() => {
        let items = workflowItems;
        if (filter === 'My Items') {
            items = items.filter(item => item.claimedBy === currentUser.id);
        } else if (filter !== 'Claimed') { // Claimed shows all claimed, not just one status
            items = items.filter(item => item.status === filter);
        } else {
             items = items.filter(item => item.status === 'Claimed');
        }
        return items.sort((a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime());
    }, [workflowItems, filter, currentUser.id]);

    const selectedItem = useMemo(() => workflowItems.find(item => item.id === selectedItemId), [workflowItems, selectedItemId]);

    const handleUpdateItem = (updatedItem: WorkflowItem) => {
        onUpdateWorkflowItems(workflowItems.map(item => item.id === updatedItem.id ? updatedItem : item));
    };
    
    const handleSelectItem = (itemId: string) => {
        setSelectedItemId(itemId);
        setIsEditing(false);
        setEditedData(null);
    };

    const handleClaim = () => {
        if (!selectedItem || selectedItem.status !== 'New') return;
        const note: WorkflowNote = {
            timestamp: new Date().toISOString(),
            authorName: 'System',
            note: `Item claimed by ${currentUser.name}.`
        };
        handleUpdateItem({
            ...selectedItem,
            status: 'Claimed',
            claimedBy: currentUser.id,
            claimedByName: currentUser.name,
            notes: [note, ...selectedItem.notes]
        });
    };

    const handleAddNote = () => {
        if (!selectedItem || !newNote.trim()) return;
        const note: WorkflowNote = {
            timestamp: new Date().toISOString(),
            authorName: currentUser.name,
            note: newNote.trim()
        };
        handleUpdateItem({ ...selectedItem, notes: [note, ...selectedItem.notes] });
        setNewNote('');
    };

    const handleStatusChange = (status: 'Completed') => {
        if (!selectedItem) return;
        const note: WorkflowNote = {
            timestamp: new Date().toISOString(),
            authorName: 'System',
            note: `Status changed to ${status} by ${currentUser.name}.`
        };
        handleUpdateItem({ ...selectedItem, status, notes: [note, ...selectedItem.notes] });
    };

    const handleDeleteItem = () => {
        if (!selectedItem || !onDeleteWorkflowItem) return;

        const password = prompt("To confirm deletion, please enter your supervisor password:");
        if (password === null) return; // User cancelled

        if (password === currentUser.password) {
            if (window.confirm("Are you absolutely sure you want to permanently delete this workflow item? This action cannot be undone.")) {
                onDeleteWorkflowItem(selectedItem.id);
                setSelectedItemId(null); // Clear selection after deletion
            }
        } else {
            alert("Incorrect password. Deletion cancelled.");
        }
    };
    
    const renderDetails = (item: WorkflowItem) => {
        switch (item.type) {
            case 'Directive':
                const directiveData = item.formData as DirectiveWorkflowData;
                return (
                    <>
                        <DetailSection title="Principal Information">
                            <DetailItem label="Name" value={directiveData.name} />
                            <DetailItem label="Email" value={directiveData.principalEmail} />
                            <DetailItem label="Address" value={directiveData.address} />
                        </DetailSection>
                        <DetailSection title="Primary Health Care Agent">
                            <DetailItem label="Name" value={directiveData.primaryAgentName} />
                            <DetailItem label="Address" value={directiveData.primaryAgentAddress} />
                        </DetailSection>
                        <DetailSection title="Health Care Wishes">
                            <DetailItem label="Life Support (Terminal)" value={directiveData.terminalLifeSupport} />
                            <DetailItem label="Nutrition (Terminal)" value={directiveData.terminalNutrition} />
                        </DetailSection>
                        <DetailSection title="After Death Decisions">
                            <DetailItem label="Organ Donation" value={directiveData.organDonation} />
                            <DetailItem label="Final Arrangements" value={directiveData.finalArrangements} />
                            {directiveData.finalArrangements === 'specific' && <DetailItem label="Instructions" value={directiveData.finalArrangementsText} />}
                        </DetailSection>
                    </>
                );
            case 'Client Onboarding':
                const onboardingData = item.formData as ClientOnboardingData;

                if (isEditing && selectedItemId === item.id && editedData) {
                    const handleDataChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
                        setEditedData({ ...editedData, [e.target.name]: e.target.value } as ClientOnboardingData);
                    };
    
                    const handleSave = () => {
                        handleUpdateItem({ ...item, formData: editedData });
                        setIsEditing(false);
                        setEditedData(null);
                    };
    
                    return (
                        <div>
                            <DetailSection title="Edit Onboarding Details">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Client Name</label>
                                        <input type="text" name="clientName" value={editedData.clientName} onChange={handleDataChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Client Email</label>
                                        <input type="email" name="clientEmail" value={editedData.clientEmail} onChange={handleDataChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Company Name</label>
                                        <input type="text" name="companyName" value={editedData.companyName || ''} onChange={handleDataChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Onboarding Stage</label>
                                        <select name="onboardingStage" value={editedData.onboardingStage} onChange={handleDataChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm bg-white focus:border-indigo-500 focus:ring-indigo-500">
                                            <option>Initial Contact</option>
                                            <option>Data Collection</option>
                                            <option>Contract Signing</option>
                                            <option>Completed</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Assigned Agent</label>
                                        <select name="assignedAgent" value={editedData.assignedAgent} onChange={handleDataChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm bg-white focus:border-indigo-500 focus:ring-indigo-500">
                                            {users?.map(user => <option key={user.id} value={user.name}>{user.name}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </DetailSection>
                            <div className="mt-6 pt-4 border-t flex justify-end gap-2">
                                <button onClick={() => { setIsEditing(false); setEditedData(null); }} className="py-2 px-4 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                                <button onClick={handleSave} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Save Changes</button>
                            </div>
                        </div>
                    );
                }
    
                return (
                    <div>
                        <DetailSection title="Onboarding Details">
                            <DetailItem label="Client Name" value={onboardingData.clientName} />
                            <DetailItem label="Client Email" value={onboardingData.clientEmail} />
                            <DetailItem label="Company Name" value={onboardingData.companyName} />
                            <DetailItem label="Stage" value={onboardingData.onboardingStage} />
                            <DetailItem label="Assigned Agent" value={onboardingData.assignedAgent} />
                        </DetailSection>
                        {item.status !== 'Completed' && (
                            <div className="mt-4 pt-4 border-t">
                                <button 
                                    onClick={() => {
                                        setEditedData(onboardingData);
                                        setIsEditing(true);
                                    }}
                                    className="py-2 px-4 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300"
                                >
                                    Edit Details
                                </button>
                            </div>
                        )}
                    </div>
                );
            case 'Account Review':
                const reviewData = item.formData as AccountReviewData;
                return (
                    <>
                        <DetailSection title="Review Details">
                            <DetailItem label="Client Name" value={reviewData.clientName} />
                            <DetailItem label="Review Date" value={reviewData.reviewDate} />
                            <DetailItem label="Last Review" value={reviewData.lastReviewDate} />
                        </DetailSection>
                        <DetailSection title="Discussion Points">
                            <ul className="list-disc list-inside text-sm">
                                {reviewData.discussionPoints.map((point, i) => <li key={i}>{point}</li>)}
                            </ul>
                        </DetailSection>
                        <DetailSection title="Action Items">
                            <p className="text-sm whitespace-pre-wrap">{reviewData.actionItems}</p>
                        </DetailSection>
                    </>
                );
            case 'Email Submission':
                const emailData = item.formData as EmailSubmissionData;
                return (
                    <>
                        <DetailSection title="Email Details">
                            <DetailItem label="From" value={emailData.sender} />
                            <DetailItem label="Subject" value={emailData.subject} />
                        </DetailSection>
                        <DetailSection title="Body">
                             <p className="text-sm whitespace-pre-wrap bg-gray-50 p-2 border rounded">{emailData.body}</p>
                        </DetailSection>
                        <DetailSection title="Attachments">
                            {emailData.attachments.length > 0 ? (
                                <ul className="space-y-1">
                                    {emailData.attachments.map(file => (
                                        <li key={file.id}>
                                            <button onClick={() => onOpenFileInViewer && onOpenFileInViewer(file)} className="text-blue-600 hover:underline text-sm flex items-center gap-1">
                                                📄 {file.name}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            ) : <p className="text-sm italic text-gray-500">No attachments.</p>}
                        </DetailSection>
                    </>
                );
            case 'Imported Task':
                const importedData = item.formData as ImportedTaskData;
                return (
                    <DetailSection title="Imported Task Details">
                        <DetailItem label="File Status" value={importedData.fileStatus} />
                        <DetailItem label="Timestamp" value={importedData.timestamp} />
                        <DetailItem label="Email Address" value={importedData.emailAddress} />
                        <DetailItem label="Agent/Rep #" value={importedData.agentRepNumber} />
                        <DetailItem label="Location/Site" value={importedData.locationSite} />
                        <DetailItem label="Comments/Notes" value={importedData.commentsNotes} />
                        <DetailItem label="Attachments" value={importedData.attachments} />
                        <DetailItem label="Column 8" value={importedData.column8} />
                    </DetailSection>
                );
            case 'Follow Up':
                const followUpData = item.formData as FollowUpData;
                return (
                    <>
                        <DetailSection title="Follow-Up Task">
                            <DetailItem label="Client" value={followUpData.clientName} />
                            <DetailItem label="Email" value={followUpData.clientEmail} />
                        </DetailSection>
                        <DetailSection title="Reason for Follow-Up">
                            <p className="text-sm">{followUpData.reason}</p>
                        </DetailSection>
                        <DetailSection title="Context">
                            <p className="text-sm italic text-gray-600">Regarding: "{followUpData.communicationDetails}"</p>
                        </DetailSection>
                    </>
                );
            case 'Helpdesk Ticket':
                const ticketData = item.formData as HelpdeskTicketData;
                return (
                    <>
                        <DetailSection title="Helpdesk Ticket Details">
                            <DetailItem label="Ticket ID" value={ticketData.ticketId} />
                            <DetailItem label="Submitted By" value={ticketData.submittedBy} />
                            <DetailItem label="Category" value={ticketData.category} />
                            <DetailItem label="Priority" value={ticketData.priority} />
                        </DetailSection>
                        <DetailSection title="Issue Description">
                            <p className="text-sm whitespace-pre-wrap bg-gray-50 p-2 border rounded">{ticketData.description}</p>
                        </DetailSection>
                    </>
                );
            case 'Intake Approval':
                const intakeData = item.formData as IntakeApprovalData;
                const profile = clientProfiles?.find(p => p.id === intakeData?.profileId || p.clientFileNumber === intakeData?.clientFileNumber);
                
                // Retrieve files from managedFiles or fallback to profile document references
                const appDoc = managedFiles?.find(f => f.id === intakeData?.applicationFileId || f.id === intakeData?.documents?.applicationId || f.id === profile?.documents?.applicationId || (f.name.toLowerCase().includes('application') && f.name.includes(intakeData?.clientFileNumber || '')));
                const ticDoc = managedFiles?.find(f => f.id === intakeData?.ticFileId || f.id === intakeData?.documents?.ticId || f.id === profile?.documents?.ticId || (f.name.toLowerCase().includes('tic') && f.name.includes(intakeData?.clientFileNumber || '')));
                const consentDoc = managedFiles?.find(f => f.id === intakeData?.consentFileId || f.id === intakeData?.documents?.consentId || f.id === profile?.documents?.consentId || (f.name.toLowerCase().includes('consent') && f.name.includes(intakeData?.clientFileNumber || '')));
                const incomeDoc = managedFiles?.find(f => f.id === intakeData?.incomeFileId || f.id === intakeData?.documents?.incomeId || f.id === profile?.documents?.incomeId || (f.name.toLowerCase().includes('income') && f.name.includes(intakeData?.clientFileNumber || '')));

                const handleViewFile = (file?: ManagedFile) => {
                    if (file && onOpenFileInViewer) {
                        onOpenFileInViewer(file);
                    } else if (file && file.content) {
                        setFallbackPreviewFile(file);
                    }
                };

                const handleDownloadFile = (file?: ManagedFile) => {
                    if (!file || !file.content) return;
                    const a = document.createElement('a');
                    a.href = file.content;
                    a.download = file.name;
                    a.click();
                };

                return (
                    <div className="space-y-6">
                        <DetailSection title="Applicant & Intake Parameters">
                            <DetailItem label="Applicant Name" value={intakeData.clientName} />
                            <DetailItem label="Client File #" value={intakeData.clientFileNumber} />
                            <DetailItem label="Email Address" value={intakeData.email} />
                            <DetailItem label="Household Size" value={`${intakeData.householdSize || 1} Member(s)`} />
                            <DetailItem label="Gross Annual Income" value={`$${Number(intakeData.annualIncome || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`} />
                            <DetailItem label="Total Household Assets" value={`$${Number(intakeData.totalAssets || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`} />
                            <DetailItem label="Target Move-In Date" value={intakeData.moveInDate || 'Immediate'} />
                        </DetailSection>

                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 shadow-sm">
                            <h4 className="text-md font-bold text-blue-900 mb-2 flex items-center gap-2">
                                📋 Generated Documents for Approval Review Consideration
                            </h4>
                            <p className="text-xs text-blue-700 mb-4">
                                During the review process, all 4 generated core certification documents are made available below for compliance officer approval consideration:
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* 1. Application Document */}
                                <div className="bg-white p-3.5 rounded-lg border border-blue-100 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-semibold text-sm text-gray-800 flex items-center gap-1.5">
                                                📄 Application (Form L-30 APP)
                                            </span>
                                            {appDoc ? (
                                                <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">Ready</span>
                                            ) : (
                                                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Pending</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 truncate mb-2">{appDoc ? appDoc.name : 'Generated during intake submission'}</p>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            disabled={!appDoc}
                                            onClick={() => handleViewFile(appDoc)}
                                            className="flex-1 py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-center"
                                        >
                                            View PDF
                                        </button>
                                        <button
                                            disabled={!appDoc}
                                            onClick={() => handleDownloadFile(appDoc)}
                                            className="py-1.5 px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Download
                                        </button>
                                    </div>
                                </div>

                                {/* 2. Tenant Income Certification (TIC) */}
                                <div className="bg-white p-3.5 rounded-lg border border-blue-100 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-semibold text-sm text-gray-800 flex items-center gap-1.5">
                                                📄 Tenant Income Cert (TIC)
                                            </span>
                                            {ticDoc ? (
                                                <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">Ready</span>
                                            ) : (
                                                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Pending</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 truncate mb-2">{ticDoc ? ticDoc.name : 'Generated during intake submission'}</p>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            disabled={!ticDoc}
                                            onClick={() => handleViewFile(ticDoc)}
                                            className="flex-1 py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-center"
                                        >
                                            View PDF
                                        </button>
                                        <button
                                            disabled={!ticDoc}
                                            onClick={() => handleDownloadFile(ticDoc)}
                                            className="py-1.5 px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Download
                                        </button>
                                    </div>
                                </div>

                                {/* 3. Consent to Release Document */}
                                <div className="bg-white p-3.5 rounded-lg border border-blue-100 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-semibold text-sm text-gray-800 flex items-center gap-1.5">
                                                📄 Consent to Release
                                            </span>
                                            {consentDoc ? (
                                                <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">Signed</span>
                                            ) : (
                                                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Pending</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 truncate mb-2">{consentDoc ? consentDoc.name : 'Generated during intake submission'}</p>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            disabled={!consentDoc}
                                            onClick={() => handleViewFile(consentDoc)}
                                            className="flex-1 py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-center"
                                        >
                                            View PDF
                                        </button>
                                        <button
                                            disabled={!consentDoc}
                                            onClick={() => handleDownloadFile(consentDoc)}
                                            className="py-1.5 px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Download
                                        </button>
                                    </div>
                                </div>

                                {/* 4. Income & Asset Calculation Worksheet */}
                                <div className="bg-white p-3.5 rounded-lg border border-blue-100 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-semibold text-sm text-gray-800 flex items-center gap-1.5">
                                                📄 Income & Asset Worksheet
                                            </span>
                                            {incomeDoc ? (
                                                <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">Calculated</span>
                                            ) : (
                                                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Pending</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 truncate mb-2">{incomeDoc ? incomeDoc.name : 'Generated during intake submission'}</p>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            disabled={!incomeDoc}
                                            onClick={() => handleViewFile(incomeDoc)}
                                            className="flex-1 py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-center"
                                        >
                                            View PDF
                                        </button>
                                        <button
                                            disabled={!incomeDoc}
                                            onClick={() => handleDownloadFile(incomeDoc)}
                                            className="py-1.5 px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-xs rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Download
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'Outgoing Verification':
                const verifData = item.formData as OutgoingVerificationData;
                const verifFile = managedFiles?.find(f => (verifData.fileId && f.id === verifData.fileId) || (verifData.docTitle && f.name.includes(verifData.docTitle)) || (verifData.clientFileNumber && f.name.includes(verifData.clientFileNumber)));

                const handleUpdateStage = (newStage: OutgoingVerificationData['lifecycleStage'], newStatus?: 'New' | 'Claimed' | 'Completed') => {
                    const timestamp = new Date().toLocaleString();
                    const updatedItem: WorkflowItem = {
                        ...item,
                        status: newStatus || (newStage === '4. Returned & Verified' ? 'Completed' : item.status),
                        formData: {
                            ...verifData,
                            lifecycleStage: newStage,
                            returnDate: newStage === '4. Returned & Verified' ? timestamp : verifData.returnDate,
                            receiptDate: newStage === '2. Receipt Acknowledged' ? timestamp : verifData.receiptDate,
                            completionDate: newStage === '3. Completed by Recipient' ? timestamp : verifData.completionDate,
                        }
                    };
                    onUpdateWorkflowItems(workflowItems.map(w => w.id === item.id ? updatedItem : w));
                };

                return (
                    <div className="space-y-5">
                        <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-xl border border-slate-800">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <div>
                                    <span className="text-[11px] uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1.5">
                                        <span>📤</span> Outgoing Verification Lifecycle
                                    </span>
                                    <h3 className="text-lg font-bold text-white mt-1">{verifData.docTitle}</h3>
                                    <p className="text-xs text-slate-300">
                                        Client: <strong>{verifData.clientName}</strong> {verifData.clientFileNumber ? `(File #${verifData.clientFileNumber})` : ''}
                                    </p>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold shadow ${
                                    verifData.lifecycleStage === '4. Returned & Verified' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                                    verifData.lifecycleStage === '3. Completed by Recipient' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' :
                                    verifData.lifecycleStage === '2. Receipt Acknowledged' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                                    'bg-slate-700 text-slate-300 border border-slate-600'
                                }`}>
                                    {verifData.lifecycleStage}
                                </span>
                            </div>

                            {/* 4-Step Lifecycle Timeline */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-slate-800 text-center text-xs">
                                <div className={`p-2.5 rounded-xl border transition-all ${verifData.sendingDate ? 'bg-slate-800/90 border-emerald-500/50 text-emerald-300' : 'bg-slate-800/40 border-slate-700 text-slate-500'}`}>
                                    <div className="font-bold flex items-center justify-center gap-1">
                                        <span>1.</span> Dispatched
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-1 font-mono">{verifData.sendingDate || 'Pending'}</div>
                                </div>
                                <div className={`p-2.5 rounded-xl border transition-all ${verifData.receiptDate ? 'bg-slate-800/90 border-amber-500/50 text-amber-300' : 'bg-slate-800/40 border-slate-700 text-slate-500'}`}>
                                    <div className="font-bold flex items-center justify-center gap-1">
                                        <span>2.</span> Received
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-1 font-mono">{verifData.receiptDate || 'Awaiting Recipient'}</div>
                                </div>
                                <div className={`p-2.5 rounded-xl border transition-all ${verifData.completionDate ? 'bg-slate-800/90 border-blue-500/50 text-blue-300' : 'bg-slate-800/40 border-slate-700 text-slate-500'}`}>
                                    <div className="font-bold flex items-center justify-center gap-1">
                                        <span>3.</span> Completed
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-1 font-mono">{verifData.completionDate || 'Pending Fill/Sign'}</div>
                                </div>
                                <div className={`p-2.5 rounded-xl border transition-all ${verifData.returnDate ? 'bg-slate-800/90 border-emerald-500/50 text-emerald-300' : 'bg-slate-800/40 border-slate-700 text-slate-500'}`}>
                                    <div className="font-bold flex items-center justify-center gap-1">
                                        <span>4.</span> Returned
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-1 font-mono">{verifData.returnDate || 'Pending Return'}</div>
                                </div>
                            </div>
                        </div>

                        <DetailSection title="Verifying Entity & Recipient Parameters">
                            <DetailItem label="Verifying Entity / Employer / Bank" value={verifData.recipientName} />
                            <DetailItem label="Recipient Email Address" value={verifData.recipientEmail || 'None provided'} />
                            <DetailItem label="Submitting Agent" value={verifData.submitterName || 'System / Staff'} />
                            <DetailItem label="Document Type" value={verifData.docType} />
                            <DetailItem label="Dispatch Date" value={verifData.sendingDate} />
                        </DetailSection>

                        {/* Lifecycle Sign-Off Actions */}
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                            <h4 className="text-xs font-bold uppercase text-slate-700 tracking-wider">Lifecycle Tracking & Sign-Off Actions</h4>
                            <p className="text-xs text-slate-600">
                                Advance the verification lifecycle stage as responses, receipts, and completed files are received back from the employer or bank:
                            </p>
                            <div className="flex flex-wrap gap-2 pt-1">
                                {verifData.lifecycleStage !== '2. Receipt Acknowledged' && verifData.lifecycleStage !== '3. Completed by Recipient' && verifData.lifecycleStage !== '4. Returned & Verified' && (
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateStage('2. Receipt Acknowledged')}
                                        className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow transition-colors flex items-center gap-1"
                                    >
                                        📩 2. Mark Receipt Acknowledged by Employer/Bank
                                    </button>
                                )}
                                {verifData.lifecycleStage !== '3. Completed by Recipient' && verifData.lifecycleStage !== '4. Returned & Verified' && (
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateStage('3. Completed by Recipient')}
                                        className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow transition-colors flex items-center gap-1"
                                    >
                                        ✍️ 3. Mark Completed & Signed by Recipient
                                    </button>
                                )}
                                {verifData.lifecycleStage !== '4. Returned & Verified' && (
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateStage('4. Returned & Verified', 'Completed')}
                                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow transition-colors flex items-center gap-1"
                                    >
                                        🎉 4. Mark Returned & Fully Verified (Complete)
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Form Preview Button */}
                        {verifFile && (
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold text-blue-900">📄 Outgoing Verification Document PDF: {verifFile.name}</p>
                                    <p className="text-[11px] text-blue-700">Click to preview, print, or download document</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onOpenFileInViewer && onOpenFileInViewer(verifFile)}
                                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1"
                                >
                                    👁️ View PDF
                                </button>
                            </div>
                        )}
                    </div>
                );
        }
    };

    if (isDashboardWidget) {
        const newItems = workflowItems.filter(item => item.status === 'New').slice(0, 5);
        return (
            <div className="bg-white rounded-xl p-6 shadow-lg h-full flex flex-col relative">
                <h2 className="text-blue-600 font-bold text-xl block mb-4">Workflow Inbox</h2>
                {newItems.length > 0 ? (
                    <div className="space-y-3 flex-1 overflow-y-auto">
                        {newItems.map(item => (
                            <button key={item.id} onClick={() => onOpenItem && onOpenItem(item.id)} className="w-full text-left p-3 bg-gray-50 rounded-lg border hover:bg-blue-50 transition-colors">
                                <p className="font-bold text-gray-800 truncate">
                                    {item.type === 'Helpdesk Ticket' && ((item.formData as HelpdeskTicketData).priority === 'High' || (item.formData as HelpdeskTicketData).priority === 'Urgent') && '🔥 '}
                                    {item.title}
                                </p>
                                <p className="text-sm text-gray-600">{item.type} - Submitted: {new Date(item.submissionDate).toLocaleDateString()}</p>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <p className="text-gray-600">Inbox is clear!</p>
                    </div>
                )}
                {onRefreshItems && (
                    <button
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="absolute bottom-6 right-6 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300"
                        title="Refresh Workflow Items"
                    >
                        {isRefreshing ? (
                            <svg className="animate-spin h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5m-5 0a9 9 0 109-9m-9 9a9 9 0 1118 0m-18 0a9 9 0 109 9" />
                            </svg>
                        )}
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl border-t-8 border-purple-600 max-h-[90vh] flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">Workflow Inbox</h1>
                {onClose && <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>}
            </header>
            <div className="flex flex-1 overflow-hidden">
                <aside className="w-1/3 border-r flex flex-col bg-gray-50">
                    <div className="p-2 border-b">
                        <div className="flex gap-1">
                            {(['New', 'Claimed', 'My Items', 'Completed'] as FilterType[]).map(f => (
                                <button key={f} onClick={() => setFilter(f)} className={`flex-1 py-1 px-2 rounded text-sm font-semibold ${filter === f ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="overflow-y-auto">
                        {filteredItems.length === 0 && <p className="p-4 text-center text-gray-600">No items found.</p>}
                        {filteredItems.map(item => (
                            <button
                                key={item.id}
                                onClick={() => handleSelectItem(item.id)}
                                className={`w-full text-left p-3 border-b hover:bg-gray-100 transition-colors ${selectedItemId === item.id ? 'bg-blue-100 border-l-4 border-blue-500' : 'border-l-4 border-transparent'}`}
                            >
                                <p className="font-bold text-gray-800 truncate">
                                    {item.type === 'Helpdesk Ticket' && ((item.formData as HelpdeskTicketData).priority === 'High' || (item.formData as HelpdeskTicketData).priority === 'Urgent') && '🔥 '}
                                    {item.title}
                                </p>
                                <div className="flex justify-between items-center text-xs mt-1">
                                    <span className={`px-2 py-0.5 rounded-full font-semibold ${statusStyles[item.status]}`}>{item.status}</span>
                                    <span className="text-gray-600">{new Date(item.submissionDate).toLocaleDateString()}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </aside>
                <main className="flex-1 flex flex-col overflow-hidden">
                    {selectedItem ? (
                        <>
                            <div className="p-4 border-b">
                                <h2 className="text-xl font-bold text-gray-800">
                                    {selectedItem.type === 'Helpdesk Ticket' && ((selectedItem.formData as HelpdeskTicketData).priority === 'High' || (selectedItem.formData as HelpdeskTicketData).priority === 'Urgent') && '🔥 '}
                                    {selectedItem.title}
                                </h2>
                                <p className="text-sm text-gray-600">
                                    {selectedItem.type} | Submitted: {new Date(selectedItem.submissionDate).toLocaleString()}
                                </p>
                                {selectedItem.status === 'Claimed' && <p className="text-sm text-yellow-800 font-semibold">Claimed by: {selectedItem.claimedByName}</p>}
                            </div>
                            <div className="flex-1 overflow-y-auto p-4">
                                {renderDetails(selectedItem)}
                                <div className="mt-6 pt-4 border-t">
                                    <h3 className="text-lg font-semibold text-gray-700 mb-2">History & Notes</h3>
                                    <div className="space-y-2.5 max-h-60 overflow-y-auto bg-slate-50/80 p-2.5 rounded-xl border border-slate-200">
                                        {selectedItem.notes.map((note, index) => {
                                            const isEven = index % 2 === 0;
                                            return (
                                                <div 
                                                    key={index} 
                                                    className={`p-3 rounded-xl border transition-all ${
                                                        isEven 
                                                            ? 'bg-gradient-to-r from-indigo-50/90 via-indigo-50/30 to-white border-l-4 border-l-indigo-600 border-indigo-200/80 text-indigo-950 shadow-2xs' 
                                                            : 'bg-gradient-to-r from-amber-50/90 via-amber-50/30 to-white border-l-4 border-l-amber-500 border-amber-200/80 text-amber-950 shadow-2xs'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                                                            isEven ? 'bg-indigo-100 text-indigo-900 border border-indigo-200' : 'bg-amber-100 text-amber-900 border border-amber-200'
                                                        }`}>
                                                            Note #{index + 1} • {note.authorName}
                                                        </span>
                                                        <span className="text-[10px] text-slate-500 font-mono">
                                                            {new Date(note.timestamp).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-800 font-medium pl-1 leading-relaxed">{note.note}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                            <div className="p-4 border-t bg-gray-50 flex-shrink-0">
                                {selectedItem.status !== 'Completed' && !isEditing && (
                                    <div className="mb-4">
                                        <textarea value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add a new note..." rows={2} className="w-full p-2 border rounded-md" />
                                        <button onClick={handleAddNote} disabled={!newNote.trim()} className="mt-2 py-1 px-4 bg-gray-600 text-white font-semibold rounded-md text-sm hover:bg-gray-700 disabled:bg-gray-300">Add Note</button>
                                    </div>
                                )}
                                <div className="flex justify-between items-center">
                                    <div>
                                        {isSupervisor && selectedItem.status !== 'Completed' && onDeleteWorkflowItem && (
                                            <button 
                                                onClick={handleDeleteItem} 
                                                disabled={isEditing}
                                                className="py-2 px-5 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 disabled:bg-gray-300"
                                            >
                                                Delete Item
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex justify-end gap-3">
                                        {selectedItem.status === 'New' && <button onClick={handleClaim} disabled={isEditing} className="py-2 px-5 bg-yellow-500 text-white font-bold rounded-lg hover:bg-yellow-600 disabled:bg-gray-300">Claim Item</button>}
                                        {selectedItem.status === 'Claimed' && selectedItem.claimedBy === currentUser.id && <button onClick={() => handleStatusChange('Completed')} disabled={isEditing} className="py-2 px-5 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-gray-300">Mark as Completed</button>}
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-gray-600">
                            <p>Select an item from the list to view its details.</p>
                        </div>
                    )}
                </main>
            </div>
            {fallbackPreviewFile && (
                <div className="fixed inset-0 bg-black/70 z-[1300] flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden">
                        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                            <span className="font-bold text-sm truncate">{fallbackPreviewFile.name}</span>
                            <button
                                type="button"
                                onClick={() => setFallbackPreviewFile(null)}
                                className="text-slate-300 hover:text-white font-bold text-xl px-2"
                                aria-label="Close document preview"
                            >
                                &times;
                            </button>
                        </div>
                        <div className="flex-1 bg-slate-100 overflow-hidden flex flex-col">
                            <PdfCanvasViewer
                                src={fallbackPreviewFile.content}
                                title={fallbackPreviewFile.name}
                                className="w-full h-full flex-1"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default WorkflowInbox;
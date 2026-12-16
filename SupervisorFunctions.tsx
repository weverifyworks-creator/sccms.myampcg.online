
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Announcement, User, CommissionRequest, CloseoutRequest, WorkflowItem, AgentGroup, ImportedTaskData, ClientFormTemplate } from '../types';
import ManageUserProfileModal from './ManageUserProfileModal';
import { SupervisorCloseoutReviewModal } from './SupervisorCloseoutReviewModal';

interface ClientFormTemplateEditorModalProps {
  template: ClientFormTemplate;
  isEditing: boolean;
  onClose: () => void;
  onSave: (template: ClientFormTemplate) => void;
}

const ClientFormTemplateEditorModal: React.FC<ClientFormTemplateEditorModalProps> = ({ template, isEditing, onClose, onSave }) => {
  const [formData, setFormData] = useState<ClientFormTemplate>(template);

  useEffect(() => {
    setFormData(template);
  }, [template]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1003]" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold mb-4">{isEditing ? 'Edit' : 'View'} Form Template</h2>
        
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Template Name</label>
            {isEditing ? (
              <input name="name" value={formData.name} onChange={handleChange} className="w-full p-2 border rounded-lg mt-1" />
            ) : (
              <p className="p-2 bg-gray-100 rounded-md mt-1">{formData.name}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email Subject</label>
            {isEditing ? (
              <input name="subject" value={formData.subject} onChange={handleChange} className="w-full p-2 border rounded-lg mt-1" />
            ) : (
              <p className="p-2 bg-gray-100 rounded-md mt-1">{formData.subject}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email Body</label>
            <p className="text-xs text-gray-500">{'Use placeholders like `{{CLIENT_EMAIL}}`, `{{FORM_NAME}}`, `{{FORM_URL}}`, `{{AGENT_NAME}}`.'}</p>
            {isEditing ? (
              <textarea name="body" value={formData.body} onChange={handleChange} rows={10} className="w-full p-2 border rounded-lg mt-1 font-mono text-sm" />
            ) : (
              <pre className="p-2 bg-gray-100 rounded-md mt-1 whitespace-pre-wrap font-mono text-sm">{formData.body}</pre>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-4 mt-6 pt-4 border-t">
          <button type="button" onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Close</button>
          {isEditing && (
            <button type="button" onClick={handleSave} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Save Changes</button>
          )}
        </div>
      </div>
    </div>
  );
};


interface SupervisorFunctionsProps {
  managedFiles?: any[];
  onFilesChange?: (files: any[]) => void;
  currentUser: User;
  users: User[];
  onInviteAgent: () => void;
  onDeleteUser: (userId: number) => void;
  onUpdateUser: (user: User) => void;
  onResetPassword: (user: User) => void;
  announcements: Announcement[];
  onAddAnnouncement: (title: string, content: string, type?: 'standard' | 'urgent', link?: string, linkText?: string) => void;
  onDeleteAnnouncement: (id: number) => void;
  onClose: () => void;
  isPortalLocked: boolean;
  onLock: () => void;
  onUnlock: () => void;
  commissionRequests: CommissionRequest[];
  onUpdateRequestStatus: (requestId: string, status: 'Approved' | 'Rejected') => void;
  onRunPayoutReport: () => void;
  lastPayoutRunDate: string | null;
  closeoutRequests: CloseoutRequest[];
  onReviewCloseout: (request: CloseoutRequest) => void;
  onRunBackup: () => void;
  lastBackupDate: string | null;
  availableBackups: string[];
  onRestoreBackup: (backupKey: string) => void;
  onToggleSystemLog: () => void;
  onToggleDayAdvancementSummary: () => void;
  currentSystemDate: string;
  onAttemptAdvancement: () => void;
  emailServiceEndpoint: string;
  sheetsServiceEndpoint: string;
  intakeFormEndpoint: string;
  irSheetEmbedUrl: string;
  storageEndpoint: string;
  advanceDirectiveFormEndpoint: string;
  workflowInboxEmbedUrl: string;
  policyAgreementFormEndpoint: string;
  emailBccAddress: string;
  onUpdateSystemConfig: (config: {
    emailServiceEndpoint: string;
    sheetsServiceEndpoint: string;
    intakeFormEndpoint: string;
    irSheetEmbedUrl: string;
    storageEndpoint: string;
    advanceDirectiveFormEndpoint: string;
    workflowInboxEmbedUrl: string;
    policyAgreementFormEndpoint: string;
    emailBccAddress: string;
    tosSignaturesEmbedUrl: string;
  }) => void;
  onBulkUploadWorkflowItems: (items: WorkflowItem[]) => void;
  agentGroups: AgentGroup[];
  onUpdateAgentGroups: (groups: AgentGroup[]) => void;
  onAdvanceGroupDate: (groupId: string) => void;
  initialUserIdToManage?: number | null;
  onClearAllWorkflow: (password: string) => Promise<{success: boolean, message: string}>;
  onCheckForUpdates: () => Promise<void>;
  clientFormTemplates: ClientFormTemplate[];
  onUpdateClientFormTemplates: (templates: ClientFormTemplate[]) => void;
  tosSignaturesEmbedUrl: string;
}

export const SupervisorFunctions: React.FC<SupervisorFunctionsProps> = ({ 
    managedFiles = [],
    onFilesChange,
    currentUser,
    users,
    onInviteAgent,
    onDeleteUser,
    onUpdateUser,
    onResetPassword,
    announcements, 
    onAddAnnouncement, 
    onDeleteAnnouncement, 
    onClose, 
    isPortalLocked, 
    onLock, 
    onUnlock,
    commissionRequests,
    onUpdateRequestStatus,
    onRunPayoutReport,
    lastPayoutRunDate,
    closeoutRequests,
    onReviewCloseout,
    onRunBackup,
    lastBackupDate,
    availableBackups,
    onRestoreBackup,
    onToggleSystemLog,
    onToggleDayAdvancementSummary,
    currentSystemDate,
    onAttemptAdvancement,
    emailServiceEndpoint,
    sheetsServiceEndpoint,
    intakeFormEndpoint,
    irSheetEmbedUrl,
    storageEndpoint,
    advanceDirectiveFormEndpoint,
    workflowInboxEmbedUrl,
    policyAgreementFormEndpoint,
    emailBccAddress,
    onUpdateSystemConfig,
    onBulkUploadWorkflowItems,
    agentGroups,
    onUpdateAgentGroups,
    onAdvanceGroupDate,
    initialUserIdToManage,
    onClearAllWorkflow,
    onCheckForUpdates,
    clientFormTemplates,
    onUpdateClientFormTemplates,
    tosSignaturesEmbedUrl,
}) => {
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', content: '' });
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedCloseout, setSelectedCloseout] = useState<CloseoutRequest | null>(null);
  const [lastAutomaticBackup, setLastAutomaticBackup] = useState('');
  
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const nodeRef = useRef<HTMLDivElement>(null);
  
  const [activeTool, setActiveTool] = useState<string>('system-portal');

  const config = {
    unifiedAppsScriptUrl: emailServiceEndpoint || '',
    intakeFormEndpoint: intakeFormEndpoint || '',
    irSheetEmbedUrl: irSheetEmbedUrl || '',
    storageEndpoint: storageEndpoint || '',
    advanceDirectiveFormEndpoint: advanceDirectiveFormEndpoint || '',
    workflowInboxEmbedUrl: workflowInboxEmbedUrl || '',
    policyAgreementFormEndpoint: policyAgreementFormEndpoint || '',
    emailBccAddress: emailBccAddress || '',
    tosSignaturesEmbedUrl: tosSignaturesEmbedUrl || '',
  };
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState('');

  const [groupName, setGroupName] = useState('');
  const [editingGroup, setEditingGroup] = useState<AgentGroup | null>(null);
  const [modalTemplate, setModalTemplate] = useState<{template: ClientFormTemplate, isEditing: boolean} | null>(null);

  useEffect(() => {
    if (initialUserIdToManage) {
        const userToManage = users.find(u => u.id === initialUserIdToManage);
        if (userToManage) {
            setActiveTool('user-management');
            setSelectedUser(userToManage);
        }
    }
  }, [initialUserIdToManage, users]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, input, textarea, select')) {
      return;
    }
    isDraggingRef.current = true;
    dragStartOffset.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    document.body.style.userSelect = 'none';
    e.preventDefault();
  }, [position.x, position.y]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDraggingRef.current) {
      setPosition({
        x: e.clientX - dragStartOffset.current.x,
        y: e.clientY - dragStartOffset.current.y,
      });
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    document.body.style.userSelect = '';
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  useEffect(() => {
    const lastBackup = localStorage.getItem('lastAutoBackupDate');
    setLastAutomaticBackup(lastBackup ? new Date(lastBackup).toLocaleDateString() : 'Never');
  }, [availableBackups]);

  
  const pendingRequests = commissionRequests.filter(r => r.status === 'Pending');
  const approvedForPayoutCount = commissionRequests.filter(r => r.status === 'Approved').length;
  const pendingCloseouts = closeoutRequests.filter(r => r.status === 'Pending' && users.some(u => u.id === r.userId));


  const handleAddAnnouncementSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newAnnouncement.title.trim() && newAnnouncement.content.trim()) {
      onAddAnnouncement(newAnnouncement.title, newAnnouncement.content);
      setNewAnnouncement({ title: '', content: '' });
    }
  };

  const handleCallMeeting = () => {
    const meetingLink = 'https://meet.google.com/amp-cg-meeting';
    
    const meetingTime = new Date(Date.now() + 15 * 60 * 1000);
    onAddAnnouncement(
        "URGENT: All Hands Meeting",
        `A meeting will begin in 15 minutes (${meetingTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}).`,
        'urgent',
        meetingLink,
        'Join Meeting Now'
    );
    alert('Meeting announcement has been posted to the portal.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
        setCsvFile(e.target.files[0]);
        setUploadStatus('');
    }
  };
  
  const handleProcessCsv = () => {
      if (!csvFile) {
          setUploadStatus('Error: Please select a CSV file first.');
          return;
      }
      setUploadStatus('Processing...');

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const text = event.target?.result as string;
              const lines = text.split(/\r\n|\n/).filter(line => line.trim() !== '');
              
              const headerIndex = lines.findIndex(line => line.includes('File Status') && line.includes('Timestamp'));
              if (headerIndex === -1) {
                  throw new Error('CSV must have a header row with "File Status" and "Timestamp".');
              }
              
              const headers = lines[headerIndex].split(',').map(h => h.trim());
              const newItems: WorkflowItem[] = [];

              for (let i = headerIndex + 1; i < lines.length; i++) {
                  const values = lines[i].split(',');
                  if (values.length < headers.length) continue;

                  const row: { [key: string]: string } = {};
                  headers.forEach((header, index) => {
                      row[header] = values[index] ? values[index].trim() : '';
                  });

                  let status: WorkflowItem['status'];
                  const fileStatus = row['File Status'] || '';
                  if (fileStatus.toLowerCase().includes('complete')) {
                      status = 'Completed';
                  } else {
                      status = 'New';
                  }

                  const formData: ImportedTaskData = {
                      fileStatus: fileStatus,
                      timestamp: row['Timestamp'] || '',
                      emailAddress: row['Email Address'] || '',
                      agentRepNumber: row['Agent/Rep#'] || '',
                      locationSite: row['Location/Site'] || '',
                      commentsNotes: row['Comments/Notes'] || '',
                      attachments: row['Attachments/ Supporting Documents'] || '',
                      column8: row['Column 8'] || '',
                  };
                  
                  const newItem: Omit<WorkflowItem, 'id' | 'submissionDate' | 'status' | 'notes'> = {
                      type: 'Imported Task',
                      title: formData.commentsNotes.substring(0, 50) || 'Imported Task',
                      formData: formData,
                  };

                  let submissionDate;
                  try {
                      submissionDate = new Date(formData.timestamp).toISOString();
                  } catch (e) {
                      submissionDate = new Date().toISOString();
                  }

                  newItems.push({ 
                      id: `wf-import-${Date.now()}-${i}`,
                      submissionDate,
                      status,
                      notes: [],
                      ...(newItem as any)
                  });
              }

              onBulkUploadWorkflowItems(newItems);
              setUploadStatus(`Success: ${newItems.length} items were parsed for upload.`);
              setCsvFile(null);
              (document.getElementById('csv-upload') as HTMLInputElement).value = '';

          } catch (error) {
              setUploadStatus(`Error: ${error instanceof Error ? error.message : 'Could not parse file.'}`);
          }
      };
      reader.readAsText(csvFile);
  };
    
  const handleGroupSave = () => {
      if (!groupName.trim()) return;
      if (editingGroup) {
          onUpdateAgentGroups(agentGroups.map(g => g.id === editingGroup.id ? {...g, name: groupName.trim()} : g));
      } else {
          const newGroup: AgentGroup = {
              id: `group-${Date.now()}`,
              name: groupName.trim(),
              systemDate: currentSystemDate,
          };
          onUpdateAgentGroups([...agentGroups, newGroup]);
      }
      setGroupName('');
      setEditingGroup(null);
  };

  const handleGroupDelete = (groupId: string) => {
      if (window.confirm("Are you sure? This will unassign all agents from this group.")) {
          onUpdateAgentGroups(agentGroups.filter(g => g.id !== groupId));
          users.filter(u => u.groupId === groupId).forEach(u => onUpdateUser({...u, groupId: undefined}));
      }
  };
  
  const handleClearWorkflow = async () => {
      const password = prompt("To confirm this irreversible action, please enter your supervisor password:");
      if (password) {
          const result = await onClearAllWorkflow(password);
          alert(result.message);
      }
  };
  
  const handleToggleTemplate = (templateId: ClientFormTemplate['id']) => {
    const updatedTemplates = clientFormTemplates.map(t =>
        t.id === templateId ? { ...t, isEnabled: !t.isEnabled } : t
    );
    onUpdateClientFormTemplates(updatedTemplates);
  };

  const handleSaveTemplate = (updatedTemplate: ClientFormTemplate) => {
    onUpdateClientFormTemplates(clientFormTemplates.map(t => t.id === updatedTemplate.id ? updatedTemplate : t));
    setModalTemplate(null);
  };

  const handleDeleteTemplate = (templateId: ClientFormTemplate['id']) => {
    if (window.confirm("Are you sure you want to delete this template? This action cannot be undone.")) {
      onUpdateClientFormTemplates(clientFormTemplates.filter(t => t.id !== templateId));
    }
  };

  const [isCheckingForUpdates, setIsCheckingForUpdates] = useState(false);
  const handleCheckForUpdates = async () => {
    setIsCheckingForUpdates(true);
    await onCheckForUpdates();
    setIsCheckingForUpdates(false);
  };

  const filteredUsers = users
    .filter(u => u.id !== currentUser.id && u.role !== 'admin')
    .filter(user => 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const tools = [
        { id: 'system-portal', name: 'System & Portal', icon: '🖥️' },
        { id: 'user-management', name: 'User Management', icon: '👤' },
        { id: 'org-articles', name: 'Organizational Articles', icon: '📄' },
        { id: 'closeouts', name: 'Reports & Closeouts', icon: '📋' },
        { id: 'payouts', name: 'Payout Management', icon: '💰' },
        { id: 'group-management', name: 'Group & Area Management', icon: '👥' },
        { id: 'workflow-management', name: 'Workflow Management', icon: '📤' },
        { id: 'data-backups', name: 'Data & Backups', icon: '💾' },
        { id: 'system-config', name: 'System Configuration', icon: '⚙️' }
    ];

    const renderActiveTool = () => {
        switch(activeTool) {
            case 'system-portal':
                return (
                    <div className="space-y-4">
                        <section>
                            <h3 className="text-lg font-bold text-gray-900 border-b pb-2 mb-2">System Date Management</h3>
                            <div className="p-4 border rounded-lg bg-gray-50 text-center">
                                <p className="text-sm text-gray-900 mb-2">Current System Date</p>
                                <p className="text-2xl font-bold font-mono text-blue-600 mb-4">{new Date(currentSystemDate).toLocaleDateString()}</p>
                                <button onClick={onAttemptAdvancement} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 text-sm">Advance to Next Day</button>
                                <button onClick={onToggleDayAdvancementSummary} className="mt-2 text-xs text-gray-800 hover:underline">View History</button>
                            </div>
                        </section>
                        <section>
                            <h3 className="text-lg font-bold text-gray-900 border-b pb-2 mb-2">Portal Settings & Announcements</h3>
                            <div className="p-4 border rounded-lg bg-gray-50 mb-6 text-center">
                                <h4 className="text-md font-semibold text-gray-900 mb-2">Portal Status</h4>
                                {isPortalLocked ? (
                                    <button onClick={onUnlock} className="py-3 px-6 rounded-lg font-bold text-white bg-green-600 hover:bg-green-700">Unlock Portal</button>
                                ) : (
                                    <button onClick={onLock} className="py-2 px-6 rounded-lg font-bold text-white bg-red-600 hover:bg-red-700">Lock Portal</button>
                                )}
                                <button onClick={handleCallMeeting} className="mt-4 py-2 px-6 rounded-lg font-bold text-white bg-red-600 hover:bg-red-700">Call Meeting</button>
                            </div>
                            <div>
                                <h4 className="text-md font-semibold text-gray-900 mb-2">Manage Announcements</h4>
                                <form onSubmit={handleAddAnnouncementSubmit} className="flex flex-col gap-3 mb-4">
                                    <input type="text" placeholder="Title" value={newAnnouncement.title} onChange={e => setNewAnnouncement(p => ({ ...p, title: e.target.value }))} className="w-full px-4 py-2 border rounded-lg" required />
                                    <textarea placeholder="Content" value={newAnnouncement.content} onChange={e => setNewAnnouncement(p => ({ ...p, content: e.target.value }))} className="w-full px-4 py-2 border rounded-lg resize-none" rows={3} required />
                                    <button type="submit" className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Post</button>
                                </form>
                                <div className="space-y-2 max-h-40 overflow-y-auto p-1">
                                    {announcements.map(ann => (
                                      <div key={ann.id} className="p-2 bg-gray-100 rounded-lg flex justify-between items-start">
                                        <div><p className="font-semibold text-gray-900 text-sm">{ann.title}</p><p className="text-xs text-gray-800 mt-1">{ann.content}</p></div>
                                        <button onClick={() => onDeleteAnnouncement(ann.id)} className="text-red-500 hover:text-red-700 font-bold ml-2 flex-shrink-0">&times;</button>
                                      </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    </div>
                );
            case 'user-management':
                return (
                    <div>
                        <div className="border rounded-lg bg-gray-50 mb-6 p-4">
                            <h3 className="text-md font-semibold text-gray-900 mb-2">Recruitment</h3>
                            <button onClick={onInviteAgent} className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl shadow-lg hover:bg-blue-700 transition-colors duration-300">
                                Invite New Agent by Email
                            </button>
                        </div>
                        <div className="border rounded-lg bg-gray-50 p-4">
                            <h3 className="text-md font-semibold text-gray-900 mb-2">Manage Existing Agents</h3>
                            <input type="text" placeholder="Search by name, ID, or username..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4" />
                            <div className="space-y-2 max-h-60 overflow-y-auto p-1">
                                {filteredUsers.length > 0 ? filteredUsers.map(user => (
                                    <div key={user.id} className="w-full text-left p-3 bg-white rounded-lg border flex justify-between items-center hover:bg-blue-50 hover:border-blue-400">
                                        <div onClick={() => setSelectedUser(user)} className="flex-grow cursor-pointer">
                                            <p className="font-semibold text-gray-900">{user.name} ({user.empId})</p>
                                            <p className="text-sm text-gray-800">Username: {user.username}</p>
                                        </div>
                                        <div className="flex gap-2 flex-shrink-0 ml-4">
                                            <button onClick={(e) => { e.stopPropagation(); onResetPassword(user); }} className="py-1 px-3 rounded-md bg-yellow-500 hover:bg-yellow-600 text-black text-xs font-bold">Reset Pwd</button>
                                            <button onClick={(e) => { e.stopPropagation(); if(window.confirm(`Are you sure you want to delete user ${user.name}?`)) onDeleteUser(user.id); }} className="py-1 px-3 rounded-md bg-red-500 hover:bg-red-600 text-white text-xs font-bold">&times;</button>
                                        </div>
                                    </div>
                                )) : <p className="text-center text-gray-800 p-4">No agents match your search.</p>}
                            </div>
                        </div>
                    </div>
                );
            case 'closeouts':
                return (
                    <div className="space-y-2 max-h-[calc(100vh-20rem)] overflow-y-auto p-2 border rounded-lg bg-gray-50">
                        <h3 className="text-center font-semibold mb-2 text-gray-900">Pending Weekly Reports ({pendingCloseouts.length})</h3>
                        {pendingCloseouts.length > 0 ? pendingCloseouts.map(req => (
                            <div key={req.id} className="p-3 bg-white rounded-lg border flex justify-between items-center">
                                <div>
                                    <p className="font-semibold text-gray-900">{req.agentName}</p>
                                    <p className="text-xs text-gray-800">Submitted: {new Date(req.requestDate).toLocaleDateString()}</p>
                                </div>
                                <button onClick={() => setSelectedCloseout(req)} className="py-1 px-3 rounded-md bg-green-500 hover:bg-green-600 text-white text-xs font-bold">Review</button>
                            </div>
                        )) : <p className="text-center text-gray-800 p-4">No pending reports.</p>}
                    </div>
                );
            case 'payouts':
                 return (
                    <div className="space-y-4">
                        <div className="p-4 border rounded-lg bg-gray-50 text-center">
                            <p className="text-sm text-gray-900 mb-2">Last Payout Run: {lastPayoutRunDate ? new Date(lastPayoutRunDate).toLocaleDateString() : 'None yet'}</p>
                            <h4 className="text-lg font-semibold text-gray-900 mb-2">Approved for Payout: <span className="text-blue-600 font-bold">{approvedForPayoutCount} requests</span></h4>
                            <p className="text-sm text-gray-800 mb-4">Run the payout report to finalize payments and reset agent totals.</p>
                            <button onClick={onRunPayoutReport} disabled={approvedForPayoutCount === 0} className="py-3 px-6 rounded-lg font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed">
                                Run Payout Report
                            </button>
                        </div>
                        <div className="space-y-2 max-h-[calc(100vh-20rem)] overflow-y-auto p-2 border rounded-lg bg-gray-50">
                            <h3 className="text-center font-semibold mb-2 text-gray-900">Pending Commission Requests ({pendingRequests.length})</h3>
                            {pendingRequests.length > 0 ? pendingRequests.map(req => (
                                <div key={req.id} className="p-3 bg-white rounded-lg border">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-semibold text-gray-900">{req.agentName}</p>
                                            <p className="text-xs text-gray-800">Client: {req.clientName} | Service Date: {req.serviceDate}</p>
                                            <p className="text-sm text-gray-800 mt-1 truncate" title={req.item}>{req.item}</p>
                                        </div>
                                        <p className="font-bold text-green-600 text-lg flex-shrink-0 ml-2">${req.amount.toFixed(2)}</p>
                                    </div>
                                    <div className="text-right mt-2 flex justify-end gap-2">
                                        <button onClick={() => onUpdateRequestStatus(req.id, 'Approved')} className="py-1 px-3 rounded-md bg-green-500 hover:bg-green-600 text-white text-xs font-bold">Approve</button>
                                        <button onClick={() => onUpdateRequestStatus(req.id, 'Rejected')} className="py-1 px-3 rounded-md bg-red-500 hover:bg-red-600 text-white text-xs font-bold">Reject</button>
                                    </div>
                                </div>
                            )) : <p className="text-center text-gray-800 p-4">No pending requests.</p>}
                        </div>
                    </div>
                );
            case 'group-management':
                return (
                    <div className="space-y-4">
                        <div className="flex gap-2">
                            <input type="text" value={groupName} onChange={e => setGroupName(e.target.value)} placeholder={editingGroup ? "Rename group..." : "New group name..."} className="flex-1 p-2 border rounded-md" />
                            <button onClick={handleGroupSave} className="py-2 px-4 bg-blue-600 text-white rounded-md font-semibold">{editingGroup ? 'Save' : 'Add'}</button>
                            {editingGroup && <button onClick={() => { setEditingGroup(null); setGroupName('')}} className="py-2 px-4 bg-gray-200 rounded-md">Cancel</button>}
                        </div>
                        <div className="space-y-2 max-h-96 overflow-y-auto border rounded-lg p-2 bg-gray-50">
                            {agentGroups.map(group => (
                                <div key={group.id} className="p-2 bg-white rounded-md border flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold text-gray-900">{group.name}</p>
                                        <p className="text-xs text-gray-800">System Date: <span className="font-mono">{group.systemDate}</span></p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => onAdvanceGroupDate(group.id)} className="text-xs py-1 px-2 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200">Advance Day</button>
                                        <button onClick={() => { setEditingGroup(group); setGroupName(group.name); }} className="text-xs py-1 px-2 bg-yellow-100 text-yellow-700 rounded-md hover:bg-yellow-200">Edit</button>
                                        <button onClick={() => handleGroupDelete(group.id)} className="text-xs py-1 px-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200">Delete</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'workflow-management':
                return (
                     <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
                        <div className="text-center">
                            <h3 className="text-md font-semibold text-gray-900">Email Document Retrieval</h3>
                            <p className="text-sm text-gray-800 mt-1">
                                Documents sent to <strong className="font-mono">docs@ampcgllp.online</strong> can be retrieved by using the "Check for New Document Submissions" button. New items will appear in the Email Client.
                            </p>
                            <button
                                onClick={handleCheckForUpdates}
                                disabled={isCheckingForUpdates}
                                className="w-full py-2 px-4 mt-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-400 flex items-center justify-center gap-2"
                            >
                                {isCheckingForUpdates ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Checking...
                                    </>
                                ) : (
                                    'Check for New Document Submissions'
                                )}
                            </button>
                        </div>
                        <div className="pt-4 border-t">
                            <h3 className="text-md font-semibold text-gray-900">Bulk Workflow Upload</h3>
                            <div>
                                <label htmlFor="csv-upload" className="block text-sm font-medium text-gray-900">Upload CSV File</label>
                                <input type="file" id="csv-upload" accept=".csv" onChange={handleFileChange} className="mt-1 block w-full text-sm text-gray-800 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                            </div>
                            <button onClick={handleProcessCsv} disabled={!csvFile} className="w-full mt-2 py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-400">
                                Process CSV Upload
                            </button>
                            {uploadStatus && <p className={`text-sm text-center font-semibold ${uploadStatus.startsWith('Error') ? 'text-red-600' : 'text-green-600'}`}>{uploadStatus}</p>}
                            <div className="text-xs text-gray-800 border-t pt-2 mt-2">
                                <p className="font-semibold">CSV Format Instructions:</p>
                                <ul className="list-disc list-inside font-mono text-xs">
                                    <li>File Status, Timestamp, Email Address, Agent/Rep#, Location/Site, Comments/Notes</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                );
            case 'data-backups':
                return (
                    <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
                        <div className="text-center">
                          <p className="text-sm text-gray-900">Last auto backup: {lastAutomaticBackup}</p>
                          <p className="text-sm text-gray-900">Last manual download: {lastBackupDate ? new Date(lastBackupDate).toLocaleString() : 'Never'}</p>
                           <div className="flex justify-center gap-2 mt-2">
                                <button onClick={onRunBackup} className="py-2 px-4 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 text-sm">Download Backup</button>
                                <button onClick={onToggleSystemLog} className="py-2 px-4 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 text-sm">View System Log Details</button>
                           </div>
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900 text-center mb-2">Available Daily Backups</h3>
                            <div className="space-y-2 max-h-40 overflow-y-auto p-1 border rounded-md bg-white">
                                {availableBackups.length > 0 ? availableBackups.map(key => (
                                    <div key={key} className="p-2 border-b flex justify-between items-center text-sm">
                                        <span className="text-gray-800">Backup from {key.split('_')[1]}</span>
                                        <button onClick={() => onRestoreBackup(key)} className="py-1 px-3 rounded-md bg-yellow-500 hover:bg-yellow-600 text-white text-xs font-bold">Restore</button>
                                    </div>
                                )) : <p className="text-center text-gray-800 p-4 text-sm">No backups found.</p>}
                            </div>
                        </div>
                        <div className="text-center mt-4 pt-4 border-t">
                            <h3 className="font-semibold text-gray-900 text-center mb-2">Clear All Workflow Items</h3>
                            <button
                                onClick={handleClearWorkflow}
                                className="py-2 px-4 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 text-sm shadow-md transition-transform transform hover:scale-105"
                            >
                                Clear ALL Workflow Items
                            </button>
                            <p className="text-xs text-gray-800 mt-1">Requires password. Backs up, emails, and then deletes all current workflow items.</p>
                        </div>
                    </div>
                );

            case 'org-articles':
                const orgFiles = managedFiles.filter(f => f.parentId === 'org-articles');
                return (
                    <div className="p-4 border rounded-lg bg-gray-50 space-y-6 animate-fade-in-fast">
                        <div className="flex justify-between items-center border-b pb-2">
                            <h3 className="text-lg font-bold text-gray-900">Organizational Articles</h3>
                            <label className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg cursor-pointer font-semibold shadow-sm transition-colors text-sm">
                                Upload Article
                                <input type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    const reader = new FileReader();
                                    reader.onload = (evt) => {
                                        const base64 = evt.target?.result as string;
                                        if (onFilesChange) {
                                            onFilesChange([...managedFiles, {
                                                id: `org-art-${Date.now()}`,
                                                name: file.name,
                                                type: file.type,
                                                size: file.size,
                                                content: base64,
                                                parentId: 'org-articles',
                                                isPublic: true
                                            }]);
                                        }
                                    };
                                    reader.readAsDataURL(file);
                                }} />
                            </label>
                        </div>
                        <div className="space-y-4">
                            {orgFiles.length === 0 ? (
                                <p className="text-gray-500 italic text-center py-8 bg-white rounded-lg border">No organizational articles available.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {orgFiles.map(file => (
                                        <div key={file.id} className="p-4 border rounded-lg bg-white shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                                            <div className="flex items-center gap-3">
                                                <div className="text-3xl text-blue-500">📄</div>
                                                <div className="overflow-hidden">
                                                    <p className="font-bold text-gray-900 truncate" title={file.name}>{file.name}</p>
                                                    <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <a href={file.content} download={file.name} className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                                </a>
                                                <button onClick={() => {
                                                    if(confirm('Are you sure you want to delete this article?')) {
                                                        if (onFilesChange) {
                                                            onFilesChange(managedFiles.filter(f => f.id !== file.id));
                                                        }
                                                    }
                                                }} className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                );

            case 'system-config':
                return (
                    <div className="p-4 border rounded-lg bg-gray-50 space-y-6 animate-fade-in-fast">
                        <h3 className="text-lg font-bold text-gray-900 -mb-2">System Configuration (Read-Only)</h3>
                
                        <div className="p-4 border rounded-md bg-white">
                            <h4 className="text-md font-semibold text-gray-800 mb-2">Main Backend Endpoint</h4>
                            <p className="text-xs text-gray-600 mb-2">
                                This is the <strong>Web App URL</strong> from the unified Google Apps Script. It powers email sending, lead/report logging, and other backend tasks.
                            </p>
                            <input 
                                value={config.unifiedAppsScriptUrl} 
                                className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" 
                                title="Unified Google Apps Script URL" 
                                disabled
                            />
                        </div>
                
                        <div className="p-4 border rounded-md bg-white">
                            <h4 className="text-md font-semibold text-gray-800 mb-2">External Client-Facing Form URLs</h4>
                            <p className="text-xs text-gray-600 mb-2">
                                Links to publicly accessible forms for clients.
                            </p>
                            <div className="space-y-2">
                                <input value={config.intakeFormEndpoint} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="Client Intake Form Link" disabled />
                                <input value={config.advanceDirectiveFormEndpoint} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="Advance Directive Form Link" disabled />
                                <input value={config.policyAgreementFormEndpoint} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="Policy Agreement Form Link" disabled />
                            </div>
                        </div>
                
                        <div className="p-4 border rounded-md bg-white">
                            <h4 className="text-md font-semibold text-gray-800 mb-2">Embedded Content URLs</h4>
                            <p className="text-xs text-gray-600 mb-2">
                                Embed URLs for viewing Google Sheets or other content within the portal.
                            </p>
                            <div className="space-y-2">
                                <input value={config.irSheetEmbedUrl} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="IR Report Viewer Embed URL" disabled />
                                <input value={config.workflowInboxEmbedUrl} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="Workflow Inbox Embed URL" disabled />
                                <input value={config.tosSignaturesEmbedUrl} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="TOS Signatures Embed URL" disabled />
                            </div>
                        </div>
                        
                        <div className="p-4 border rounded-md bg-white">
                            <h4 className="text-md font-semibold text-gray-800 mb-2">Other Configuration</h4>
                            <div className="space-y-2">
                                <input value={config.emailBccAddress} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="Email BCC Address (for logging)" disabled />
                                <input value={config.storageEndpoint} className="w-full p-2 border bg-gray-100 text-gray-500 cursor-not-allowed" title="System Storage Location" disabled />
                            </div>
                        </div>
                                                
                         <div className="pt-4 border-t">
                            <h3 className="text-md font-semibold text-gray-900 mb-2">Manage Client Form Templates</h3>
                            <div className="space-y-2">
                                {clientFormTemplates.map(template => (
                                    <div key={template.id} className="flex items-center justify-between p-2 bg-white border rounded">
                                        <span className="text-sm font-medium text-gray-800 truncate pr-2">{template.name}</span>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <button onClick={() => setModalTemplate({ template, isEditing: false })} className="text-xs font-semibold text-blue-600 hover:underline">View</button>
                                            <button onClick={() => setModalTemplate({ template, isEditing: true })} className="text-xs font-semibold text-blue-600 hover:underline">Edit</button>
                                            <button onClick={() => handleDeleteTemplate(template.id)} className="text-xs font-semibold text-red-600 hover:underline">Delete</button>
                                            <button onClick={() => handleToggleTemplate(template.id)} className={`px-3 py-1 text-xs font-bold rounded-full ${template.isEnabled ? 'bg-green-200 text-green-800' : 'bg-gray-200 text-gray-700'}`}>
                                                {template.isEnabled ? 'Enabled' : 'Disabled'}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <>
        <div 
            ref={nodeRef}
            className="fixed top-1/2 left-1/2 bg-white rounded-xl shadow-2xl w-full max-w-6xl border-t-8 border-blue-600 max-h-[90vh] flex flex-col z-[1002]"
            style={{ transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))` }}
        >
            <header 
                className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0 cursor-move"
                onMouseDown={handleMouseDown}
            >
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-gray-900">Supervisor Panel</h1>
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>

            <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-3">
                <aside className="lg:col-span-1 border-r p-4 space-y-2 bg-gray-50 overflow-y-auto">
                    {tools.map(tool => (
                        <button
                            key={tool.id}
                            onClick={() => setActiveTool(tool.id)}
                            className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${activeTool === tool.id ? 'bg-blue-600 text-white' : 'hover:bg-gray-200'}`}
                        >
                            <span className="text-2xl">{tool.icon}</span>
                            <span className="font-semibold">{tool.name}</span>
                        </button>
                    ))}
                </aside>
                <main className="lg:col-span-2 p-6 overflow-y-auto">
                    {renderActiveTool()}
                </main>
            </div>
        </div>
        {selectedUser && (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1003]" onClick={() => setSelectedUser(null)}>
                <div onClick={(e) => e.stopPropagation()}>
                    <ManageUserProfileModal
                        user={selectedUser}
                        supervisor={currentUser}
                        onClose={() => setSelectedUser(null)}
                        onUpdateUser={(updatedUser) => {
                            onUpdateUser(updatedUser);
                            setSelectedUser(updatedUser);
                        }}
                        agentGroups={agentGroups}
                    />
                </div>
            </div>
        )}
        {selectedCloseout && (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1003]" onClick={() => setSelectedCloseout(null)}>
                <div onClick={(e) => e.stopPropagation()}>
                    <SupervisorCloseoutReviewModal
                        request={selectedCloseout}
                        onClose={() => setSelectedCloseout(null)}
                        onApprove={(supervisorNotes, supervisorInitials) => {
                            onReviewCloseout({
                                ...selectedCloseout,
                                status: 'Completed',
                                supervisorNotes,
                                supervisorInitials,
                                completionDate: new Date().toISOString(),
                            });
                            setSelectedCloseout(null);
                        }}
                    />
                </div>
            </div>
        )}
        {modalTemplate && (
            <ClientFormTemplateEditorModal
                template={modalTemplate.template}
                isEditing={modalTemplate.isEditing}
                onClose={() => setModalTemplate(null)}
                onSave={handleSaveTemplate}
            />
        )}
        </>
      );
};

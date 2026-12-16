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
  onOpenSheetsManager?: () => void;
}

export const SupervisorFunctions: React.FC<SupervisorFunctionsProps> = ({ 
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
    onOpenSheetsManager,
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

  const [config, setConfig] = useState({
    unifiedAppsScriptUrl: emailServiceEndpoint || '',
    intakeFormEndpoint: intakeFormEndpoint || '',
    irSheetEmbedUrl: irSheetEmbedUrl || '',
    storageEndpoint: storageEndpoint || '',
    advanceDirectiveFormEndpoint: advanceDirectiveFormEndpoint || '',
    workflowInboxEmbedUrl: workflowInboxEmbedUrl || '',
    policyAgreementFormEndpoint: policyAgreementFormEndpoint || '',
    emailBccAddress: emailBccAddress || '',
    tosSignaturesEmbedUrl: tosSignaturesEmbedUrl || '',
  });
  const [configMessage, setConfigMessage] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState('');

  const [groupName, setGroupName] = useState('');
  const [editingGroup, setEditingGroup] = useState<AgentGroup | null>(null);
  const [modalTemplate, setModalTemplate] = useState<{template: ClientFormTemplate, isEditing: boolean} | null>(null);

  // Email Delivery Logs State for helpdesk@myampcg.online
  const [deliveryLogs, setDeliveryLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'ALL' | 'SUCCESS' | 'FAILED' | 'SIMULATED'>('ALL');
  const [logDirectionFilter, setLogDirectionFilter] = useState<'ALL' | 'OUTBOUND' | 'INBOUND'>('ALL');
  const [selectedLogModal, setSelectedLogModal] = useState<any | null>(null);

  const [testDiagnosticResult, setTestDiagnosticResult] = useState<any | null>(null);
  const [isTestingConn, setIsTestingConn] = useState(false);

  const [testEmailTo, setTestEmailTo] = useState('helpdesk@myampcg.online');
  const [testEmailSubject, setTestEmailSubject] = useState('System Delivery Audit Diagnostic - helpdesk@myampcg.online');
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [testEmailStatusMsg, setTestEmailStatusMsg] = useState('');

  const loadEmailLogs = useCallback(async () => {
    setIsLoadingLogs(true);
    try {
      const params = new URLSearchParams();
      if (logStatusFilter !== 'ALL') params.append('status', logStatusFilter);
      if (logDirectionFilter !== 'ALL') params.append('direction', logDirectionFilter);
      if (logSearch) params.append('search', logSearch);

      const res = await fetch(`/api/email/delivery-logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.logs) {
          setDeliveryLogs(data.logs);
        }
      }
    } catch (err) {
      console.error('Failed to load email logs:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  }, [logStatusFilter, logDirectionFilter, logSearch]);

  useEffect(() => {
    if (activeTool === 'email-logs') {
      loadEmailLogs();
    }
  }, [activeTool, loadEmailLogs]);

  const handleRunDiagnostic = async () => {
    setIsTestingConn(true);
    setTestDiagnosticResult(null);
    try {
      const res = await fetch('/api/email/test-connection', { method: 'POST' });
      const data = await res.json();
      setTestDiagnosticResult(data);
      loadEmailLogs();
    } catch (err: any) {
      setTestDiagnosticResult({ success: false, status: 'ERROR', error: err.message });
    } finally {
      setIsTestingConn(false);
    }
  };

  const handleSendTestAuditEmail = async () => {
    if (!testEmailTo) return;
    setIsSendingTestEmail(true);
    setTestEmailStatusMsg('Transmitting test email via helpdesk@myampcg.online...');
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: testEmailTo,
          subject: testEmailSubject,
          text: `Diagnostic audit transmission generated by Supervisor Panel for account helpdesk@myampcg.online at ${new Date().toLocaleString()}.\n\nServer: mail.spacemail.com (Port 465 / 993)\nAccount: helpdesk@myampcg.online`,
          html: `<div style="font-family:sans-serif;padding:20px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;">
            <h2 style="color:#0f172a;margin-top:0;">Helpdesk Email Audit Transmission</h2>
            <p style="color:#334155;">This is an automated delivery diagnostic test for <strong>helpdesk@myampcg.online</strong>.</p>
            <ul style="font-family:monospace;font-size:13px;color:#0f766e;">
              <li>Account: helpdesk@myampcg.online</li>
              <li>Outgoing Host: mail.spacemail.com (465 SSL)</li>
              <li>Timestamp: ${new Date().toISOString()}</li>
            </ul>
          </div>`
        })
      });
      const data = await res.json();
      if (data.success) {
        setTestEmailStatusMsg(`✅ Test email dispatched successfully! ${data.isSimulated ? '(Simulated Mode)' : ''}`);
      } else {
        setTestEmailStatusMsg(`❌ Failed: ${data.error || data.details || 'Unknown error'}`);
      }
      loadEmailLogs();
    } catch (err: any) {
      setTestEmailStatusMsg(`❌ Transmission failed: ${err.message}`);
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  const handleClearLogs = async () => {
    if (window.confirm("Are you sure you want to clear all delivery logs for helpdesk@myampcg.online?")) {
      await fetch('/api/email/clear-logs', { method: 'POST' });
      setDeliveryLogs([]);
    }
  };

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

  const handleConfigChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setConfig(prev => ({...prev, [e.target.name]: e.target.value}));
  }

  const handleConfigSave = () => {
    onUpdateSystemConfig({
      intakeFormEndpoint: config.intakeFormEndpoint,
      irSheetEmbedUrl: config.irSheetEmbedUrl,
      storageEndpoint: config.storageEndpoint,
      advanceDirectiveFormEndpoint: config.advanceDirectiveFormEndpoint,
      workflowInboxEmbedUrl: config.workflowInboxEmbedUrl,
      policyAgreementFormEndpoint: config.policyAgreementFormEndpoint,
      emailBccAddress: config.emailBccAddress,
      emailServiceEndpoint: config.unifiedAppsScriptUrl,
      sheetsServiceEndpoint: config.unifiedAppsScriptUrl,
      tosSignaturesEmbedUrl: config.tosSignaturesEmbedUrl,
    });
    setConfigMessage('System configuration saved successfully!');
    setTimeout(() => setConfigMessage(''), 3000);
  };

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
        { id: 'closeouts', name: 'Reports & Closeouts', icon: '📋' },
        { id: 'payouts', name: 'Payout Management', icon: '💰' },
        { id: 'group-management', name: 'Group & Area Management', icon: '👥' },
        { id: 'workflow-management', name: 'Workflow Management', icon: '📤' },
        { id: 'data-backups', name: 'Data & Backups', icon: '💾' },
        { id: 'system-config', name: 'System Configuration', icon: '⚙️' },
        { id: 'email-logs', name: 'Email Delivery Logs', icon: '📬' }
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
                                            <button onClick={(e) => { e.stopPropagation(); onResetPassword(user); }} className="py-1 px-3 rounded-md bg-yellow-500 hover:bg-yellow-600 text-white text-xs font-bold">Reset Pwd</button>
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
                                Documents sent to <strong className="font-mono">helpdesk@myampcg.online</strong> can be retrieved by using the "Check for New Document Submissions" button. New items will appear in the Email Client.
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
                           <div className="flex flex-wrap justify-center gap-2 mt-2">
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
            case 'system-config':
                return (
                    <div className="p-4 border rounded-lg bg-gray-50 space-y-6 animate-fade-in-fast">
                        <h3 className="text-lg font-bold text-gray-900 -mb-2">System Configuration (Server-Managed)</h3>
                
                        <div className="p-4 border border-slate-200 rounded-md bg-white space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <h4 className="text-md font-semibold text-slate-900">Backend &amp; Endpoint Settings Locked</h4>
                                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-slate-900 text-white rounded">Read-Only</span>
                            </div>
                            <p className="text-xs text-slate-600">
                                Frontend endpoint and spreadsheet configuration changes are disabled. Email gateway credentials, Google Sheets bindings, and portal endpoints are managed securely on the server environment.
                            </p>
                        </div>

                        {/* Duplicate System Functions Matrix */}
                        <div className="p-4 border rounded-md bg-white shadow-sm space-y-3">
                            <div className="flex items-center justify-between border-b pb-2">
                                <div>
                                    <h4 className="text-md font-bold text-gray-900 flex items-center gap-2">
                                        <span>🔄</span>
                                        <span>Duplicate &amp; Parallel System Functions Matrix</span>
                                    </h4>
                                    <p className="text-xs text-gray-500">
                                        Overview of redundant and duplicate system actions, alternative workflows, and operational entrypoints across the portal.
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-[11px] font-bold rounded-full">
                                    System Audit
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div className="p-3 bg-slate-50 border rounded-lg space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-800">1. Email Client vs. Quick Compose Modal</span>
                                        <span className="text-[10px] bg-indigo-100 text-indigo-700 font-semibold px-2 py-0.5 rounded">Duplicate UI</span>
                                    </div>
                                    <p className="text-gray-600 text-[11px]">
                                        <strong>Full Email Client:</strong> Complete Inbox, System Updates, and Sent folder navigation.<br/>
                                        <strong>Quick Compose Modal:</strong> Standalone pop-up overlay for direct dispatch with Subject: <em>Compliance</em>.
                                    </p>
                                    <div className="flex gap-2 pt-1">
                                        <button onClick={() => onToggleSystemLog && (window as any).handleAction?.('toggleEmailClient')} className="px-2.5 py-1 bg-indigo-600 text-white rounded text-[10px] font-bold hover:bg-indigo-700">Open Email Client</button>
                                        <button onClick={() => onToggleSystemLog && (window as any).handleAction?.('toggleComposeEmail')} className="px-2.5 py-1 bg-slate-700 text-white rounded text-[10px] font-bold hover:bg-slate-800">Quick Compose</button>
                                    </div>
                                </div>

                                <div className="p-3 bg-slate-50 border rounded-lg space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-800">2. Mailbox Auto-Refresh &amp; Background Poller</span>
                                        <span className="text-[10px] bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded">Sync Daemon</span>
                                    </div>
                                    <p className="text-gray-600 text-[11px]">
                                        <strong>Manual Refresh Button:</strong> On-demand trigger fetching latest incoming mail.<br/>
                                        <strong>Auto-Refresh Loop:</strong> Background daemon polling incoming mail and routing system alerts to System Updates.
                                    </p>
                                    <div className="flex gap-2 pt-1">
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                            Auto-Sync Active (15s)
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3 bg-slate-50 border rounded-lg space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-800">3. Embedded Web Browser vs. New Window Launcher</span>
                                        <span className="text-[10px] bg-sky-100 text-sky-700 font-semibold px-2 py-0.5 rounded">Browser Engine</span>
                                    </div>
                                    <p className="text-gray-600 text-[11px]">
                                        <strong>Modal WebBrowser:</strong> Interactive iframe tool running in-app.<br/>
                                        <strong>External Tab Launcher:</strong> Native browser fallback launching external websites directly.
                                    </p>
                                    <div className="flex gap-2 pt-1">
                                        <button onClick={() => (window as any).handleAction?.('toggleWebBrowser', { url: 'https://www.ampcgllp.com' })} className="px-2.5 py-1 bg-sky-600 text-white rounded text-[10px] font-bold hover:bg-sky-700">Launch In-App Browser</button>
                                        <button onClick={() => window.open('https://www.ampcgllp.com', '_blank')} className="px-2.5 py-1 bg-slate-700 text-white rounded text-[10px] font-bold hover:bg-slate-800">Open External Tab</button>
                                    </div>
                                </div>

                                <div className="p-3 bg-slate-50 border rounded-lg space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-800">4. Verification Portals &amp; Document Forms</span>
                                        <span className="text-[10px] bg-purple-100 text-purple-700 font-semibold px-2 py-0.5 rounded">Duplicate Forms</span>
                                    </div>
                                    <p className="text-gray-600 text-[11px]">
                                        <strong>Client Forms Manager:</strong> Custom intake templates sent to recipient <em>helpdesk@myampcg.online</em>.<br/>
                                        <strong>Proof of Agency Modal:</strong> Dedicated vendor presentation and proof document collector.
                                    </p>
                                    <div className="flex gap-2 pt-1">
                                        <button onClick={() => (window as any).handleAction?.('toggleClientForms')} className="px-2.5 py-1 bg-purple-600 text-white rounded text-[10px] font-bold hover:bg-purple-700">Client Forms Manager</button>
                                        <button onClick={() => (window as any).handleAction?.('toggleAgencyProof')} className="px-2.5 py-1 bg-slate-700 text-white rounded text-[10px] font-bold hover:bg-slate-800">Proof of Agency Modal</button>
                                    </div>
                                </div>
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
            case 'email-logs': {
              const totalLogs = deliveryLogs.length;
              const successCount = deliveryLogs.filter(l => l.status === 'SUCCESS').length;
              const failedCount = deliveryLogs.filter(l => l.status === 'FAILED').length;
              const simulatedCount = deliveryLogs.filter(l => l.status === 'SIMULATED').length;

              return (
                <div className="space-y-5">
                  {/* Target Account & Server Banner */}
                  <div className="bg-slate-900 text-white rounded-xl p-5 shadow-md border border-slate-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">📬</span>
                          <h3 className="text-xl font-bold text-white tracking-wide">
                            Email Delivery Logs & Diagnostic Center
                          </h3>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Real-time delivery status, SMTP/IMAP protocol audits, and error troubleshooting for <span className="text-emerald-400 font-bold font-mono">helpdesk@myampcg.online</span>.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleRunDiagnostic}
                          disabled={isTestingConn}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow"
                        >
                          <span className={isTestingConn ? 'animate-spin' : ''}>⚡</span>
                          <span>{isTestingConn ? 'Testing Handshake...' : 'Run Connection Test'}</span>
                        </button>
                        <button
                          onClick={loadEmailLogs}
                          disabled={isLoadingLogs}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg transition-all border border-slate-700 flex items-center gap-1.5"
                        >
                          <span className={isLoadingLogs ? 'animate-spin' : ''}>🔄</span>
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    {/* Server Configuration Specs */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                      <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800/80 space-y-1">
                        <div className="text-emerald-400 font-bold uppercase text-[10px] tracking-wider">Mailbox Account</div>
                        <div className="text-white font-bold truncate">helpdesk@myampcg.online</div>
                        <div className="text-slate-400 text-[11px]">Primary Operational Gateway</div>
                      </div>
                      <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800/80 space-y-1">
                        <div className="text-sky-400 font-bold uppercase text-[10px] tracking-wider">Outgoing SMTP Server</div>
                        <div className="text-slate-200">Host: <span className="text-white font-bold">mail.spacemail.com</span></div>
                        <div className="text-slate-400 text-[11px]">Port 465 / 587 (SSL) | Auth: Enabled</div>
                      </div>
                      <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800/80 space-y-1">
                        <div className="text-indigo-400 font-bold uppercase text-[10px] tracking-wider">Incoming IMAP & POP3</div>
                        <div className="text-slate-200">Host: <span className="text-white font-bold">mail.spacemail.com</span></div>
                        <div className="text-slate-400 text-[11px]">IMAP 993 (SSL) | POP3 995 (SSL Fallback)</div>
                      </div>
                    </div>

                    {/* Diagnostic Test Output Banner */}
                    {testDiagnosticResult && (
                      <div className={`p-3 rounded-lg text-xs font-mono border ${testDiagnosticResult.success ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200' : 'bg-rose-950/80 border-rose-500/50 text-rose-200'}`}>
                        <div className="flex items-center justify-between font-bold mb-1">
                          <span>Diagnostic Result: {testDiagnosticResult.status}</span>
                          <span className="text-[10px] opacity-75">{testDiagnosticResult.durationMs ? `${testDiagnosticResult.durationMs}ms` : ''}</span>
                        </div>
                        <p>{testDiagnosticResult.message || testDiagnosticResult.error}</p>
                      </div>
                    )}
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 bg-white border rounded-xl shadow-sm space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Total Attempts</p>
                      <p className="text-2xl font-extrabold text-gray-900">{totalLogs}</p>
                    </div>
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl shadow-sm space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Successful (250 OK)</p>
                      <p className="text-2xl font-extrabold text-emerald-700">{successCount}</p>
                    </div>
                    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl shadow-sm space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Failed / Errors</p>
                      <p className="text-2xl font-extrabold text-rose-700">{failedCount}</p>
                    </div>
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl shadow-sm space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Simulated / Fallback</p>
                      <p className="text-2xl font-extrabold text-amber-700">{simulatedCount}</p>
                    </div>
                  </div>

                  {/* Test Email Dispatch Tool */}
                  <div className="p-4 bg-gray-50 border rounded-xl space-y-3">
                    <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <span>✉️</span>
                      <span>Dispatch Test Audit Email</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="email"
                        value={testEmailTo}
                        onChange={e => setTestEmailTo(e.target.value)}
                        placeholder="Recipient Email (e.g. helpdesk@myampcg.online)"
                        className="px-3 py-1.5 text-xs border rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        value={testEmailSubject}
                        onChange={e => setTestEmailSubject(e.target.value)}
                        placeholder="Subject"
                        className="px-3 py-1.5 text-xs border rounded-lg bg-white"
                      />
                      <button
                        onClick={handleSendTestAuditEmail}
                        disabled={isSendingTestEmail || !testEmailTo}
                        className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold text-xs rounded-lg transition-colors shadow"
                      >
                        {isSendingTestEmail ? 'Sending...' : 'Transmit Test Email'}
                      </button>
                    </div>
                    {testEmailStatusMsg && (
                      <p className="text-xs font-semibold text-slate-700 bg-white p-2 border rounded">
                        {testEmailStatusMsg}
                      </p>
                    )}
                  </div>

                  {/* Filter & Toolbar */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 border rounded-xl shadow-sm">
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={logSearch}
                        onChange={e => setLogSearch(e.target.value)}
                        placeholder="Search logs by email, subject, or response code..."
                        className="w-full max-w-xs px-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <select
                        value={logStatusFilter}
                        onChange={e => setLogStatusFilter(e.target.value as any)}
                        className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-gray-700 font-medium"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="SUCCESS">Success Only</option>
                        <option value="FAILED">Failed Only</option>
                        <option value="SIMULATED">Simulated Only</option>
                      </select>
                      <select
                        value={logDirectionFilter}
                        onChange={e => setLogDirectionFilter(e.target.value as any)}
                        className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-gray-700 font-medium"
                      >
                        <option value="ALL">All Directions</option>
                        <option value="OUTBOUND">Outbound Only</option>
                        <option value="INBOUND">Inbound Only</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={loadEmailLogs}
                        className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold transition-colors"
                      >
                        🔄 Reload
                      </button>
                      <button
                        onClick={handleClearLogs}
                        className="px-3 py-1.5 text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold transition-colors"
                      >
                        🗑️ Clear Logs
                      </button>
                    </div>
                  </div>

                  {/* Delivery Logs Table */}
                  <div className="border rounded-xl bg-white shadow-sm overflow-hidden">
                    <div className="overflow-x-auto max-h-[420px]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-100 border-b text-slate-700 uppercase font-bold sticky top-0 text-[10px] tracking-wider z-10">
                          <tr>
                            <th className="p-3">Timestamp</th>
                            <th className="p-3">Direction</th>
                            <th className="p-3">From / To</th>
                            <th className="p-3">Subject</th>
                            <th className="p-3">Host & Port</th>
                            <th className="p-3">Status</th>
                            <th className="p-3">Response Code / Diagnostic</th>
                            <th className="p-3 text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 font-mono">
                          {deliveryLogs.length > 0 ? (
                            deliveryLogs.map((log) => {
                              const isSuccess = log.status === 'SUCCESS';
                              const isFailed = log.status === 'FAILED';

                              return (
                                <tr
                                  key={log.id}
                                  onClick={() => setSelectedLogModal(log)}
                                  className="hover:bg-blue-50/50 cursor-pointer transition-colors"
                                >
                                  <td className="p-3 whitespace-nowrap text-gray-600 font-sans text-[11px]">
                                    {new Date(log.timestamp).toLocaleString(undefined, {
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      second: '2-digit'
                                    })}
                                  </td>
                                  <td className="p-3 whitespace-nowrap font-sans">
                                    <span
                                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                                        log.direction === 'INBOUND'
                                          ? 'bg-sky-100 text-sky-800 border border-sky-200'
                                          : 'bg-purple-100 text-purple-800 border border-purple-200'
                                      }`}
                                    >
                                      {log.direction}
                                    </span>
                                  </td>
                                  <td className="p-3 max-w-[180px] truncate text-gray-800" title={`From: ${log.from} | To: ${log.to}`}>
                                    <div className="font-bold truncate">{log.to}</div>
                                    <div className="text-[10px] text-gray-500 truncate">From: {log.from}</div>
                                  </td>
                                  <td className="p-3 max-w-[200px] truncate font-sans font-medium text-gray-900" title={log.subject}>
                                    {log.subject}
                                  </td>
                                  <td className="p-3 whitespace-nowrap text-gray-600 text-[10px]">
                                    {log.serverHost}:{log.serverPort}
                                  </td>
                                  <td className="p-3 whitespace-nowrap font-sans">
                                    <span
                                      className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-full ${
                                        isSuccess
                                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                          : isFailed
                                          ? 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
                                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                                      }`}
                                    >
                                      {log.status}
                                    </span>
                                  </td>
                                  <td className="p-3 max-w-[220px] truncate font-bold text-[11px]">
                                    <span className={isSuccess ? 'text-emerald-700' : isFailed ? 'text-rose-700 font-extrabold' : 'text-amber-700'}>
                                      {log.responseCode || (isSuccess ? '250 OK' : 'ERR')}
                                    </span>
                                  </td>
                                  <td className="p-3 text-right whitespace-nowrap font-sans">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedLogModal(log);
                                      }}
                                      className="px-2.5 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-bold border border-slate-300"
                                    >
                                      Inspect
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={8} className="p-8 text-center text-gray-500 font-sans">
                                {isLoadingLogs ? (
                                  <p className="animate-pulse">Loading delivery logs...</p>
                                ) : (
                                  <p>No delivery log records found matching search filters.</p>
                                )}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Inspector Modal */}
                  {selectedLogModal && (
                    <div
                      className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm flex items-center justify-center p-4 z-[1005]"
                      onClick={() => setSelectedLogModal(null)}
                    >
                      <div
                        className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6 space-y-4 border border-slate-200"
                        onClick={e => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between border-b pb-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">📄</span>
                            <h3 className="text-lg font-bold text-gray-900">
                              Email Delivery Log Inspector
                            </h3>
                          </div>
                          <button
                            onClick={() => setSelectedLogModal(null)}
                            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
                          >
                            &times;
                          </button>
                        </div>

                        <div className="space-y-3 text-xs font-mono">
                          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border">
                            <div>
                              <span className="text-gray-500 block text-[10px]">LOG ID:</span>
                              <span className="font-bold text-gray-900">{selectedLogModal.id}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-[10px]">TIMESTAMP:</span>
                              <span className="font-bold text-gray-900">{new Date(selectedLogModal.timestamp).toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-[10px]">ACCOUNT:</span>
                              <span className="font-bold text-emerald-700">{selectedLogModal.account}</span>
                            </div>
                            <div>
                              <span className="text-gray-500 block text-[10px]">DIRECTION:</span>
                              <span className="font-bold text-blue-700">{selectedLogModal.direction}</span>
                            </div>
                          </div>

                          <div className="p-3 bg-slate-900 text-slate-200 rounded-lg space-y-1.5 border border-slate-800">
                            <div><span className="text-slate-400">TO:</span> <span className="text-white font-bold">{selectedLogModal.to}</span></div>
                            <div><span className="text-slate-400">FROM:</span> <span className="text-white">{selectedLogModal.from}</span></div>
                            <div><span className="text-slate-400">SUBJECT:</span> <span className="text-amber-300 font-sans font-medium">{selectedLogModal.subject}</span></div>
                            <div><span className="text-slate-400">SERVER:</span> <span className="text-sky-300">{selectedLogModal.serverHost}:{selectedLogModal.serverPort}</span></div>
                            {selectedLogModal.messageId && (
                              <div><span className="text-slate-400">MESSAGE ID:</span> <span className="text-emerald-300">{selectedLogModal.messageId}</span></div>
                            )}
                          </div>

                          <div className="p-3 bg-slate-50 border rounded-lg space-y-1">
                            <span className="text-gray-500 block text-[10px] font-bold uppercase">RESPONSE & ERROR DIAGNOSTIC:</span>
                            <div className="font-bold text-sm text-gray-900">{selectedLogModal.responseCode}</div>
                            <p className="text-gray-700 text-xs whitespace-pre-wrap">{selectedLogModal.details}</p>
                          </div>
                        </div>

                        <div className="flex justify-between items-center pt-3 border-t font-sans">
                          <button
                            onClick={() => {
                              setTestEmailTo(selectedLogModal.to);
                              setTestEmailSubject(`[RETRY] ${selectedLogModal.subject}`);
                              setSelectedLogModal(null);
                            }}
                            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors"
                          >
                            🔄 Copy Details to Test Dispatch
                          </button>
                          <button
                            onClick={() => setSelectedLogModal(null)}
                            className="px-4 py-1.5 bg-gray-200 text-gray-800 font-bold text-xs rounded-lg hover:bg-gray-300"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            }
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
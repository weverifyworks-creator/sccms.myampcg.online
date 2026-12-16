import React from 'react';
import { api } from '../services/api';
// FIX: Added Lead, WorkflowItem, LeadHistoryEntry, FollowUpData, ClientOnboardingData to imports for addNoteToClientProfile function.
import { AppState, Invoice, User, Announcement, SystemLogEntry, Notification, TimeClockEntry, WorkLog, Lead, WorkflowItem, LeadHistoryEntry, FollowUpData, ClientOnboardingData } from '../types';
import { getTodaysScripture } from '../constants';

interface AppContextType {
    state: AppState | null;
    setState: React.Dispatch<React.SetStateAction<AppState | null>>;
    currentUser: User | null;
    login: (username: string, password: string) => Promise<{ user: User | null; message?: string }>;
    validateCredentials: (username: string, password: string) => Promise<{ user: User | null; message?: string }>;
    completeLogin: (user: User) => Promise<void>;
    isDeviceVerified: (userId?: number) => boolean;
    logout: () => Promise<void>;
    setCurrentUser: (user: User | null) => void;
    createInvoiceAndSavePdf: (invoiceData: Omit<Invoice, 'id'|'tax'|'total'>) => Promise<{success: boolean, message: string, newInvoice?: Invoice }>;
    logAction: (category: string, details: string) => void;
    logWork: (task: string, time?: string) => void;
    addNotification: (notification: Omit<Notification, 'read' | 'timestamp'>) => void;
    // FIX: Added addNoteToClientProfile to the context type.
    addNoteToClientProfile: (clientInfo: { email: string; name?: string }, noteText: string) => void;
    setEmailStatus: (status: 'ok' | 'degraded' | 'error') => void;
    handleClockIn: () => void;
    handleClockOut: () => void;
    isLoading: boolean;
    getAgentSystemDate: () => string;
}

const DataContext = React.createContext<AppContextType | null>(null);

const manageAutoBackups = (currentData: AppState) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const lastBackupDate = localStorage.getItem('lastAutoBackupDate');

        if (lastBackupDate !== today) {
            // Prune old backups before creating a new one
            Object.keys(localStorage).forEach(key => {
                if (key.startsWith('backup_')) {
                    localStorage.removeItem(key);
                }
            });

            const backupKey = `backup_${today}`;
            // Store a lightweight backup to prevent exceeding quota
            const lightweightBackup = {
                ...currentData,
                managedFiles: [],
                folders: [],
                invoices: [],
                leads: []
            };
            localStorage.setItem(backupKey, JSON.stringify(lightweightBackup));
            localStorage.setItem('lastAutoBackupDate', today);
            console.log(`Automatic daily backup created: ${backupKey}`);
        }
    } catch (e) {
        console.warn("Auto-backup skipped to preserve storage quota:", e);
    }
};

interface DataProviderProps {
    children: React.ReactNode;
}

export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
    const [state, setState] = React.useState<AppState | null>(null);
    const [currentUser, setCurrentUser] = React.useState<User | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    
    const logAction = React.useCallback((category: string, details: string) => {
        setState(prevState => {
            if (!prevState) return null;
            const newLog: SystemLogEntry = {
                id: `log-${Date.now()}`,
                timestamp: new Date().toISOString(),
                origin: currentUser?.name || 'System',
                category,
                details
            };
            // Keep the log to a reasonable size (e.g., last 200 entries)
            const updatedLogs = [newLog, ...prevState.systemLogs].slice(0, 200);
            return { ...prevState, systemLogs: updatedLogs };
        });
    }, [currentUser]);

    const getAgentSystemDate = React.useCallback((): string => {
        if (!state || !currentUser) {
            // Fallback to real date if state/user is not ready, though this should be rare.
            return new Date().toISOString().split('T')[0];
        }

        const userGroup = currentUser.groupId ? state.agentGroups.find(g => g.id === currentUser.groupId) : undefined;
        
        return userGroup ? userGroup.systemDate : state.currentSystemDate;
    }, [state, currentUser]);

    const logWork = React.useCallback((task: string, time: string = '5m') => {
        setState(prevState => {
            if (!prevState) return null;
            const newLog: WorkLog = {
                id: prevState.workLogs.length > 0 ? Math.max(...prevState.workLogs.map(wl => wl.id)) + 1 : 1,
                task,
                time,
                timestamp: new Date(getAgentSystemDate()).toISOString()
            };
            const updatedLogs = [newLog, ...prevState.workLogs];
            return { ...prevState, workLogs: updatedLogs };
        });
    }, [getAgentSystemDate]);

    const addNotification = React.useCallback((notification: Omit<Notification, 'read' | 'timestamp'>) => {
        setState(prevState => {
            if (!prevState) return null;
            // Avoid duplicates by ID
            if (prevState.notifications.some(n => n.id === notification.id)) {
                return prevState;
            }
            const fullNotification: Notification = {
                ...notification,
                read: false,
                timestamp: new Date().toISOString(),
            };
            // Keep the list to a reasonable size, e.g., 50
            const updatedNotifications = [fullNotification, ...prevState.notifications].slice(0, 50);
            return { ...prevState, notifications: updatedNotifications };
        });
    }, []);

    // FIX: Moved addNoteToClientProfile from App.tsx to the DataProvider to make it globally accessible via context.
    const addNoteToClientProfile = React.useCallback((clientInfo: { email: string; name?: string }, noteText: string) => {
        if (!clientInfo.email || !currentUser) return;

        setState(prevState => {
            if (!prevState) return null;

            const lowercasedEmail = clientInfo.email.toLowerCase();
            let leadFound = false;
            let leadName = '';
            let newWorkflowItems = [...prevState.workflowItems];

            const updatedLeads = prevState.leads.map(lead => {
                if (lead.email.toLowerCase() === lowercasedEmail) {
                    leadFound = true;
                    leadName = lead.fullName;
                    const newHistoryEntry: LeadHistoryEntry = {
                        timestamp: new Date(getAgentSystemDate()).toISOString(),
                        status: lead.status,
                        notes: noteText,
                    };
                    const updatedHistory = [newHistoryEntry, ...(lead.history || [])];

                    const followUpFormData: FollowUpData = {
                        clientName: lead.fullName,
                        clientEmail: lead.email,
                        communicationDetails: noteText,
                        reason: 'Ensure client has understood, received, and answer any questions they may have.'
                    };
                    const followUpTitle = noteText.length > 40 ? noteText.substring(0, 40) + '...' : noteText;
                    const newFollowUpItem: WorkflowItem = {
                        id: `wf-${Date.now()}-fu`,
                        type: 'Follow Up',
                        title: `Follow up with ${lead.fullName} re: ${followUpTitle}`,
                        submissionDate: new Date(getAgentSystemDate()).toISOString(),
                        status: 'New',
                        notes: [{ timestamp: new Date().toISOString(), authorName: 'System', note: 'System generated follow-up task to ensure client received and understood the recent communication.' }],
                        formData: followUpFormData,
                        groupId: currentUser.groupId || undefined,
                    };
                    newWorkflowItems.unshift(newFollowUpItem);

                    return { ...lead, history: updatedHistory };
                }
                return lead;
            });

            if (leadFound) {
                logAction('Client Note', `Added note for ${leadName} (${clientInfo.email}): "${noteText}"`);
                addNotification({ id: `client-note-${Date.now()}`, text: `Note added to ${leadName}'s profile.`, type: 'info' });
                const wfItem = newWorkflowItems[0];
                addNotification({ id: `wf-created-${wfItem.id}`, text: `New workflow item created: ${wfItem.title}`, type: 'info', link: { action: 'toggleWorkflowInbox', text: 'View Inbox' } });
                logAction('Workflow', `Created workflow item: "${wfItem.title}"`);
                return { ...prevState, leads: updatedLeads, workflowItems: newWorkflowItems };
            } else {
                const finalLeadName = clientInfo.name || clientInfo.email;
                logAction('Client Note', `Client with email ${clientInfo.email} not found. Creating new prospect.`);
                const newLead: Lead = {
                    // FIX: Generate a string ID for the new lead to match the 'Lead' type.
                    id: `lead-${Date.now()}`,
                    submissionDate: new Date(getAgentSystemDate()).toISOString(),
                    status: 'Prospect',
                    fullName: finalLeadName,
                    email: clientInfo.email,
                    businessDescription: 'Lead created from outgoing communication.',
                    productsServices: 'N/A',
                    targetAudience: 'N/A',
                    websiteGoals: [],
                    marketingGoals: [],
                    budget: 'N/A',
                    history: [
                        { timestamp: new Date(getAgentSystemDate()).toISOString(), status: 'Prospect', notes: 'Prospect profile created automatically from outgoing communication.' },
                        { timestamp: new Date(getAgentSystemDate()).toISOString(), status: 'Prospect', notes: noteText }
                    ],
                    groupId: currentUser.groupId || undefined,
                };
                
                const onboardingFormData: ClientOnboardingData = {
                    clientName: newLead.fullName,
                    clientEmail: newLead.email,
                    companyName: newLead.companyName,
                    onboardingStage: 'Initial Contact',
                    assignedAgent: currentUser.name,
                };
                const newOnboardingItem: WorkflowItem = {
                    id: `wf-${Date.now()}-ob`,
                    type: 'Client Onboarding',
                    title: `New Prospect Added: ${newLead.fullName}`,
                    submissionDate: new Date(getAgentSystemDate()).toISOString(),
                    status: 'New',
                    notes: [{ timestamp: new Date().toISOString(), authorName: 'System', note: `Prospect profile automatically created. Initial correspondence sent: "${noteText}"` }],
                    formData: onboardingFormData,
                    groupId: currentUser.groupId || undefined,
                };
                newWorkflowItems.unshift(newOnboardingItem);

                addNotification({ id: `client-note-${Date.now()}`, text: `New prospect profile created for ${finalLeadName} and note added.`, type: 'success' });
                addNotification({ id: `wf-created-${newOnboardingItem.id}`, text: `New workflow item created: ${newOnboardingItem.title}`, type: 'info', link: { action: 'toggleWorkflowInbox', text: 'View Inbox' } });
                logAction('Workflow', `Created workflow item: "${newOnboardingItem.title}"`);
                return { ...prevState, leads: [newLead, ...prevState.leads], workflowItems: newWorkflowItems };
            }
        });
    }, [currentUser, getAgentSystemDate, logAction, addNotification]);

    const setEmailStatus = React.useCallback((status: 'ok' | 'degraded' | 'error') => {
        setState(prevState => {
            if (!prevState) return prevState;
            return { ...prevState, emailServiceStatus: status };
        });
    }, []);

    React.useEffect(() => {
        const initializeApp = async () => {
            setIsLoading(true);
            const user = await api.getCurrentUser();
            setCurrentUser(user);
            const allData = await api.loadAllData();
            
            // Perform automatic daily backup
            manageAutoBackups(allData);
            
            if (allData.emailServiceStatus !== 'error') {
                const endpoint = allData.emailServiceEndpoint;
                if (endpoint && !endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
                    allData.emailServiceStatus = 'ok';
                } else {
                    allData.emailServiceStatus = 'degraded';
                }
            }

            const today = new Date();
            // Monday Meeting Announcement (Day 1 = Monday)
            if (today.getDay() === 1) {
                const meetingAnnouncement: Announcement = {
                    id: -2,
                    title: "REMINDER: Mandatory Team Meeting Today",
                    content: "Our weekly team meeting is at 10:00 AM CST. Please be prepared to discuss weekly goals and progress.",
                    timestamp: new Date().toISOString(),
                    type: 'urgent',
                    link: 'https://meet.google.com/amp-cg-meeting',
                    linkText: 'Join Meeting Now'
                };
                if (!allData.announcements.some(a => a.id === -2)) {
                    allData.announcements.unshift(meetingAnnouncement);
                }
            } else {
                // Clean up meeting announcement on other days if it persists
                allData.announcements = allData.announcements.filter(a => a.id !== -2);
            }

            // Add daily scripture announcement
            const todaysScripture = getTodaysScripture();
            const scriptureAnnouncement: Announcement = {
                id: -1,
                title: "Today's Inspiration",
                content: `“${todaysScripture.text}” — ${todaysScripture.reference}`,
                timestamp: new Date().toISOString(),
                type: 'standard'
            };
            // Remove any previous scripture announcement and prepend the new one
            const otherAnnouncements = allData.announcements.filter(a => a.id !== -1);
            allData.announcements = [scriptureAnnouncement, ...otherAnnouncements];

            setState(allData);
            setIsLoading(false);
        };
        initializeApp();
    }, []);

    const validateCredentials = React.useCallback(async (username: string, password: string): Promise<{ user: User | null; message?: string }> => {
        const { user, message } = await api.validateCredentials(username, password);
        if (user) {
            if (user.employmentStatus === 'Inactive') {
                logAction('Authentication', `Failed login attempt for inactive user '${user.name}'.`);
                return { user: null, message: 'This user is (inactive). For more information contact your Supervisor or the helpdesk.ampcgllp.com for additional details.' };
            }
            logAction('Authentication', `Credentials validated for '${user.name}'. Multi-factor login verification initialized.`);
            return { user };
        }
        logAction('Authentication', `Failed login attempt for username '${username}'.`);
        return { user: null, message };
    }, [logAction]);

    const completeLogin = React.useCallback(async (user: User): Promise<void> => {
        await api.completeLogin(user);
        setCurrentUser(user);
        logAction('Authentication', `Two-Factor verification passed for '${user.name}' (${user.role}). Access granted.`);
    }, [logAction, setCurrentUser]);

    const isDeviceVerified = React.useCallback((_userId?: number): boolean => {
        // 2FA is always strictly enforced on every login session
        return false;
    }, []);

    const login = React.useCallback(async (username: string, password: string): Promise<{ user: User | null; message?: string }> => {
        const { user, message } = await validateCredentials(username, password);
        if (user) {
            await completeLogin(user);
            return { user };
        }
        return { user: null, message };
    }, [validateCredentials, completeLogin]);

    const logout = React.useCallback(async () => {
        logAction('Authentication', `User '${currentUser?.name}' logged out.`);
        await api.logout();
        setCurrentUser(null);
    }, [currentUser, logAction]);
    
    const createInvoiceAndSavePdf = React.useCallback(async (invoiceData: Omit<Invoice, 'id'|'tax'|'total'>): Promise<{success: boolean, message: string, newInvoice?: Invoice}> => {
        if (!state) return { success: false, message: 'State not initialized' };
        try {
            const { updatedInvoices, updatedFiles, updatedFolders, newInvoice } = await api.createInvoiceAndSavePdf(invoiceData, state.invoices, state.managedFiles, state.folders);
            setState(prevState => prevState ? ({
                ...prevState,
                invoices: updatedInvoices,
                managedFiles: updatedFiles,
                folders: updatedFolders,
            }) : null);
            logAction('Invoicing', `Created new invoice #${newInvoice.id} for ${newInvoice.client}.`);
            logWork(`Created invoice #${newInvoice.id} for ${newInvoice.client}.`, '10m');
            return { success: true, message: 'Invoice created and saved to File Manager!', newInvoice };
        } catch (error) {
            console.error(error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
            return { success: false, message: `Invoice created, but failed to save PDF: ${errorMessage}` };
        }
    }, [state, logAction, logWork]);

    const handleClockIn = React.useCallback(() => {
        if (!state || !currentUser) return;
        
        const existingOpenEntry = state.timeClockEntries.find(
            entry => entry.userId === currentUser.id && entry.timeOut === null
        );

        if (existingOpenEntry) {
            alert("You are already clocked in.");
            return;
        }

        const newEntry: TimeClockEntry = {
            id: `tc-${Date.now()}`,
            userId: currentUser.id,
            date: new Date(getAgentSystemDate()).toISOString().split('T')[0],
            timeIn: new Date().toISOString(),
            timeOut: null,
        };

        setState(prevState => prevState ? { ...prevState, timeClockEntries: [...prevState.timeClockEntries, newEntry] } : null);
        logAction('Time Clock', 'Clocked in.');
    }, [state, currentUser, logAction, getAgentSystemDate]);

    const handleClockOut = React.useCallback(() => {
        if (!state || !currentUser) return;

        const openEntryIndex = state.timeClockEntries.findIndex(
            entry => entry.userId === currentUser.id && entry.timeOut === null
        );

        if (openEntryIndex === -1) {
            alert("You are not currently clocked in.");
            return;
        }

        const updatedEntries = [...state.timeClockEntries];
        updatedEntries[openEntryIndex] = {
            ...updatedEntries[openEntryIndex],
            timeOut: new Date().toISOString(),
        };

        setState(prevState => prevState ? { ...prevState, timeClockEntries: updatedEntries } : null);
        logAction('Time Clock', 'Clocked out.');
    }, [state, currentUser, logAction]);
    
    // Persist any state change to localStorage
    React.useEffect(() => {
        if (state && !isLoading) {
            api.saveData(state);
        }
    }, [state, isLoading]);
    
    const value: AppContextType = {
        state,
        setState,
        currentUser,
        setCurrentUser,
        login,
        validateCredentials,
        completeLogin,
        isDeviceVerified,
        logout,
        createInvoiceAndSavePdf,
        logAction,
        logWork,
        addNotification,
        // FIX: Added addNoteToClientProfile to the context value.
        addNoteToClientProfile,
        setEmailStatus,
        handleClockIn,
        handleClockOut,
        isLoading,
        getAgentSystemDate,
    };

    return (
        <DataContext.Provider value={value}>
            {isLoading ? (
                <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                    <div className="text-center">
                        <svg className="animate-spin -ml-1 mr-3 h-10 w-10 text-blue-600 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="text-lg font-semibold text-gray-700">Loading Portal...</p>
                    </div>
                </div>
            ) : children}
        </DataContext.Provider>
    );
};

export const useData = () => {
    const context = React.useContext(DataContext);
    if (context === null) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
};
// ... existing imports ...
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AppState, Invoice, WorkLog, Lead, CallLog, CalendarEvent, Announcement, Email, LinkCard, User, Task, CommissionRequest, W9Data, Stamp as StampType, CloseoutRequest, ManagedFile, Folder, ButtonLink, IRReport, SystemLogEntry, Notification, TimeClockEntry, DayAdvancementLog, DirectiveClientInfo, DirectiveData, AdvanceDirectiveFormData, WorkflowItem, CloseoutChecklistItem, AgentGroup, EmailSubmissionData, SignatureRecord, ClientFormTemplate, QuickLogEntry, LeadHistoryEntry, ClientOnboardingData, FollowUpData, CallState, ActiveCall, HelpdeskTicket, HelpdeskTicketData, WorkflowNote, LihtcProperty, LihtcDocument, LihtcTicFormData, CertificationType, SearchResultItem, LihtcDocumentStatus, CorrectionItem, ClientProgramProfile, ParticipationStatus, CustomComplianceChecklistTemplate, GeneratedAttachmentDoc } from './types';
import { MENU_LINKS, LINK_CARDS } from './constants';
import * as emailService from './services/emailService';
import { useData } from './context/DataContext';
import { api } from './services/api';
import { appendIrReportToSheet, appendSubsidySyncLog } from './services/sheetsService';
import * as sheetsService from './services/sheetsService';

import AIAssistant from './components/AIAssistant';
import AssetEvaluationForm from './components/AssetEvaluationForm';
import CalendarSection from './components/CalendarSection';
import DirectiveWizardModal from './components/ClientAgreementForm';
import DirectiveSummaryReport from './components/DirectiveSummaryReport';
import OpenInvoicesReport from './components/OpenInvoicesReport';
import { SupervisorFunctions } from './components/SupervisorFunctions';
import WeeklyReport from './components/WeeklyReport';
import WorkLogReport from './components/WorkLogReport';
import GenerateReport from './components/GenerateReport';
import ViewAllReports from './components/ViewAllReports';
import LeadsDisplay from './components/LeadsDisplay';
import ClientIntakeForm from './components/ClientIntakeForm';
import LeadProcessor from './components/LeadProcessor';
import CallQueue from './components/CallQueue';
import Announcements from './components/Announcements';
import Calculator from './components/Calculator';
import DailySummaryReport from './components/DailySummaryReport';
import CallLogsReport from './components/CallLogsReport';
import ComposeEmail from './components/ComposeEmail';
import LiveOrgMessenger from './components/LiveOrgMessenger';
import LoginScreen from './components/LoginScreen';
import ProfileModal from './components/ProfileModal';
import TaskManager from './components/TaskManager';
import CommissionPayoutForm from './components/CommissionPayoutForm';
import PayoutReport from './components/PayoutReport';
import Onboarding from './components/Onboarding';
import W9Form from './components/W9Form';
import ViewW9 from './components/ViewW9';
import StampToolbox from './components/StampToolbox';
import AgentCloseoutModal from './components/AgentCloseoutModal';
import FileManager from './components/FileManager';
import LockScreen from './components/LockScreen';
import Footer from './components/Footer';
import FooterAdminConfigModal from './components/FooterAdminConfigModal';
import MeetingReminder from './components/MeetingReminder';
import ContactListModal from './components/ContactListModal';
import EmailTemplatesModal from './components/EmailTemplatesModal';
import EmailClient from './components/EmailClient';
import WebBrowser from './components/WebBrowser';
import IRReportForm from './components/IRReportForm';
import IRReportSpreadsheet from './components/IRReportSpreadsheet';
import PrintableInvoice from './components/PrintableInvoice';
import SystemLogViewer from './components/SystemLogViewer';
import DailyAdvancementModal from './components/DailyAdvancementModal';
import InvoiceSpreadsheetReport from './components/InvoiceSpreadsheetReport';
import NotificationsPanel from './components/NotificationsPanel';
import NotificationComponent from './components/NotificationComponent';
import TimeClockWidget from './components/TimeClockWidget';
import TimesheetReport from './components/TimesheetReport';
import DateWarningModal from './components/DateWarningModal';
import DayAdvancementSummary from './components/DayAdvancementSummary';
import InviteAgentModal from './components/InviteAgentModal';
import PersistentNotes from './components/PersistentNotes';
import AiDirectiveSessionModal from './components/AiDirectiveSessionModal';
import PrintableDirective from './components/PrintableDirective';
import AdvanceDirectiveForm from './components/AdvanceDirectiveForm';
import PrintableAdvanceDirective from './components/PrintableAdvanceDirective';
import WorkflowInbox from './components/WorkflowInbox';
import MainSidebar from './components/MainSidebar';
import TopHeader from './components/TopHeader';
import NavCategoryContent from './components/NavCategoryContent';
import PdfViewer from './components/PdfViewer';
import GlobalSearch from './components/GlobalSearch';
import WorkLogModal from './components/WorkLogModal';
import SignatureReport from './components/SignatureReport';
import QuickLogModal from './components/QuickLogModal';
import QuickLogReport from './components/QuickLogReport';
import InfoSpaceDisplay from './components/InfoSpaceDisplay';
import SupervisorDashboardContent from './components/SupervisorDashboardContent';
import PhoneDialer from './components/PhoneDialer';
import IncomingCall from './components/IncomingCall';
import Helpdesk from './components/Helpdesk';
import HelpdeskAdmin from './components/HelpdeskAdmin';
import RadioPlayer from './components/RadioPlayer';
import LihtcUploadForm from './components/LihtcUploadForm';
import LihtcReportsView from './components/LihtcReportsView';
import LihtcAnnualReport from './components/LihtcAnnualReport';
import LihtcTicForm from './components/LihtcTicForm';
import PrintableTic, { ComplianceReviewSavePayload, CompiledAttachmentsSavePayload, ComplianceSubmissionPayload } from './components/PrintableTic';
import ComplianceDashboard from './components/ComplianceDashboard';
import CompliancePinModal from './components/CompliancePinModal';
import ComplianceActionsReport from './components/ComplianceActionsReport';
import LihtcFormsModal from './components/LihtcFormsModal';
import TicReport from './components/TicReport';
import FunctionalLockScreen from './components/FunctionalLockScreen';
import ComplianceHub from './components/W9ReminderBanner';
import ActiveProgramsDashboard from './components/ActiveProgramsDashboard';
import NewIntakeModal from './components/NewIntakeModal';
import LihtcResources from './components/LihtcResources';
import AnnouncementsDashboardWidget from './components/AnnouncementsDashboardWidget';
import TaskReminder from './components/TaskReminder';
import TosSignaturesReport from './components/TosSignaturesReport';
import UpcomingAppointments from './components/UpcomingAppointments';
import DailyScripture from './components/DailyScripture';
import DashboardContent from './components/DashboardContent';
import CorpContactModal from './components/CorpContactModal';
import ClientManager from './components/ClientManager';
import { ClientCmsManager } from './components/ClientCmsManager';
import IncomeCalculator from './components/IncomeCalculator';
import DateOverrideModal from './components/DateOverrideModal';
import GrossProcessingVolume from './components/GrossProcessingVolume';
import SheetSummaryGenerator from './components/SheetSummaryGenerator';
import SheetsDataManager from './components/SheetsDataManager';
import SubsidySyncWizard from './components/SubsidySyncWizard';
import ClientFormsManager from './components/ClientFormsManager';
import AgencyProofPresentationModal from './components/AgencyProofPresentationModal';
import LandlordPortalModal from './components/LandlordPortalModal';

const logoImg = '/ampcgfoundationlogo.png';

interface ToastNotificationType {
  id: number;
  message: string;
  type: 'info' | 'success' | 'warning';
}

const ToastNotification: React.FC<ToastNotificationType & { onClose: () => void }> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000); // Auto-dismiss after 5 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  const typeClasses = {
    info: 'bg-blue-600 text-white',
    success: 'bg-green-600 text-white',
    warning: 'bg-yellow-500 text-black',
  };
  const typeIcon = {
    info: '✉️',
    success: '✅',
    warning: '⚠️',
  }

  return (
    <div className={`flex items-center justify-between p-4 rounded-lg shadow-2xl ${typeClasses[type]} animate-fade-in-fast`}>
      <span className="mr-3 text-xl">{typeIcon[type]}</span>
      <p className="flex-1 font-semibold">{message}</p>
      <button onClick={onClose} className="ml-4 font-bold text-xl opacity-70 hover:opacity-100">&times;</button>
    </div>
  );
};

const DisclaimerModal: React.FC<{ onAgree: () => void }> = ({ onAgree }) => {
  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-80 flex items-center justify-center p-4 z-[3000]">
      <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-2xl border-t-8 border-yellow-500 max-h-[90vh] flex flex-col">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">Disclaimer &amp; Notice of Monitoring</h2>
        <div className="flex-1 overflow-y-auto text-gray-700 space-y-3 pr-2 text-sm">
          <p>This is a private computer system for authorized use only by agents and employees of AMPCG LLP and its affiliates.</p>
          <p>By accessing this portal, you are reaffirming the agreements and acknowledgements you signed during your onboarding process. By continuing, you agree to the following terms:</p>
          <ol className="list-decimal list-inside space-y-2 pl-2">
            <li><strong>Authorized Use:</strong> You shall use this portal and its resources solely for legitimate, authorized business purposes.</li>
            <li><strong>Monitoring:</strong> All activities, communications, and data on this system may be monitored, recorded, reviewed, and audited without further notice. This includes, but is not limited to, email, file access, and application usage. Your use of this system constitutes consent to such monitoring.</li>
            <li><strong>Confidentiality:</strong> You are responsible for safeguarding the confidentiality of all client and company information accessed through this portal, as detailed in the policies you agreed to upon hiring. Unauthorized disclosure is strictly prohibited and may lead to disciplinary action and legal proceedings.</li>
            <li><strong>Compliance:</strong> Your use of this portal must comply with all applicable laws, regulations, and company policies. A full reference of all governing policies may be reviewed at <a href="https://policies.ampcgllp.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">policies.ampcgllp.com</a>.</li>
          </ol>
          <p className="font-semibold mt-4">Misuse of this system is strictly prohibited and may result in administrative, disciplinary, or legal action. By clicking 'I Understand and Agree', you consent to these terms.</p>
        </div>
        <div className="mt-6 flex-shrink-0">
          <button
            onClick={onAgree}
            className="w-full py-3 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors"
          >
            I Understand and Agree
          </button>
        </div>
      </div>
    </div>
  );
};

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
  declare props: { children: React.ReactNode };
  declare state: { hasError: boolean; message: string };
  declare setState: (s: { hasError: boolean; message: string }) => void;

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error) {
    console.error('Portal UI recovered from error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-lg max-w-md w-full p-6 text-center space-y-4">
            <h2 className="text-lg font-bold text-slate-900">View Reset Required</h2>
            <p className="text-xs text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
            >
              Restore Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AppInner = () => {
  const { state, setState, currentUser, login, validateCredentials, completeLogin, isDeviceVerified, logout, setCurrentUser, createInvoiceAndSavePdf, isLoading, logAction, addNotification, handleClockIn, handleClockOut, getAgentSystemDate, addNoteToClientProfile, logWork } = useData();

  // UI State remains in the component
  const [mainView, setMainView] = useState('AMP LIHTC Compliance');
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isSheetsPinVerified, setIsSheetsPinVerified] = useState(false);
  const [isFooterAdminPinVerified, setIsFooterAdminPinVerified] = useState(false);
  const [reportsInitialView, setReportsInitialView] = useState<'portal' | 'errors'>('portal');
  const [ticReturnModal, setTicReturnModal] = useState<string | null>(null);
  const [showMeetingReminder, setShowMeetingReminder] = useState(false);
  const [showOrgMessenger, setShowOrgMessenger] = useState(false);
  const [showCopySuccess, setShowCopySuccess] = useState(false);
  const [showStampToolbox, setShowStampToolbox] = useState(false);
  const [supervisorForm, setSupervisorForm] = useState({ supervisorEmail: '', subject: '', message: '' });
  const [supervisorFormSent, setSupervisorFormSent] = useState(false);
  const [isSendingSupervisorRequest, setIsSendingSupervisorRequest] = useState(false);
  const [supervisorRequestError, setSupervisorRequestError] = useState('');
  const [invoiceForm, setInvoiceForm] = useState({ clientName: '', clientEmail: '', subtotal: '', description: '' });
  const [invoiceSubmitted, setInvoiceSubmitted] = useState(false);
  const [invoiceStatus, setInvoiceStatus] = useState('');
  const [newlyCreatedInvoice, setNewlyCreatedInvoice] = useState<Invoice | null>(null);
  const [activeStamp, setActiveStamp] = useState<StampType['type'] | null>(null);
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [emailToReply, setEmailToReply] = useState<Email | null>(null);
  const [composeEmailData, setComposeEmailData] = useState({ to: '', subject: '', body: '' });
  const [composeAttachment, setComposeAttachment] = useState<{ filename: string; content: string; mimeType: string; } | null>(null);
  const [composeAttachments, setComposeAttachments] = useState<Array<{ filename: string; content: string; mimeType: string; }>>([]);
  const [availableBackups, setAvailableBackups] = useState<string[]>([]);
  const [advancementCheck, setAdvancementCheck] = useState<{met: boolean; reasons: string[]} | null>(null);
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [screenToast, setScreenToast] = useState<{ title: string; message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const [showDateWarning, setShowDateWarning] = useState(false);
  const [directiveClientInfo, setDirectiveClientInfo] = useState<DirectiveClientInfo | null>(null);
  const [completedDirective, setCompletedDirective] = useState<DirectiveData | null>(null);
  const [completedAdvanceDirectiveData, setCompletedAdvanceDirectiveData] = useState<AdvanceDirectiveFormData | null>(null);
  const [ticToView, setTicToView] = useState<{ data: LihtcTicFormData, doc?: LihtcDocument, isSupervisorReview?: boolean, profileId?: string } | null>(null);
  const [ticFormInitialData, setTicFormInitialData] = useState<LihtcTicFormData | null>(null);
  const [editingTicDocumentId, setEditingTicDocumentId] = useState<string | null>(null);
  const [activeTicProfileId, setActiveTicProfileId] = useState<string | null>(null);
  const [subsidySyncProfileId, setSubsidySyncProfileId] = useState<string | null>(null);
  const [initialWorkflowItemId, setInitialWorkflowItemId] = useState<string | null>(null);
  const [initialLeadId, setInitialLeadId] = useState<string | null>(null);
  const [initialInvoice, setInitialInvoice] = useState<Invoice | null>(null);
  const [initialFileOrFolderId, setInitialFileOrFolderId] = useState<string | null>(null);
  const [initialUserIdToManage, setInitialUserIdToManage] = useState<number | null>(null);
  const [initialHelpdeskTicketId, setInitialHelpdeskTicketId] = useState<string | null>(null);
  const [initialProfileId, setInitialProfileId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotificationType[]>([]);
  const [isEmailClientMinimized, setIsEmailClientMinimized] = useState(false);
  const [pdfToView, setPdfToView] = useState<ManagedFile | null>(null);
  const [viewStartTime, setViewStartTime] = useState(new Date());
  const [showDisclaimer, setShowDisclaimer] = useState(!sessionStorage.getItem('disclaimerAgreed'));

  const [callState, setCallState] = useState<CallState>('idle');
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [showRadioPlayer, setShowRadioPlayer] = useState(false);
  const [showDailyScripture, setShowDailyScripture] = useState(false);
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [browserUrl, setBrowserUrl] = useState<string>('https://MyAMPCaps.com');
  const [ticToCorrect, setTicToCorrect] = useState<LihtcDocument | null>(null);
  const [ticForSubsidySync, setTicForSubsidySync] = useState<LihtcTicFormData | null>(null);
  const [logoutNotice, setLogoutNotice] = useState<string | null>(null);

  const inactivityTimer = useRef<number | null>(null);
  const logoffDeadlineRef = useRef<number | null>(null);
  const [inactivityCountdownSec, setInactivityCountdownSec] = useState<number | null>(null);
  const NOTIFICATION_SOUND_URL = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQYAAABAgACBAIG/v7q/v76/';
  const notificationAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleHashRouting = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('landlord-portal') || hash.includes('landlord') || hash.includes('intro-letter')) {
        setActiveModal('landlordPortal');
      }
    };
    handleHashRouting();
    window.addEventListener('hashchange', handleHashRouting);
    return () => window.removeEventListener('hashchange', handleHashRouting);
  }, []);

  useEffect(() => {
    // Initialize Audio object
    notificationAudioRef.current = new Audio(NOTIFICATION_SOUND_URL);

    // Browsers block audio until the user interacts. This unlocks it on first interaction.
    const unlockAudio = () => {
      if (notificationAudioRef.current && !isAudioUnlocked) {
        notificationAudioRef.current.muted = true;
        const playPromise = notificationAudioRef.current.play();

        if (playPromise !== undefined) {
          playPromise.then(() => {
            notificationAudioRef.current!.pause();
            notificationAudioRef.current!.currentTime = 0;
            notificationAudioRef.current!.muted = false;
            setIsAudioUnlocked(true);
            // Clean up listeners
            window.removeEventListener('click', unlockAudio, true);
            window.removeEventListener('keydown', unlockAudio, true);
            window.removeEventListener('touchstart', unlockAudio, true);
          }).catch(error => {
            console.warn('Audio unlock attempt failed:', error);
          });
        }
      }
    };
    
    // Listen for the first user interaction
    window.addEventListener('click', unlockAudio, { once: true, capture: true });
    window.addEventListener('keydown', unlockAudio, { once: true, capture: true });
    window.addEventListener('touchstart', unlockAudio, { once: true, capture: true });
    
    return () => {
      window.removeEventListener('click', unlockAudio, true);
      window.removeEventListener('keydown', unlockAudio, true);
      window.removeEventListener('touchstart', unlockAudio, true);
    };
  }, [isAudioUnlocked]);


  const playNotificationSound = useCallback(() => {
    // 1. Web Audio API Chime for instant, reliable audible alert
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sine';
        osc2.type = 'sine';

        const now = ctx.currentTime;
        // Two-tone pleasant notification chime (C5 -> E5)
        osc1.frequency.setValueAtTime(523.25, now);
        osc2.frequency.setValueAtTime(659.25, now + 0.12);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now);
        osc1.stop(now + 0.12);
        osc2.start(now + 0.12);
        osc2.stop(now + 0.6);
      }
    } catch (e) {
      console.warn("Web Audio alert sound error:", e);
    }

    // 2. Fallback Audio element playback
    if (notificationAudioRef.current && isAudioUnlocked) {
      notificationAudioRef.current.currentTime = 0;
      notificationAudioRef.current.play().catch(error => {
        console.warn("Notification audio element blocked:", error);
      });
    }
  }, [isAudioUnlocked]);


  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };
  
  const addToast = useCallback((toast: Omit<ToastNotificationType, 'id'>) => {
    setToasts(prev => [...prev, { ...toast, id: Date.now() + Math.random() }]);
  }, []);

  const handleNewOrgMessage = (message: { sender: string; text: string; }) => {
    playNotificationSound();
    addToast({type: 'info', message: `New message from ${message.sender}`});

    addNotification({
        id: `org-msg-${Date.now()}`,
        text: `New message from ${message.sender}: "${message.text.substring(0, 30)}..."`,
        type: 'info',
        link: {
            action: 'toggleOrgMessenger',
            text: 'Open Messenger'
        }
    });
    
    if (!showOrgMessenger) {
        setShowOrgMessenger(true);
    }
  };

  const handleLogin = async (username: string, password: string): Promise<{ success: boolean; message?: string; }> => {
    const { user, message } = await login(username, password);
    if (user) {
      setIsAppLocked(false);
      setLogoutNotice(null);
      return { success: true };
    }
    return { success: false, message };
  };

  const handleCompleteLogin = async (user: User, _sessionToken?: string) => {
    await completeLogin(user);
    setIsAppLocked(false);
    setLogoutNotice(null);
  };

  const handleLogout = useCallback((reason?: string) => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
      inactivityTimer.current = null;
    }
    logoffDeadlineRef.current = null;
    setInactivityCountdownSec(null);
    logout();
    setIsAppLocked(false);
    if (reason) {
      setLogoutNotice(reason);
    } else {
      setLogoutNotice(null);
    }
  }, [logout]);

  useEffect(() => {
    setAvailableBackups(api.getAvailableBackups());
  }, [state]);
  
  // Generic state updater function
  const updateState = <K extends keyof AppState>(key: K, value: AppState[K]) => {
      setState(prevState => prevState ? { ...prevState, [key]: value } : null);
  };

  const handleUpdateCustomChecklistItems = useCallback((items: CustomComplianceChecklistTemplate[]) => {
      setState(prevState => prevState ? { ...prevState, customComplianceChecklistItems: items } : null);
      fetch('/api/public/checklist-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items }),
      }).catch(() => {});
  }, [setState]);

  const handleUpdateProfileCustomChecklistItems = useCallback(
      (targetProfileId: string, items: CustomComplianceChecklistTemplate[]) => {
          if (!targetProfileId) return;
          setState(prevState => {
              if (!prevState) return null;
              return {
                  ...prevState,
                  clientProgramProfiles: (prevState.clientProgramProfiles || []).map((p) =>
                      p.id === targetProfileId ? { ...p, customChecklistItems: items } : p
                  ),
              };
          });
          if (targetProfileId.startsWith('cp-ext-')) {
              fetch(`/api/public/tic-applications/${encodeURIComponent(targetProfileId)}/link-tic`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                      customChecklistItems: items,
                      agentName: currentUser?.name || 'Compliance Admin',
                  }),
              }).catch(() => {});
          }
          logAction(
              'Checklist Config',
              `Updated application-specific checklist items (${items.length}) for profile ${targetProfileId}.`
          );
      },
      [setState, currentUser?.name]
  );

  useEffect(() => {
      if (!state) return;
      if (state.customComplianceChecklistItems && state.customComplianceChecklistItems.length > 0) return;
      let active = true;
      fetch('/api/public/checklist-config')
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
              if (!active || !data?.success || !Array.isArray(data.items) || data.items.length === 0) return;
              setState(prev => (prev && (!prev.customComplianceChecklistItems || prev.customComplianceChecklistItems.length === 0))
                  ? { ...prev, customComplianceChecklistItems: data.items }
                  : prev);
          })
          .catch(() => {});
      return () => { active = false; };
  }, [Boolean(state)]);
  
  // Derived state and computed values
  const isSupervisorMode = currentUser?.role === 'admin';
  const isW9Pending = currentUser?.role === 'agent' && !currentUser.w9Completed;
  
  // FIX: Define onInitiateCall and onHangUp functions to handle phone calls.
  const onInitiateCall = (number: string, name?: string) => {
    if (callState !== 'idle') {
      addToast({ message: 'Another call is already in progress.', type: 'warning' });
      return;
    }
    
    if(activeModal) setActiveModal(null); 

    setCallState('dialing');
    setActiveCall({
      number,
      name,
      direction: 'outbound',
    });
    logAction('Phone', `Dialing ${name || number}`);

    // Simulate dialing -> ringing -> connected
    setTimeout(() => {
        setCallState(prevState => prevState === 'dialing' ? 'ringing' : prevState);
    }, 1500);

    setTimeout(() => {
        setCallState(prevState => prevState === 'ringing' ? 'connected' : prevState);
        setActiveCall(prev => prev ? { ...prev, startTime: Date.now() } : null);
    }, 4000);
  };
  
  const onHangUp = () => {
    if (activeCall && state) {
        const durationSeconds = activeCall.startTime ? Math.floor((Date.now() - activeCall.startTime) / 1000) : 0;
        const formatDuration = (seconds: number) => {
            const m = Math.floor(seconds / 60);
            const s = Math.floor(seconds % 60);
            return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        };

        const newLog: CallLog = {
            callerName: activeCall.name || 'Unknown',
            callerNumber: activeCall.number,
            callReason: 'Outbound Call',
            duration: formatDuration(durationSeconds),
            notes: 'N/A',
            timestamp: new Date().toISOString()
        };
        updateState('callLogs', [newLog, ...state.callLogs]);
        logAction('Phone', `Call ended with ${activeCall.name || activeCall.number}. Duration: ${newLog.duration}`);
    }
    setCallState('idle');
    setActiveCall(null);
  };

  const imapAutoSyncPausedRef = useRef(false);
  const [mailboxSyncNotice, setMailboxSyncNotice] = useState<string | null>(null);

  const pushSystemEmail = useCallback((params: {
    subject: string;
    body: string;
    category?: string;
    from?: string;
    notificationText?: string;
    notificationType?: 'info' | 'success' | 'warning';
    linkAction?: string;
    linkText?: string;
  }) => {
    const nowIso = new Date().toISOString();
    const sysEmail: Email = {
      id: `sys-email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: params.from || 'AMPCG Portal System <system@myampcg.online>',
      to: currentUser?.email || 'All Portal Staff',
      subject: params.subject,
      body: params.body,
      timestamp: nowIso,
      read: false,
      folder: 'system',
      category: params.category || 'System Update',
    };
    setState(prev =>
      prev
        ? {
            ...prev,
            systemEmails: [sysEmail, ...(prev.systemEmails || [])].slice(0, 100),
          }
        : prev
    );
    playNotificationSound();
    const alertText = params.notificationText || `System Update: ${params.subject}`;
    addToast({ message: `🔔 ${alertText}`, type: params.notificationType || 'info' });
    addNotification({
      id: `sys-notif-${sysEmail.id}`,
      text: alertText,
      type: params.notificationType || 'info',
      link: { action: params.linkAction || 'Email Client', text: params.linkText || 'Open System Updates' },
    });
  }, [addNotification, addToast, currentUser?.email, playNotificationSound, setState]);

  const handleRefreshEmails = useCallback(async (forceRetry = false) => {
      if (!forceRetry && imapAutoSyncPausedRef.current) {
          return;
      }
      if (forceRetry) {
          imapAutoSyncPausedRef.current = false;
      }
      const endpoint = state?.emailServiceEndpoint || '/api/email/send';
      const result = await emailService.syncLast7DaysEmails(endpoint, forceRetry);
      if (result.authFailed || result.missingCredentials) {
          imapAutoSyncPausedRef.current = true;
          setMailboxSyncNotice(result.imapError || 'Mailbox authentication failed. Verify mail credentials.');
      } else if (result.imapConnected) {
          imapAutoSyncPausedRef.current = false;
          setMailboxSyncNotice(null);
      } else if (!result.success || result.imapError) {
          setMailboxSyncNotice(result.imapError || result.message || 'Unable to reach mail server.');
      }
      if (result.success) {
          setState(prevState => {
              if (!prevState) return null;
              const existingInboxIds = new Set(prevState.inboxEmails.map(e => e.id));
              const existingSystemIds = new Set((prevState.systemEmails || []).map(e => e.id));
              const existingSentIds = new Set(prevState.sentEmails.map(e => e.id));

              const freshIncoming = (result.inboxEmails || []).filter(
                e => !existingInboxIds.has(e.id) && !existingSystemIds.has(e.id)
              );
              const isSystemMail = (e: Email) =>
                /noreply|no-reply|system@|notifications@|mailer-daemon/i.test(e.from || '') ||
                /\[(system|update|security|ir report|compliance)\]/i.test(e.subject || '');

              const newSystem = freshIncoming
                .filter(isSystemMail)
                .map(e => ({ ...e, folder: 'system' as const, category: e.category || 'System Update' }));
              const newInbox = freshIncoming.filter(e => !isSystemMail(e));
              const newSent = result.sentEmails?.filter(e => !existingSentIds.has(e.id)) || [];

              if (newInbox.length > 0 || newSystem.length > 0) {
                  playNotificationSound();
                  if (newSystem.length > 0) {
                      const firstSys = newSystem[0];
                      addToast({
                        message: `🔔 System Update Email (${newSystem.length}): "${firstSys.subject}"`,
                        type: 'info'
                      });
                      addNotification({
                        id: `sys-mail-recv-${Date.now()}`,
                        text: `System Update from ${firstSys.from}: "${firstSys.subject}"`,
                        type: 'info',
                        link: { action: 'Email Client', text: 'Open System Updates' }
                      });
                  }
                  if (newInbox.length > 0) {
                      const firstMail = newInbox[0];
                      addToast({ 
                        message: `📩 New Email Received (${newInbox.length}): "${firstMail.subject}" from ${firstMail.from}`, 
                        type: 'info' 
                      });
                      addNotification({ 
                        id: `email-recv-${Date.now()}`, 
                        text: `New Email Received from ${firstMail.from}: "${firstMail.subject}"`, 
                        type: 'info',
                        link: { action: 'Email Client', text: 'View Mailbox' }
                      });
                  }
              } else if (newSent.length > 0) {
                  addNotification({ id: `email-sync-succ-${Date.now()}`, text: `Synced ${newSent.length} new sent emails.`, type: 'success' });
              }

              return {
                  ...prevState,
                  inboxEmails: [...newInbox, ...prevState.inboxEmails],
                  systemEmails: [...newSystem, ...(prevState.systemEmails || [])],
                  sentEmails: [...newSent, ...prevState.sentEmails],
                  emailServiceStatus: (result.authFailed || result.missingCredentials) ? 'degraded' : 'ok'
              };
          });
      }
  }, [state?.emailServiceEndpoint, addNotification, playNotificationSound, addToast, setState]);

  // Background Mailbox Sync Interval (Auto-refresh every 30 seconds unless paused on auth error)
  useEffect(() => {
    const emailInterval = setInterval(() => {
      if (!imapAutoSyncPausedRef.current) {
        handleRefreshEmails(false);
      }
    }, 30000);
    return () => clearInterval(emailInterval);
  }, [handleRefreshEmails]);
  
  const checkForUpdates = useCallback(async () => {
    await handleRefreshEmails(true);
    addToast({ message: 'Checked for new document submissions.', type: 'info' });
  }, [handleRefreshEmails, addToast]);

  const handleTestEndpoint = async (url: string): Promise<{success: boolean; message: string}> => {
    if (!url || url.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
        return { success: false, message: 'Please enter a valid Web App URL.' };
    }
    try {
        const response = await fetch(url, {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'ping' }),
            redirect: 'follow',
        });

        if (response.ok) {
            const result = await response.json();
            if (result.success && result.message === 'pong') {
                return { success: true, message: 'Connection successful!' };
            } else {
                return { success: false, message: `Received an unexpected response. Check if the script is deployed correctly. Details: ${JSON.stringify(result)}` };
            }
        } else {
            return { success: false, message: `Server returned an error: ${response.status}. Check deployment permissions ("Who has access: Anyone").` };
        }
    } catch (error) {
        console.error("Endpoint test error:", error);
        return { success: false, message: 'A network error occurred. Check the URL, CORS settings on the script, and your internet connection.' };
    }
};

  const handleAgreeToDisclaimer = () => {
    sessionStorage.setItem('disclaimerAgreed', 'true');
    setShowDisclaimer(false);
  };

  // --- INVITE AGENT FUNCTIONALITY ---
  const handleInviteAgent = async (details: { name: string; email: string }) => {
    if (!state?.emailServiceEndpoint) return { success: false, message: 'Email service not configured.' };
    
    // Generate new user ID
    const newUserId = Math.max(0, ...(state?.users?.map(u => u.id) || [])) + 1;
    const newUser: User = {
        id: newUserId,
        empId: `A${Math.floor(1000 + Math.random() * 9000)}`, // Random ID
        name: details.name,
        username: details.email.split('@')[0],
        email: details.email,
        password: 'password', // Default password
        role: 'agent',
        employmentStatus: 'Active',
        employmentType: 'Commission Based Employee',
        position: 'Agent',
        hasOnboarded: false,
        w9Completed: false
    };

    // Update users list
    setState(prev => prev ? { ...prev, users: [...prev.users, newUser] } : null);
    
    // Send email
    const subject = 'Welcome to AMPCG Agent Portal';
    const body = `Hello ${details.name},\n\nYou have been invited to join the AMPCG Agent Portal.\n\nYour username is: ${newUser.username}\nYour temporary password is: password\n\nPlease login and complete your onboarding profile.\n\nBest regards,\nAMPCG Admin`;
    
    const emailResult = await emailService.sendEmail(state.emailServiceEndpoint, {
        to: details.email,
        subject: subject,
        body: body
    });
    
    if (emailResult.success) {
        logAction('User Management', `Invited new agent: ${details.name} (${details.email})`);
        return { success: true, message: 'Invitation sent successfully!' };
    } else {
        return { success: false, message: `Failed to send email: ${emailResult.message}` };
    }
  };


  // --- 15-MINUTE INACTIVITY AUTO LOG-OFF + 90-SECOND WARNING NOTIFICATION ---
  const INACTIVITY_WARNING_MS = 13.5 * 60 * 1000; // 13m 30s idle -> shows 90s warning before 15m auto log-off
  const LOGOFF_GRACE_SECONDS = 90;

  const resetInactivityTimer = useCallback(() => {
    if (!currentUser) return;
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
      inactivityTimer.current = null;
    }
    logoffDeadlineRef.current = null;
    setInactivityCountdownSec(null);

    inactivityTimer.current = window.setTimeout(() => {
      const deadline = Date.now() + LOGOFF_GRACE_SECONDS * 1000;
      logoffDeadlineRef.current = deadline;
      setInactivityCountdownSec(LOGOFF_GRACE_SECONDS);
      playNotificationSound();
      addToast({
        message: 'Inactivity Alert: You will be automatically logged off in 90 seconds unless you confirm to stay signed in.',
        type: 'warning',
      });
      logAction('Security', 'Displayed 90-second inactivity auto log-off warning notification.');
    }, INACTIVITY_WARNING_MS);
  }, [INACTIVITY_WARNING_MS, addToast, currentUser, logAction, playNotificationSound]);

  useEffect(() => {
    if (!currentUser) return;

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart', 'pointerdown'];
    const handleUserActivity = () => {
      // Once 90-second log-off notification is active, require explicit confirmation instead of passive mouse movement
      if (logoffDeadlineRef.current !== null) return;
      resetInactivityTimer();
    };

    events.forEach(evt => window.addEventListener(evt, handleUserActivity, { passive: true }));
    resetInactivityTimer();

    return () => {
      if (inactivityTimer.current) {
        clearTimeout(inactivityTimer.current);
        inactivityTimer.current = null;
      }
      events.forEach(evt => window.removeEventListener(evt, handleUserActivity));
    };
  }, [currentUser, resetInactivityTimer]);

  useEffect(() => {
    if (!currentUser || inactivityCountdownSec === null) return;
    const interval = window.setInterval(() => {
      if (logoffDeadlineRef.current === null) return;
      const remaining = Math.max(0, Math.ceil((logoffDeadlineRef.current - Date.now()) / 1000));
      if (remaining <= 0) {
        clearInterval(interval);
        logAction('Security', 'Session automatically logged off after 15 minutes of inactivity.');
        handleLogout('Session automatically logged off after 15 minutes of inactivity.');
      } else {
        setInactivityCountdownSec(remaining);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [currentUser, handleLogout, inactivityCountdownSec, logAction]);

  const handleAction = useCallback((action: string, data?: any) => {
    logAction('UI Interaction', `Action triggered: ${action}`);
    switch (action) {
      case 'toggleAiAssistant': setActiveModal('aiAssistant'); break;
      case 'toggleAssetEvaluation': setActiveModal('assetEvaluation'); break;
      case 'toggleCalendar': setActiveModal('calendar'); break;
      case 'toggleCalculator': setActiveModal('calculator'); break;
      case 'toggleIncomeCalculator': setActiveModal('incomeCalculator'); break;
      case 'toggleClientIntakeForm': setActiveModal('clientIntakeForm'); break;
      case 'toggleClientManager': setActiveModal('clientManager'); break;
      case 'toggleClientCms': setActiveModal('clientCms'); break;
      case 'toggleLeads': setInitialLeadId(null); setActiveModal('leads'); break;
      case 'toggleLeadProcessor': setActiveModal('leadProcessor'); break;
      case 'toggleCallQueue': setActiveModal('callQueue'); break;
      case 'toggleCallLogsReport': setActiveModal('callLogsReport'); break;
      case 'toggleInvoiceForm': setActiveModal('invoiceForm'); break;
      case 'toggleInvoiceReport': setInitialInvoice(null); setActiveModal('invoiceReport'); break;
      case 'toggleGrossProcessingVolume': setActiveModal('grossProcessingVolume'); break;
      case 'toggleWorkLog': setActiveModal('workLog'); break;
      case 'toggleTaskManager': setActiveModal('taskManager'); break;
      case 'toggleProfileModal': setActiveModal('profileModal'); break;
      case 'toggleCommissionPayoutForm': setActiveModal('commissionPayout'); break;
      case 'toggleDirectiveWizard': setActiveModal('directiveWizard'); break;
      case 'toggleOnlineDirectiveWizard': window.open('https://www.myadvancedirective.life/online-directive-wizard', '_blank'); break;
      case 'toggleAdvanceDirectiveForm': setActiveModal('advanceDirectiveForm'); break;
      case 'toggleW9Form': setActiveModal('w9Form'); break;
      case 'toggleViewW9': setActiveModal('viewW9'); break;
      case 'toggleAgentCloseout': setActiveModal('agentCloseout'); break;
      case 'toggleIrReportForm': setActiveModal('irReportForm'); break;
      case 'toggleIrReportSpreadsheet': setActiveModal('irReportSpreadsheet'); break;
      case 'toggleDailySummary': setActiveModal('dailySummary'); break;
      case 'toggleGenerateReport': setActiveModal('generateReport'); break;
      case 'toggleViewReports':
      case 'toggleAllReports':
        setReportsInitialView('portal');
        setActiveModal('viewAllReports');
        break;
      case 'openReportErrors':
        setReportsInitialView('errors');
        setActiveModal('viewAllReports');
        break;
      case 'toggleWeeklyReport': setActiveModal('weeklyReport'); break;
      case 'toggleSupervisorPanel': if (isSupervisorMode) setActiveModal('supervisorPanel'); break;
      case 'toggleSystemLog': setActiveModal('systemLog'); break;
      case 'toggleDayAdvancementSummary': setActiveModal('dayAdvancementSummary'); break;
      case 'toggleInvoiceReportSpreadsheet': setActiveModal('invoiceSpreadsheet'); break;
      case 'toggleTimesheetReport': setActiveModal('timesheetReport'); break;
      case 'toggleSignatureReport': setActiveModal('signatureReport'); break;
      case 'toggleTosSignaturesReport': setActiveModal('tosSignaturesReport'); break;
      case 'toggleQuickLogReport': setActiveModal('quickLogReport'); break;
      case 'toggleQuickLog': setActiveModal('quickLog'); break;
      case 'toggleHelpdesk': setInitialHelpdeskTicketId(null); setActiveModal('helpdesk'); break;
      case 'toggleHelpdeskAdmin': if (isSupervisorMode) setActiveModal('helpdeskAdmin'); break;
      case 'toggleLihtcUpload': setActiveModal('lihtcUpload'); break;
      case 'toggleLihtcReports': setActiveModal('lihtcReports'); break;
      case 'toggleLihtcAnnualReport': setActiveModal('lihtcAnnualReport'); break;
      case 'toggleLihtcTicForm': setEditingTicDocumentId(null); setTicFormInitialData(null); setActiveModal('lihtcTicForm'); break;
      case 'toggleComplianceAdmin': setActiveModal('compliancePin'); break;
      case 'toggleComplianceSpreadsheet': setActiveModal('complianceSpreadsheetPin'); break;
      case 'toggleLihtcFormsModal': setActiveModal('lihtcForms'); break;
      case 'toggleTicReport': setActiveModal('ticReport'); break;
      case 'toggleSubsidySync': setActiveModal('ticReport'); break; // Point to report to select TIC
      case 'toggleLihtcResources': setActiveModal('lihtcResources'); break;
      case 'toggleRadioPlayer': setShowRadioPlayer(p => !p); break;
      case 'toggleDailyMotivation': setShowDailyScripture(p => !p); break;
      case 'newIntake': setActiveModal('newIntake'); break;
      case 'toggleDialer': setCallState('idle'); break;
      case 'toggleEmailClient': setActiveModal('emailClient'); break;
      case 'toggleComposeEmail':
      case 'composeEmail':
      case 'toggleCompose':
      case 'newEmail':
        setComposeEmailData({
          to: data?.to || '',
          subject: data?.subject || 'Compliance',
          body: data?.body || ''
        });
        setActiveModal('composeEmail');
        break;
      case 'toggleWebBrowser':
      case 'toggleBrowser':
      case 'openBrowser':
      case 'browser':
        if (data?.url) {
          setBrowserUrl(data.url);
        }
        setActiveModal('webBrowser');
        break;
      case 'toggleOrgMessenger': setShowOrgMessenger(p => !p); break;
      case 'toggleStampToolbox': setShowStampToolbox(p => !p); break;
      case 'toggleWorkflowInbox': setInitialWorkflowItemId(null); setActiveModal('workflowInbox'); break;
      case 'toggleCorpContact': setActiveModal('corpContact'); break;
      case 'toggleClientForms': setActiveModal('clientForms'); break;
      case 'toggleAgencyProof': setActiveModal('agencyProof'); break;
      case 'toggleLandlordPortal':
      case 'toggleLandlord':
      case 'landlordPortal':
        setActiveModal('landlordPortal');
        break;
      
      case 'copyIntakeLink':
        navigator.clipboard.writeText(state.intakeFormEndpoint);
        addToast({ message: 'Client intake form link copied!', type: 'success' });
        break;
      case 'toggleSheetSummaryGenerator':
        setActiveModal('sheetSummaryPin');
        break;
      case 'toggleSheetsDataManager':
        setActiveModal('sheetsAdminPin');
        break;
      case 'toggleNotifications':
        setShowNotificationsPanel(p => !p);
        break;
      case 'toggleChangelog':
        setShowNotificationsPanel(false);
        setActiveModal('emailClient');
        break;
      case 'Email Client':
        setShowNotificationsPanel(false);
        setActiveModal('emailClient');
        break;
      case 'File Manager':
        setShowNotificationsPanel(false);
        setActiveModal('fileManager');
        break;
      
      default:
        console.warn(`Unhandled action: ${action}`);
    }
  }, [logAction, isSupervisorMode, state?.intakeFormEndpoint, addToast]);

  const handleNavSelect = (view: string) => {
    if (view !== 'Google Sheets') {
      setIsSheetsPinVerified(false);
    }
    if (view === 'File Manager') {
      setActiveModal('fileManager');
      return;
    }
    if (view === 'AMPCAP CMS') {
      setMainView('AMPCAP CMS');
      return;
    }
    setMainView(view);
  };

  const handleOpenWorkflowItem = (itemId: string) => {
    setInitialWorkflowItemId(itemId);
    setActiveModal('workflowInbox');
  };

  const handleSearchResultClick = (type: SearchResultItem['type'], item: any) => {
    if (type === 'lead') { setInitialLeadId(item.id); setActiveModal('leads'); }
    if (type === 'invoice') { setInitialInvoice(item); setActiveModal('invoiceReport'); }
    if (type === 'workflow') { setInitialWorkflowItemId(item.id); setActiveModal('workflowInbox'); }
    if (type === 'file' || type === 'folder') { setInitialFileOrFolderId(item.id); setActiveModal('fileManager'); }
    if (type === 'task') { setActiveModal('taskManager'); }
    if (type === 'user') { setInitialUserIdToManage(item.id); setActiveModal('supervisorPanel'); }
    if (type === 'clientProfile' && item?.id) { setInitialProfileId(item.id); setMainView('AMPCAP CMS'); }
  };
  
  const daysPastDue = useMemo(() => {
    if (!state?.currentSystemDate) return 0;
    const systemDate = new Date(state?.currentSystemDate);
    const today = new Date();
    systemDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diffTime = today.getTime() - systemDate.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }, [state?.currentSystemDate]);

  useEffect(() => {
    if (screenToast) {
      const timer = setTimeout(() => setScreenToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [screenToast]);

  const handleEmailsChange = useCallback((action: 'read' | 'delete' | 'unread', emailId: string, sourceFolder: 'inbox' | 'sent' | 'system') => {
    setState(prevState => {
        if (!prevState) return null;

        if (action === 'read' || action === 'unread') {
            if (sourceFolder === 'system') {
                const updatedSystem = (prevState.systemEmails || []).map(e =>
                    e.id === emailId ? { ...e, read: action === 'read' } : e
                );
                return { ...prevState, systemEmails: updatedSystem };
            }
            const updatedInbox = prevState.inboxEmails.map(e => 
                e.id === emailId ? { ...e, read: action === 'read' } : e
            );
            return { ...prevState, inboxEmails: updatedInbox };
        }

        if (action === 'delete') {
            let emailToMove: Email | undefined;
            let newInbox = [...prevState.inboxEmails];
            let newSystem = [...(prevState.systemEmails || [])];
            let newSent = [...prevState.sentEmails];

            if (sourceFolder === 'inbox') {
                const index = newInbox.findIndex(e => e.id === emailId);
                if (index > -1) {
                    [emailToMove] = newInbox.splice(index, 1);
                }
            } else if (sourceFolder === 'system') {
                const index = newSystem.findIndex(e => e.id === emailId);
                if (index > -1) {
                    [emailToMove] = newSystem.splice(index, 1);
                }
            } else { // sourceFolder === 'sent'
                const index = newSent.findIndex(e => e.id === emailId);
                if (index > -1) {
                    [emailToMove] = newSent.splice(index, 1);
                }
            }

            if (emailToMove) {
                logAction('Email', `Moved email "${emailToMove.subject}" to Trash.`);
                addNotification({ id: `email-deleted-${Date.now()}`, text: `Email moved to Trash.`, type: 'info' });
                return {
                    ...prevState,
                    inboxEmails: newInbox,
                    systemEmails: newSystem,
                    sentEmails: newSent,
                    trashEmails: [emailToMove, ...(prevState.trashEmails || [])]
                };
            }
        }

        return prevState;
    });
  }, [addNotification, logAction, setState]);

  const handleArchiveEmails = useCallback(() => {
    setState(prevState => {
        if (!prevState) return null;

        const readInboxEmails = prevState.inboxEmails.filter(e => e.read);
        const readSystemEmails = (prevState.systemEmails || []).filter(e => e.read);
        const totalArchived = readInboxEmails.length + readSystemEmails.length;
        if (totalArchived === 0) {
            addNotification({ id: `email-archive-none-${Date.now()}`, text: 'No read emails to archive.', type: 'info' });
            return prevState;
        }

        const unreadInboxEmails = prevState.inboxEmails.filter(e => !e.read);
        const unreadSystemEmails = (prevState.systemEmails || []).filter(e => !e.read);
        logAction('Email', `Archived ${totalArchived} read emails.`);
        addNotification({ id: `email-archive-succ-${Date.now()}`, text: `${totalArchived} read emails have been archived (moved to Trash).`, type: 'success' });

        return {
            ...prevState,
            inboxEmails: unreadInboxEmails,
            systemEmails: unreadSystemEmails,
            trashEmails: [...readInboxEmails, ...readSystemEmails, ...(prevState.trashEmails || [])]
        };
    });
  }, [addNotification, logAction, setState]);

  if (isLoading) {
    // The DataProvider shows a global loader, so this is just a fallback.
    return null;
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        notice={logoutNotice}
        onValidateCredentials={validateCredentials}
        onCompleteLogin={handleCompleteLogin}
        isDeviceVerified={isDeviceVerified}
        emailRelayUrl={state?.sheetsServiceEndpoint}
      />
    );
  }

  if (!state) {
    // This state can happen briefly after login if there's a race condition.
    // Showing a loader here prevents a blank screen.
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin -ml-1 mr-3 h-10 w-10 text-blue-600 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-lg font-semibold text-black">Loading Session...</p>
        </div>
      </div>
    );
  }
  
  const { users, workLogs, invoices, leads, callLogs, events, tasks, announcements, inboxEmails, systemEmails = [], sentEmails, trashEmails, commissionRequests, irReports, closeoutRequests, managedFiles, folders, notifications, timeClockEntries, dayAdvancementLogs, workflowItems, emailServiceStatus, cards, systemLogs, isPortalLocked, lastPayoutRunDate, lastBackupDate, currentSystemDate, agentGroups, signatureRecords, clientFormTemplates, infoSpaceContent, quickLogs, helpdeskTickets, lihtcProperties, lihtcDocuments, lihtcResourcesEmbedUrl, notes, activePrograms, clientProgramProfiles } = state;

  const userTasks = tasks.filter(task => task.userId === currentUser?.id);
  const userTimeClockEntries = timeClockEntries.filter(entry => entry.userId === currentUser.id);

  const handleUnlockPassword = (password: string): boolean => {
    if (currentUser && password === currentUser.password) {
      setIsAppLocked(false);
      resetInactivityTimer();
      logAction('Security', 'Session unlocked.');
      return true;
    }
    logAction('Security', 'Failed unlock attempt.');
    return false;
  };

  const handleTicFormSubmit = (data: LihtcTicFormData) => {
    const resolvedProfileId = activeTicProfileId || ticToView?.profileId || undefined;
    const matchedDoc = editingTicDocumentId
      ? state.lihtcDocuments.find(d => d.id === editingTicDocumentId)
      : (ticToCorrect || undefined);

    if (resolvedProfileId) {
      setState(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          clientProgramProfiles: prev.clientProgramProfiles.map(p =>
            p.id === resolvedProfileId
              ? {
                  ...p,
                  ticData: {
                    ...data,
                    clientFileNumber: p.clientFileNumber,
                    householdSize: data.householdMembers?.length || p.ticData?.householdSize || 1,
                    annualIncome: (data.incomes || []).reduce((acc, i) => acc + (i.employmentWages || 0) + (i.socSecurityPensions || 0) + (i.publicAssistance || 0) + (i.otherIncome || 0), 0),
                    totalAssets: (data.assets || []).reduce((acc, a) => acc + (a.cashValue || 0), 0)
                  }
                }
              : p
          )
        };
      });
    }

    setTicToView({
      data,
      doc: matchedDoc,
      isSupervisorReview: false,
      profileId: resolvedProfileId,
    });
    setActiveModal('viewTic');
  };

  const handleComposeEmail = () => {
    setEmailToReply(null);
    setComposeEmailData({ to: '', subject: '', body: '' });
    setComposeAttachment(null);
    setComposeAttachments([]);
    setActiveModal('composeEmail');
  };

  const handleReplyEmail = (email: Email) => {
      setEmailToReply(email);
      setComposeEmailData({
          to: email.from,
          subject: `Re: ${email.subject}`,
          body: `\n\n---\nOn ${new Date(email.timestamp).toLocaleString()}, ${email.from} wrote:\n> ${email.body.replace(/\n/g, '\n> ')}`
      });
      setComposeAttachment(null);
      setComposeAttachments([]);
      setActiveModal('composeEmail');
  };

  const handleEmailSent = (email: Email) => {
    setState(prevState => {
      if (!prevState) return null;
      return {
        ...prevState,
        sentEmails: [email, ...(prevState.sentEmails || [])]
      };
    });
    logAction('Email', `Sent email: "${email.subject}"`);
    addToast({ message: `✉️ Email Sent: Message delivered to ${email.to} ("${email.subject}")`, type: 'success' });
    addNotification({ id: `email-sent-${Date.now()}`, text: `Message Sent — Email delivered to ${email.to}`, type: 'success' });
    addNoteToClientProfile({ email: email.to }, `Sent email with subject: "${email.subject}"`);
    setScreenToast({
      title: 'Message Sent',
      message: `Your email to ${email.to} was sent successfully.`,
      type: 'success'
    });
  };

  const handleComposeWithAttachment = (blob: Blob, filename: string, subject: string, body: string, to: string) => {
    emailService.blobToBase64(blob).then(base64Content => {
        const item = { filename, content: base64Content, mimeType: blob.type };
        setComposeAttachment(item);
        setComposeAttachments([item]);
        setComposeEmailData({ to, subject, body });
        setActiveModal('composeEmail');
    });
  };

  const handleClientIntakeSubmit = async (newLeadData: Omit<Lead, 'id' | 'submissionDate' | 'status'>) => {
    if (!state || !currentUser) return;
    const newLead: Lead = {
        ...newLeadData,
        id: `lead-${Date.now()}`,
        submissionDate: new Date(getAgentSystemDate()).toISOString(),
        status: 'New',
        groupId: currentUser.groupId,
    };

    // 1. Update local state immediately for responsiveness
    setState(prevState => prevState ? { ...prevState, leads: [newLead, ...prevState.leads] } : null);
    logAction('Leads', `Added new lead: ${newLead.fullName}`);
    addNotification({
        id: `new-lead-${newLead.id}`,
        text: `New lead "${newLead.fullName}" has been added.`,
        type: 'success',
        link: { action: 'toggleLeads', text: 'View Leads' }
    });

    // 2. Persist to Google Sheet
    if (state.sheetsServiceEndpoint) {
        const payload = {
            action: 'clientIntake',
            ...newLeadData,
            websiteGoals: newLeadData.websiteGoals.join(', '),
            marketingGoals: newLeadData.marketingGoals.join(', '),
        };
        try {
            const response = await fetch(state.sheetsServiceEndpoint, {
                method: 'POST',
                mode: 'cors',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload),
            });
            const result = await response.json();
            if (!result.success) {
                throw new Error(result.error || 'Failed to save lead to sheet.');
            }
            logAction('Leads', `Successfully saved lead ${newLead.fullName} to backend.`);

            // 3. Send confirmation email to client
            if (state.emailServiceEndpoint) {
                const emailPayload = {
                    to: newLead.email,
                    replyTo: 'helpdesk@myampcg.online',
                    bcc: state.emailBccAddress || 'helpdesk@myampcg.online',
                    subject: 'Your AMPCG Project Inquiry has been Received',
                    body: `Dear ${newLead.fullName},\n\nThank you for your interest in AMPCG. An agent has created a project inquiry for you.\n\nAn agent will review your submission and contact you shortly to discuss the next steps.\n\nFor assistance, contact helpdesk@myampcg.online.\n\nBest regards,\nThe AMPCG Team`
                };
                const emailResult = await emailService.sendEmail(state.emailServiceEndpoint, emailPayload);
                if (emailResult.success) {
                    addNotification({ id: `lead-email-sent-${newLead.id}`, text: `Confirmation email sent to ${newLead.fullName}.`, type: 'info' });
                    logAction('Email', `Sent intake confirmation to ${newLead.email}.`);
                } else {
                    throw new Error(emailResult.message || 'Failed to send confirmation email.');
                }
            }

        } catch (error) {
            console.error('Error in lead submission process:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
            addNotification({ id: `lead-submit-fail-${newLead.id}`, text: `Failed to fully process lead: ${errorMessage}`, type: 'warning' });
            logAction('Leads', `Error processing lead ${newLead.fullName}: ${errorMessage}`);
        }
    } else {
        addNotification({ id: `lead-submit-warn-${newLead.id}`, text: 'Lead saved locally, but backend service is not configured.', type: 'warning' });
    }
  };

  const handleIrReportSubmit = async (reportData: Omit<IRReport, 'id' | 'submittedBy' | 'reportDate'>): Promise<{success: boolean, message: string}> => {
    if (!state?.sheetsServiceEndpoint || !currentUser) {
        return { success: false, message: 'Service not configured.' };
    }

    const newReport: IRReport = {
        ...reportData,
        id: `IR-${Date.now()}`,
        submittedBy: currentUser.name,
        reportDate: new Date().toISOString(),
    };

    const sheetResult = await appendIrReportToSheet(state.sheetsServiceEndpoint, newReport);

    if (sheetResult.success) {
        setState(s => s ? { ...s, irReports: [newReport, ...s.irReports] } : null);
        logAction('IR Report', `Submitted IR Report: "${newReport.subject}"`);
        pushSystemEmail({
            subject: `[IR REPORT] Incident Report Submitted: ${newReport.subject}`,
            body: `Incident report submitted by ${currentUser.name} for incident date ${newReport.incidentDate}.\n\nDetails:\n${newReport.details}`,
            category: 'IR Report',
            notificationText: `System Update: IR Report "${newReport.subject}" submitted.`,
            notificationType: 'info',
            linkAction: 'toggleIrReportSpreadsheet',
            linkText: 'View IR Reports',
        });

        if (state.emailServiceEndpoint) {
            try {
                let emailAttachment: emailService.EmailPayload['attachment'];
                if (newReport.attachment && newReport.attachment.content) {
                    const [header, base64] = newReport.attachment.content.split(',');
                    const mimeTypeMatch = header.match(/:(.*?);/);
                    if (base64 && mimeTypeMatch && mimeTypeMatch[1]) {
                        emailAttachment = {
                            filename: newReport.attachment.name,
                            content: base64,
                            mimeType: mimeTypeMatch[1]
                        };
                    }
                }

                const emailResult = await emailService.sendEmail(state.emailServiceEndpoint, {
                    to: state.emailBccAddress || 'helpdesk@myampcg.online',
                    replyTo: 'helpdesk@myampcg.online',
                    subject: `[IR REPORT] New Incident Report Submitted by ${currentUser.name}`,
                    body: `A new incident report has been submitted.\n\nSubject: ${newReport.subject}\nSubmitted By: ${currentUser.name}\nDate of Incident: ${newReport.incidentDate}\n\nDetails:\n${newReport.details}\n\nThis is an automated notification. Please review the IR Log Viewer in the portal for more details.`,
                    attachment: emailAttachment
                });
                if (!emailResult.success) {
                    logAction('Email Failure', `Failed to send IR report notification: ${emailResult.message}`);
                }
            } catch (emailError) {
                 logAction('Email Failure', `Exception while sending IR report notification.`);
            }
        }
        
        return { success: true, message: 'Report submitted successfully! A notification has been sent.' };
    } else {
        return sheetResult;
    }
  };

  const handleCreateWorkflowFromEmail = (email: Email) => {
    if (!state || !currentUser) return;

    const emailSubmissionData: EmailSubmissionData = {
        sender: email.from,
        subject: email.subject,
        body: email.body,
        attachments: [] // Email object doesn't have attachments to pass here.
    };

    const newWorkflowItem: WorkflowItem = {
        id: `wf-email-${Date.now()}`,
        type: 'Email Submission',
        title: `Email from ${email.from}: ${email.subject}`,
        submissionDate: new Date(getAgentSystemDate()).toISOString(),
        status: 'New',
        notes: [{
            timestamp: new Date().toISOString(),
            authorName: 'System',
            note: `Item created from email by ${currentUser.name}.`
        }],
        formData: emailSubmissionData,
        groupId: currentUser.groupId
    };
    
    updateState('workflowItems', [newWorkflowItem, ...state.workflowItems]);
    logAction('Workflow', `Created workflow item from email: "${newWorkflowItem.title}"`);
    addNotification({ id: `wf-created-${newWorkflowItem.id}`, text: 'New workflow item created from email.', type: 'success', link: { action: 'toggleWorkflowInbox', text: 'View Inbox' }});

    // Close email client and open workflow inbox with the new item selected
    setActiveModal('workflowInbox');
    setInitialWorkflowItemId(newWorkflowItem.id);
  };
  
    const handleCommissionRequestSubmit = (item: string, amount: number, clientName: string, serviceDate: string) => {
        if (!state || !currentUser) return;
        const newRequest: CommissionRequest = {
            id: `cr-${Date.now()}`,
            userId: currentUser.id,
            agentName: currentUser.name,
            item,
            amount,
            clientName,
            serviceDate,
            status: 'Pending',
            requestDate: new Date(getAgentSystemDate()).toISOString(),
        };
        setState(prevState => prevState ? { ...prevState, commissionRequests: [newRequest, ...prevState.commissionRequests] } : null);
        logAction('Commissions', `Submitted request for ${item} - $${amount}`);
        addNotification({ id: `comm-req-${newRequest.id}`, text: `Commission request for ${item} submitted for approval.`, type: 'success' });
    };

    const handleAgentCloseoutSubmit = (checklist: CloseoutChecklistItem[], agentNotes: string, agentInitials: string) => {
        if (!state || !currentUser) return;
        const newRequest: CloseoutRequest = {
            id: `co-${Date.now()}`,
            userId: currentUser.id,
            agentName: currentUser.name,
            requestDate: new Date(getAgentSystemDate()).toISOString(),
            status: 'Pending',
            checklist,
            agentNotes,
            agentInitials,
        };
        setState(prevState => prevState ? { ...prevState, closeoutRequests: [newRequest, ...prevState.closeoutRequests] } : null);
        logAction('Closeout', `Submitted weekly closeout report.`);
        addNotification({ id: `closeout-${newRequest.id}`, text: 'Your weekly report has been submitted for supervisor review.', type: 'success' });
    };

    const handleAddHelpdeskTicket = (ticketData: Omit<HelpdeskTicket, 'id' | 'userId' | 'userName' | 'submittedDate' | 'lastUpdatedDate' | 'status' | 'updates'>) => {
        if (!state || !currentUser) return;
        const now = new Date().toISOString();
        const newTicket: HelpdeskTicket = {
            ...ticketData,
            id: `HD-${Date.now()}`,
            userId: currentUser.id,
            userName: currentUser.name,
            submittedDate: now,
            lastUpdatedDate: now,
            status: 'Open',
            updates: [{
                author: 'You',
                message: ticketData.description,
                timestamp: now,
            }]
        };
        setState(prevState => prevState ? { ...prevState, helpdeskTickets: [newTicket, ...prevState.helpdeskTickets] } : null);
        logAction('Helpdesk', `Submitted new ticket #${newTicket.id}: "${ticketData.subject}"`);
        addNotification({ id: `hd-ticket-${newTicket.id}`, text: `Helpdesk ticket #${newTicket.id} has been submitted.`, type: 'success' });
    };
    
    const handleUpdateHelpdeskTicket = (ticketId: string, message: string, newStatus?: HelpdeskTicket['status']) => {
        if (!state) return;
        const updatedTickets = state.helpdeskTickets.map(ticket => {
            if (ticket.id === ticketId) {
                const now = new Date().toISOString();
                const newUpdate = {
                    author: 'You',
                    message: message,
                    timestamp: now,
                };
                return {
                    ...ticket,
                    status: newStatus || 'In Progress', // Re-opening a ticket by replying
                    lastUpdatedDate: now,
                    updates: [...ticket.updates, newUpdate]
                };
            }
            return ticket;
        });
        setState(prevState => prevState ? { ...prevState, helpdeskTickets: updatedTickets } : null);
        logAction('Helpdesk', `Updated ticket #${ticketId}.`);
        addNotification({ id: `hd-update-${ticketId}`, text: `Your reply has been added to ticket #${ticketId}.`, type: 'info' });
    };

    const handleAddTask = (newTaskData: Omit<Task, 'id' | 'userId' | 'createdAt'>) => {
        if (!currentUser || !state) return;
        const newTask: Task = {
            ...newTaskData,
            id: `task-${Date.now()}`,
            userId: currentUser.id,
            createdAt: new Date().toISOString(),
        };
        updateState('tasks', [newTask, ...state.tasks]);
        logAction('Task Manager', `Created new task: "${newTask.title}"`);
        addNotification({ id: `new-task-${newTask.id}`, text: `New task added: ${newTask.title}`, type: 'success' });
    };



  const functionalLock = daysPastDue >= 2;


  const handleGenerateTicFromProfile = (profile: ClientProgramProfile) => {
    setActiveTicProfileId(profile.id);
    setState(prev => {
      if (!prev) return prev;
      const exists = prev.clientProgramProfiles.some(p => p.id === profile.id);
      const nextProfiles = exists ? prev.clientProgramProfiles : [profile, ...prev.clientProgramProfiles];
      let nextManagedFiles = prev.managedFiles;
      if (Array.isArray(profile.generatedAttachments) && profile.generatedAttachments.length > 0) {
        const existingFileIds = new Set(prev.managedFiles.map(f => f.id));
        const missingDocs = profile.generatedAttachments.filter(d => d.id && !existingFileIds.has(d.id));
        if (missingDocs.length > 0) {
          const complianceFolder = prev.folders.find(f => f.name === 'Compliance' && f.parentId === null);
          const nowIso = new Date().toISOString();
          const newFiles: ManagedFile[] = missingDocs.map(doc => ({
            id: doc.id,
            name: doc.filename,
            type: doc.mimeType || 'application/pdf',
            size: doc.size || 0,
            uploadDate: doc.uploadDate || nowIso,
            parentId: complianceFolder ? complianceFolder.id : null,
            content: doc.content,
            signatureDate: doc.signatureDate,
          }));
          nextManagedFiles = [...newFiles, ...prev.managedFiles];
        }
      }
      if (exists && nextManagedFiles === prev.managedFiles) return prev;
      return {
        ...prev,
        clientProgramProfiles: nextProfiles,
        managedFiles: nextManagedFiles,
      };
    });
    const matchedLead = state.leads.find(l => l.id === profile.clientId || (profile.email && l.email.toLowerCase() === profile.email.toLowerCase()));
    const matchedProgram = activePrograms.find(p => p.id === profile.programId);
    const existingDoc = state.lihtcDocuments.find(d =>
      (profile.documents?.ticId && d.fileId === profile.documents.ticId) ||
      (profile.clientFileNumber && d.formData?.clientFileNumber === profile.clientFileNumber)
    );
    if (existingDoc) {
      setEditingTicDocumentId(existingDoc.id);
    } else {
      setEditingTicDocumentId(null);
    }

    const rawTic = existingDoc?.formData || profile.ticData || {};
    const matchedProperty = state.lihtcProperties.find(p =>
      p.id === rawTic.propertyId ||
      p.id === profile.programId ||
      (rawTic.propertyName && p.name.toLowerCase() === String(rawTic.propertyName).toLowerCase()) ||
      (matchedProgram?.name && p.name.toLowerCase() === matchedProgram.name.toLowerCase())
    );

    const headMemberId = rawTic.householdMembers?.[0]?.id || `m-${Date.now()}`;
    const nameParts = (profile.clientName || matchedLead?.fullName || '').trim().split(/\s+/);
    const defaultFirstName = nameParts[0] || '';
    const defaultLastName = nameParts.slice(1).join(' ') || '';

    const normalizedMembers = (rawTic.householdMembers && rawTic.householdMembers.length > 0)
      ? rawTic.householdMembers.map((m: any, idx: number) => ({
          ...m,
          id: m.id || (idx === 0 ? headMemberId : `m-${Date.now()}-${idx}`),
          relationship: idx === 0 ? (m.relationship || 'HEAD') : (m.relationship || ''),
          firstName: m.firstName || (idx === 0 ? defaultFirstName : ''),
          lastName: m.lastName || (idx === 0 ? defaultLastName : ''),
        }))
      : [{
          id: headMemberId,
          relationship: 'HEAD',
          firstName: defaultFirstName,
          lastName: defaultLastName,
          dob: '', studentStatus: 'NA' as const, ssnLastFour: '', sex: '' as const, ethnicity: '' as const, race: [], disabled: '' as const
        }];

    const memberIds = new Set(normalizedMembers.map((m: any) => m.id));
    const fallbackAnnualIncome = Number(rawTic.annualIncome) || 0;
    const normalizedIncomes = (rawTic.incomes && rawTic.incomes.length > 0)
      ? normalizedMembers.map((m: any, idx: number) => {
          const direct = rawTic.incomes.find((inc: any) => inc.memberId === m.id);
          if (direct) return direct;
          const byIdx = rawTic.incomes[idx];
          if (byIdx && !memberIds.has(byIdx.memberId)) {
            return { ...byIdx, memberId: m.id };
          }
          return {
            memberId: m.id,
            employmentWages: idx === 0 ? fallbackAnnualIncome : 0,
            socSecurityPensions: 0,
            publicAssistance: 0,
            otherIncome: 0
          };
        })
      : [{
          memberId: normalizedMembers[0].id,
          employmentWages: fallbackAnnualIncome,
          socSecurityPensions: 0,
          publicAssistance: 0,
          otherIncome: 0
        }];

    const fallbackTotalAssets = Number(rawTic.totalAssets) || 0;
    const normalizedAssets = (rawTic.assets && rawTic.assets.length > 0)
      ? rawTic.assets.map((a: any) => ({
          ...a,
          id: a.id || `a-${Date.now()}`,
          memberId: memberIds.has(a.memberId) ? a.memberId : normalizedMembers[0].id
        }))
      : (fallbackTotalAssets > 0
          ? [{
              id: `a-${Date.now()}`,
              memberId: normalizedMembers[0].id,
              type: 'Checking',
              cd: '' as const,
              nr: '' as const,
              cashValue: fallbackTotalAssets,
              ai: 0
            }]
          : []);

    const todayStr = new Date().toISOString().split('T')[0];
    const data: LihtcTicFormData = {
        clientFileNumber: profile.clientFileNumber,
        certificationOption: rawTic.certificationOption || 'Initial Certification',
        otherTransferUnit: rawTic.otherTransferUnit || '',
        effectiveDate: rawTic.effectiveDate || rawTic.moveInDate || todayStr,
        moveInDate: rawTic.moveInDate || todayStr,
        propertyId: matchedProperty?.id || (rawTic.propertyId && state.lihtcProperties.some(p => p.id === rawTic.propertyId) ? rawTic.propertyId : ''),
        propertyName: rawTic.propertyName || matchedProperty?.name || matchedProgram?.name || '',
        county: rawTic.county || '',
        bin: rawTic.bin || '',
        cmts: rawTic.cmts || '',
        unitNumber: rawTic.unitNumber || '',
        bedrooms: rawTic.bedrooms || '',
        address: rawTic.address || matchedProperty?.address || '',
        householdMembers: normalizedMembers,
        incomes: normalizedIncomes,
        assets: normalizedAssets,
        totalNonNecessaryPersonalProperty: rawTic.totalNonNecessaryPersonalProperty || 0,
        currentIncomeLimit: rawTic.currentIncomeLimit || 0,
        programSelections: rawTic.programSelections || {},
        isOverIncome: !!rawTic.isOverIncome,
        tenantPaidRent: rawTic.tenantPaidRent || 0,
        utilityAllowance: rawTic.utilityAllowance || 0,
        rentalAssistance: rawTic.rentalAssistance || 0,
        otherFees: rawTic.otherFees || 0,
        applicableRentLimit: rawTic.applicableRentLimit || 0,
        isFederalAssistance: rawTic.isFederalAssistance || 'No',
        federalAssistanceType: rawTic.federalAssistanceType || '',
        otherFederalAssistance: rawTic.otherFederalAssistance || '',
        areAllFullTimeStudents: rawTic.areAllFullTimeStudents || 'No',
        studentExplanationCode: rawTic.studentExplanationCode || '',
        studentExplanationDocAttached: !!rawTic.studentExplanationDocAttached,
        doNotWishToFurnishDemographics: !!rawTic.doNotWishToFurnishDemographics,
        tenantSignatureDates: rawTic.tenantSignatureDates || [],
        ownerSignatureDate: rawTic.ownerSignatureDate || '',
        incomeWorksheets: rawTic.incomeWorksheets || [],
        tenantSignatureUrl: profile.signatureDataUrl || rawTic.tenantSignatureUrl,
        applicationType: rawTic.applicationType,
        submitterInfo: rawTic.submitterInfo || profile.submitterInfo,
        employmentInfo: rawTic.employmentInfo || profile.employmentInfo,
        tosAgreement: rawTic.tosAgreement || profile.tosAgreement,
        certificationChecklist: rawTic.certificationChecklist || profile.certificationChecklist,
        needsClientSignature: Boolean(profile.needsClientSignature || rawTic.needsClientSignature),
    };

    setTicToView({ data, doc: existingDoc, isSupervisorReview: false, profileId: profile.id });
    setActiveModal('viewTic');
  };

  const handleTicFileCreated = (file: ManagedFile, ticData: LihtcTicFormData, docIdToUpdate?: string | null, profileId?: string) => {

    if (!currentUser) return;

    const nowIso = new Date().toISOString();
    const resolvedProfileId = profileId || activeTicProfileId || undefined;
    const matchedProfile = (state.clientProgramProfiles || []).find(
      (p) =>
        (resolvedProfileId && p.id === resolvedProfileId) ||
        (ticData.clientFileNumber && p.clientFileNumber === ticData.clientFileNumber)
    );
    const effectiveCf = ticData.clientFileNumber || matchedProfile?.clientFileNumber || '';
    const unitLower = (ticData.unitNumber || '').trim().toLowerCase();
    const hasRealUnit = Boolean(unitLower && !['tbd', 'n/a', 'na', 'pending', 'none', '-'].includes(unitLower));
    const headLastLower = (ticData.householdMembers?.[0]?.lastName || '').trim().toLowerCase();

    const existingDocToOverwrite = (state.lihtcDocuments || []).find(
      (d) =>
        (docIdToUpdate && d.id === docIdToUpdate) ||
        (effectiveCf && d.data?.clientFileNumber === effectiveCf) ||
        (matchedProfile?.combinedPacketFileId && d.fileId === matchedProfile.combinedPacketFileId) ||
        (matchedProfile?.documents?.ticId && d.fileId === matchedProfile.documents.ticId) ||
        (hasRealUnit &&
          d.documentType === 'TIC' &&
          d.propertyId === ticData.propertyId &&
          (d.unitId === ticData.unitNumber || d.unitNumber === ticData.unitNumber) &&
          (!headLastLower || (d.lastName || '').trim().toLowerCase() === headLastLower))
    );

    let complianceFolder = state.folders.find(f => f.name === 'Compliance' && f.parentId === null);
    let complianceFolderId = complianceFolder ? complianceFolder.id : `folder-compliance-${Date.now()}`;
    const folderCreated = !complianceFolder;
    const newFolder = folderCreated ? { id: complianceFolderId, name: 'Compliance', parentId: null } : null;
    file.parentId = complianceFolderId;

    if (matchedProfile?.clientFileNumber) {
      file.name = `${matchedProfile.clientFileNumber}_TIC_${(ticData.propertyName || 'Property').replace(/\s/g, '_')}_${ticData.unitNumber || 'Unit'}.pdf`;
    }
    const todayStr = new Date().toLocaleDateString('en-US');
    if (!file.uploadDate) file.uploadDate = todayStr;
    if (!file.signatureDate) file.signatureDate = ticData.tenantSignatureDates?.[0] || todayStr;

    const propertyMap = state.lihtcProperties.reduce((map, prop) => {
      map[prop.id] = prop;
      return map;
    }, {} as Record<string, LihtcProperty>);

    const targetDocId = existingDocToOverwrite?.id || `doc-${Date.now()}`;
    const wasSubmittedPreviously = Boolean(existingDocToOverwrite?.submittedToCompliance || matchedProfile?.submittedToCompliance);
    const totalIncomeVal = (ticData.incomes || []).reduce((acc, i) => acc + (i.employmentWages || 0) + (i.socSecurityPensions || 0) + (i.publicAssistance || 0) + (i.otherIncome || 0), 0);
    const totalAssetsVal = (ticData.assets || []).reduce((acc, a) => acc + (a.cashValue || 0), 0);

    const nextDoc: LihtcDocument = existingDocToOverwrite
      ? {
          ...existingDocToOverwrite,
          propertyId: ticData.propertyId || existingDocToOverwrite.propertyId,
          fileId: file.id,
          formData: { ...ticData, clientFileNumber: effectiveCf || ticData.clientFileNumber },
          status: 'Pending Review',
          effectiveDate: ticData.effectiveDate || existingDocToOverwrite.effectiveDate,
          uploadDate: nowIso,
          notes: `[${new Date().toLocaleString()}] ${currentUser.name}: Generated updated TIC & overwrote previous submitted application packet for Unit ${ticData.unitNumber || 'N/A'}.\n---\n${existingDocToOverwrite.notes || ''}`.substring(0, 1500),
          unitId: ticData.unitNumber || existingDocToOverwrite.unitId,
          unitNumber: ticData.unitNumber || existingDocToOverwrite.unitNumber,
          lastName: ticData.householdMembers[0]?.lastName || existingDocToOverwrite.lastName,
          data: effectiveCf ? { ...(existingDocToOverwrite.data || {}), clientFileNumber: effectiveCf } : existingDocToOverwrite.data,
          correctionItems: undefined,
          correctionNotes: undefined,
          complianceReviewedAt: undefined,
          complianceReviewedBy: undefined,
          submittedToCompliance: wasSubmittedPreviously,
          submittedToComplianceAt: wasSubmittedPreviously ? nowIso : existingDocToOverwrite.submittedToComplianceAt,
          submittedToComplianceBy: wasSubmittedPreviously ? currentUser.name : existingDocToOverwrite.submittedToComplianceBy,
        }
      : {
          id: targetDocId,
          propertyId: ticData.propertyId,
          fileId: file.id,
          documentType: 'TIC',
          effectiveDate: ticData.effectiveDate,
          uploadDate: nowIso,
          status: 'Pending Review',
          submittedToCompliance: false,
          needsClientSignature: Boolean(ticData.needsClientSignature),
          notes: `TIC saved to File Manager for Unit ${ticData.unitNumber}. ${ticData.householdMembers.length} members.`,
          submittedByUserId: currentUser.id,
          submittedByUserName: currentUser.name,
          unitId: ticData.unitNumber,
          unitNumber: ticData.unitNumber,
          lastName: ticData.householdMembers[0]?.lastName,
          data: effectiveCf ? { clientFileNumber: effectiveCf } : undefined,
          certificationType: (() => {
            switch (ticData.certificationOption) {
              case 'Initial Certification': return 'Initial';
              case 'Recertification': return 'Annual Recertification';
              case 'Other': return 'Other';
              default: return '' as CertificationType;
            }
          })(),
          formData: ticData,
        };

    const oldFileIdToRemove = existingDocToOverwrite?.fileId && existingDocToOverwrite.fileId !== file.id
      ? existingDocToOverwrite.fileId
      : matchedProfile?.documents?.ticId && matchedProfile.documents.ticId !== file.id
      ? matchedProfile.documents.ticId
      : undefined;

    setState((prev) => {
      if (!prev) return prev;
      const timestamp = new Date().toLocaleString();
      const logNote = `[${timestamp}] System: Tenant Income Certification (TIC) document signed, generated and saved (overwriting prior packet version) for Unit ${ticData.unitNumber || 'N/A'}.\n`;

      const oldIdsForMatchedProfile = new Set<string>();
      if (oldFileIdToRemove) oldIdsForMatchedProfile.add(oldFileIdToRemove);
      if (matchedProfile?.combinedPacketFileId && matchedProfile.combinedPacketFileId !== file.id) {
        oldIdsForMatchedProfile.add(matchedProfile.combinedPacketFileId);
      }
      if (matchedProfile?.documents?.ticId && matchedProfile.documents.ticId !== file.id) {
        oldIdsForMatchedProfile.add(matchedProfile.documents.ticId);
      }

      const otherReferencedIds = new Set<string>();
      (prev.lihtcDocuments || []).forEach((d) => {
        if (d.id !== targetDocId && !(effectiveCf && (d.data?.clientFileNumber || '').trim() === effectiveCf) && d.fileId) {
          otherReferencedIds.add(d.fileId);
        }
      });
      (prev.clientProgramProfiles || []).forEach((p) => {
        if (matchedProfile && p.id === matchedProfile.id) return;
        if (p.combinedPacketFileId) otherReferencedIds.add(p.combinedPacketFileId);
        if (p.documents?.ticId) otherReferencedIds.add(p.documents.ticId);
        (p.generatedAttachments || []).forEach((a) => {
          if (a.id) otherReferencedIds.add(a.id);
        });
      });

      const filteredFiles = (prev.managedFiles || []).filter(
        (f) => f.id !== file.id && !(oldIdsForMatchedProfile.has(f.id) && !otherReferencedIds.has(f.id))
      );

      const nextDocs = [
        nextDoc,
        ...(prev.lihtcDocuments || []).filter(
          (d) =>
            d.id !== targetDocId &&
            !(effectiveCf && (d.data?.clientFileNumber || '').trim() === effectiveCf)
        ),
      ];

      const singleCompletePacketAttachment: GeneratedAttachmentDoc = {
        id: file.id,
        order: 1,
        key: 'combined_packet',
        title: `Complete Packet — ${file.name}`,
        filename: file.name,
        mimeType: file.type || 'application/pdf',
        size: file.size || 0,
        content: file.content || '',
        isCombinedPacket: true,
        uploadDate: nowIso,
      };

      const nextProfiles = (prev.clientProgramProfiles || []).map((p) => {
        const isMatch =
          (resolvedProfileId && p.id === resolvedProfileId) ||
          (effectiveCf && p.clientFileNumber === effectiveCf) ||
          (existingDocToOverwrite?.fileId && (p.documents?.ticId === existingDocToOverwrite.fileId || p.combinedPacketFileId === existingDocToOverwrite.fileId));
        if (!isMatch) return p;
        return {
          ...p,
          status: p.submittedToCompliance ? ('Compliance Review' as const) : p.status,
          submittedToComplianceAt: p.submittedToCompliance ? nowIso : p.submittedToComplianceAt,
          submittedToComplianceBy: p.submittedToCompliance ? currentUser.name : p.submittedToComplianceBy,
          complianceReviewedAt: p.submittedToCompliance ? undefined : p.complianceReviewedAt,
          complianceReviewedBy: p.submittedToCompliance ? undefined : p.complianceReviewedBy,
          complianceCorrectionItems: undefined,
          complianceCorrectionNotes: undefined,
          combinedPacketFileId: file.id,
          generatedAttachments: [singleCompletePacketAttachment],
          documents: {
            ...(p.documents || { app: false, tic: false, qualificationDocs: false, consentToRelease: false, programGuidelines: false, acceptanceOfProgramRules: false }),
            tic: true,
            ticId: file.id,
            otherDocumentIds: [],
          },
          ticData: {
            ...ticData,
            clientFileNumber: p.clientFileNumber || effectiveCf,
            householdSize: ticData.householdMembers?.length || 1,
            annualIncome: totalIncomeVal,
            totalAssets: totalAssetsVal,
          },
          notes: `${p.notes || ''}${logNote}`,
        };
      });

      return {
        ...prev,
        folders: folderCreated && newFolder ? [...(prev.folders || []), newFolder] : prev.folders,
        managedFiles: [file, ...filteredFiles],
        lihtcDocuments: nextDocs,
        clientProgramProfiles: nextProfiles,
      };
    });

    if (resolvedProfileId && (matchedProfile?.submittedViaExternalLink || resolvedProfileId.startsWith('cp-ext-'))) {
      fetch(`/api/public/tic-applications/${encodeURIComponent(resolvedProfileId)}/link-tic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticId: file.id,
          ticData,
          agentName: currentUser.name,
          agentEmpId: currentUser.empId,
        }),
      }).catch(() => {});
    }

    addNotification({
      id: `tic-submitted-${nextDoc.id}`,
      text: `${existingDocToOverwrite ? 'Updated TIC overwrote previous packet' : 'New TIC'} for ${propertyMap[ticData.propertyId]?.name || ticData.propertyName || 'Property'} Unit ${ticData.unitNumber} saved for review.`,
      type: 'success',
      link: { action: 'toggleTicReport', text: 'View Report' },
      userId: currentUser.id,
    });

    state.users.forEach(user => {
      if (user.role === 'admin' && user.id !== currentUser.id) {
        addNotification({
          id: `tic-review-needed-${nextDoc.id}-for-${user.id}`,
          text: `${existingDocToOverwrite ? 'Updated TIC packet' : 'A new TIC'} for Unit ${ticData.unitNumber} from ${currentUser.name} is ready for review.`,
          type: 'info',
          link: { action: 'toggleComplianceAdmin', text: 'Open Dashboard' },
          userId: user.id
        });
      }
    });
    playNotificationSound();
    pushSystemEmail({
      subject: `${existingDocToOverwrite ? '[Packet Updated]' : '[Packet Generated]'} TIC for ${propertyMap[ticData.propertyId]?.name || ticData.propertyName || 'Property'} Unit ${ticData.unitNumber || 'N/A'}`,
      body: `User: ${currentUser.name}\nClient File: ${effectiveCf || nextDoc.id}\nAction: ${existingDocToOverwrite ? 'Overwrote previous packet version' : 'Generated new TIC packet'}\nStatus: Pending Review`,
      category: 'Compliance Packet',
      notificationText: `${existingDocToOverwrite ? 'Updated TIC overwrote previous packet' : 'New TIC generated'} for Unit ${ticData.unitNumber || 'N/A'}.`,
      notificationType: 'success',
      linkAction: 'toggleTicReport',
      linkText: 'View Packet Report',
    });
    setActiveModal(null);
    setTicToView(null);
  };

  const handleLihtcDocumentUpload = async (docData: Omit<LihtcDocument, 'id' | 'fileId' | 'uploadDate'>, attachment: { type: 'new', file: File | null } | { type: 'existing', fileId: string }) => {
    if (!state || !currentUser) return;

    const nowIso = new Date().toISOString();
    const timestamp = new Date().toLocaleString();
    const docCf = (docData.data?.clientFileNumber || '').trim();
    const unitNorm = (docData.unitId || docData.unitNumber || '').trim().toLowerCase();
    const hasRealUnit = Boolean(unitNorm && !['tbd', 'n/a', 'na', 'pending', 'none', '-'].includes(unitNorm));
    const docLastLower = (docData.lastName || '').trim().toLowerCase();

    const preMatchedDoc = (state.lihtcDocuments || []).find(
      (d) =>
        (docCf && (d.data?.clientFileNumber || d.formData?.clientFileNumber || '').trim() === docCf) ||
        (hasRealUnit &&
          d.propertyId === docData.propertyId &&
          (d.unitId === docData.unitId || d.unitNumber === docData.unitId) &&
          d.documentType === docData.documentType)
    );
    const preMatchedProfile = (state.clientProgramProfiles || []).find((p) => {
      const pUnitLower = (p.ticData?.unitNumber || '').trim().toLowerCase();
      const pPropId = p.ticData?.propertyId || p.programId;
      return (
        (docCf && p.clientFileNumber === docCf) ||
        (preMatchedDoc?.fileId && (p.documents?.ticId === preMatchedDoc.fileId || p.combinedPacketFileId === preMatchedDoc.fileId)) ||
        (hasRealUnit &&
          pUnitLower === unitNorm &&
          (!docData.propertyId || !pPropId || pPropId === docData.propertyId)) ||
        (!docCf &&
          !hasRealUnit &&
          Boolean(docLastLower) &&
          Boolean(p.clientName?.toLowerCase().includes(docLastLower)) &&
          (!docData.propertyId || !pPropId || pPropId === docData.propertyId))
      );
    });

    let fileId = '';
    let newFileObj: ManagedFile | null = null;

    if (attachment.type === 'existing') {
        fileId = attachment.fileId;
        const alreadyAttachedToRow = Boolean(
          fileId &&
          (preMatchedProfile?.combinedPacketFileId === fileId ||
            preMatchedProfile?.documents?.ticId === fileId ||
            preMatchedDoc?.fileId === fileId)
        );
        if (alreadyAttachedToRow) {
            addToast({
              message: 'Duplicate attachment blocked: this Complete Packet PDF is already attached to this client row.',
              type: 'warning',
            });
            addNotification({
              id: `dup-upload-${Date.now()}`,
              text: 'Duplicate attachment blocked: upload a newly revised Complete Packet PDF instead.',
              type: 'warning',
              userId: currentUser.id,
            });
            return;
        }
    } else if (attachment.type === 'new' && attachment.file) {
        const isPdfFile =
          attachment.file.type === 'application/pdf' ||
          /\.pdf$/i.test(attachment.file.name || '');
        if (!isPdfFile) {
            addToast({
              message: 'Complete Packet uploads must be a single combined PDF file.',
              type: 'warning',
            });
            return;
        }
        try {
            const base64Content = await emailService.blobToBase64(attachment.file);
            const dataUrl = `data:${attachment.file.type || 'application/pdf'};base64,${base64Content}`;
            const incomingNameLower = attachment.file.name.trim().toLowerCase();
            const incomingSize = attachment.file.size;

            const duplicateContentFile = (state.managedFiles || []).find(
              (f) => f.content && f.content === dataUrl
            );
            const rowFileIds = new Set<string>(
              [
                preMatchedProfile?.combinedPacketFileId,
                preMatchedProfile?.documents?.ticId,
                preMatchedDoc?.fileId,
                ...(preMatchedProfile?.generatedAttachments || []).map((a) => a.id),
              ].filter((id): id is string => Boolean(id))
            );
            const duplicateRowFile = (state.managedFiles || []).find(
              (f) =>
                rowFileIds.has(f.id) &&
                f.name.trim().toLowerCase() === incomingNameLower &&
                f.size === incomingSize
            );

            if (duplicateContentFile || duplicateRowFile) {
                addToast({
                  message: `Duplicate attachment blocked: "${attachment.file.name}" has already been uploaded.`,
                  type: 'warning',
                });
                addNotification({
                  id: `dup-upload-${Date.now()}`,
                  text: `Duplicate attachment blocked: "${attachment.file.name}" is identical to an existing uploaded PDF.`,
                  type: 'warning',
                  userId: currentUser.id,
                });
                return;
            }

            newFileObj = {
                id: `file-lihtc-${Date.now()}`,
                name: attachment.file.name,
                type: attachment.file.type || 'application/pdf',
                size: attachment.file.size,
                uploadDate: nowIso,
                content: dataUrl,
                parentId: null
            };
            fileId = newFileObj.id;
        } catch (error) {
            console.error("Error processing file upload:", error);
            addNotification({ id: `upload-err-${Date.now()}`, text: 'Failed to process file upload.', type: 'warning' });
            return;
        }
    }

    if (!fileId) {
        addToast({
          message: 'No attachment provided — submissions without a Complete Packet PDF are not displayed on reports.',
          type: 'warning',
        });
        return;
    }

    // Atomic State Update to ensure everything stays in sync and replaces the previous Complete Packet cleanly
    setState(prevState => {
        if (!prevState) return null;
        
        let nextFolders = [...prevState.folders];
        let nextFiles = [...prevState.managedFiles];
        let nextDocs = [...prevState.lihtcDocuments];
        const nextWorkLogs = [...prevState.workLogs];
        const nextWorkflowItems = [...prevState.workflowItems];
        
        let targetFolderId: string | null = null;

        if (docData.status === 'Approved') {
             const approvedFolderName = "Approved Compliance Documents";
             const existingFolder = nextFolders.find(f => f.name === approvedFolderName && f.parentId === null);
             if (existingFolder) {
                 targetFolderId = existingFolder.id;
             } else {
                 const newFolder = { id: `folder-approved-compliance-${Date.now()}`, name: approvedFolderName, parentId: null };
                 nextFolders.push(newFolder);
                 targetFolderId = newFolder.id;
             }
             
             const property = prevState.lihtcProperties.find(p => p.id === docData.propertyId);
             nextWorkLogs.unshift({
                 id: Date.now(),
                 task: `Uploaded Approved Complete Packet for ${property?.name || 'Property'} - Unit ${docData.unitId || 'N/A'}`,
                 time: '15m',
                 timestamp: nowIso
             });
        } else {
             const complianceFolder = nextFolders.find(f => f.name === 'Compliance' && f.parentId === null);
             if (complianceFolder) {
                 targetFolderId = complianceFolder.id;
             } else {
                 const newFolder = { id: `folder-compliance-${Date.now()}`, name: 'Compliance', parentId: null };
                 nextFolders.push(newFolder);
                 targetFolderId = newFolder.id;
             }
        }

        const matchedDocsForClient = nextDocs.filter(
          (d) =>
            (docCf && (d.data?.clientFileNumber || d.formData?.clientFileNumber || '').trim() === docCf) ||
            (hasRealUnit &&
              d.propertyId === docData.propertyId &&
              (d.unitId === docData.unitId || d.unitNumber === docData.unitId) &&
              d.documentType === docData.documentType)
        );
        const existingMatch = matchedDocsForClient[0];
        const supersededDocIds = new Set(matchedDocsForClient.map((d) => d.id));
        const supersededFileIds = new Set<string>(
          matchedDocsForClient.map((d) => d.fileId).filter((id): id is string => Boolean(id) && id !== fileId)
        );

        const matchedProfileIds = new Set<string>();
        (prevState.clientProgramProfiles || []).forEach((p) => {
          const pUnitLower = (p.ticData?.unitNumber || '').trim().toLowerCase();
          const pPropId = p.ticData?.propertyId || p.programId;
          const isMatch =
            (docCf && p.clientFileNumber === docCf) ||
            (existingMatch?.fileId && (p.documents?.ticId === existingMatch.fileId || p.combinedPacketFileId === existingMatch.fileId)) ||
            (hasRealUnit &&
              pUnitLower === unitNorm &&
              (!docData.propertyId || !pPropId || pPropId === docData.propertyId)) ||
            (!docCf &&
              !hasRealUnit &&
              Boolean(docLastLower) &&
              Boolean(p.clientName?.toLowerCase().includes(docLastLower)) &&
              (!docData.propertyId || !pPropId || pPropId === docData.propertyId));
          if (isMatch) {
            matchedProfileIds.add(p.id);
            if (p.combinedPacketFileId && p.combinedPacketFileId !== fileId) supersededFileIds.add(p.combinedPacketFileId);
            if (p.documents?.ticId && p.documents.ticId !== fileId) supersededFileIds.add(p.documents.ticId);
            (p.documents?.otherDocumentIds || []).forEach((id) => {
              if (id && id !== fileId) supersededFileIds.add(id);
            });
            (p.generatedAttachments || []).forEach((a) => {
              if (a.id && a.id !== fileId) supersededFileIds.add(a.id);
            });
          }
        });

        const stillReferencedElsewhere = new Set<string>();
        nextDocs.forEach((d) => {
          if (!supersededDocIds.has(d.id) && d.fileId) stillReferencedElsewhere.add(d.fileId);
        });
        (prevState.clientProgramProfiles || []).forEach((p) => {
          if (matchedProfileIds.has(p.id)) return;
          if (p.combinedPacketFileId) stillReferencedElsewhere.add(p.combinedPacketFileId);
          if (p.documents?.ticId) stillReferencedElsewhere.add(p.documents.ticId);
          (p.documents?.otherDocumentIds || []).forEach((id) => stillReferencedElsewhere.add(id));
          (p.generatedAttachments || []).forEach((a) => {
            if (a.id) stillReferencedElsewhere.add(a.id);
          });
        });

        nextFiles = nextFiles.filter(
          (f) => f.id !== fileId && !(supersededFileIds.has(f.id) && !stillReferencedElsewhere.has(f.id))
        );
        if (newFileObj) {
            newFileObj.parentId = targetFolderId;
            nextFiles.unshift(newFileObj);
        }

        const savedDoc: LihtcDocument = existingMatch
          ? {
              ...existingMatch,
              ...docData,
              id: existingMatch.id,
              fileId,
              uploadDate: nowIso,
              status: docData.status === 'Approved' ? 'Approved' : 'Pending Review',
              submittedByUserName: currentUser.name,
              submittedToCompliance: docData.status !== 'Approved',
              submittedToComplianceAt: docData.status === 'Approved' ? existingMatch.submittedToComplianceAt : nowIso,
              complianceReviewedAt: docData.status === 'Approved' ? nowIso : undefined,
              complianceReviewedBy: docData.status === 'Approved' ? currentUser.name : undefined,
              correctionItems: undefined,
              correctionNotes: undefined,
              notes: `[${timestamp}] ${currentUser.name}: Uploaded new Complete Packet PDF (replaced previous packet).\n${docData.notes ? `${docData.notes}\n` : ''}---\n${existingMatch.notes || ''}`,
            }
          : {
              ...docData,
              id: `doc-${Date.now()}`,
              fileId,
              uploadDate: nowIso,
              status: docData.status === 'Approved' ? 'Approved' : 'Pending Review',
              submittedToCompliance: docData.status !== 'Approved',
              submittedToComplianceAt: docData.status === 'Approved' ? undefined : nowIso,
              submittedByUserName: currentUser.name,
            };

        nextDocs = [
          savedDoc,
          ...nextDocs.filter((d) => !supersededDocIds.has(d.id)),
        ];

        const attachedManagedFile = newFileObj || nextFiles.find((f) => f.id === fileId);

        const nextProfiles = (prevState.clientProgramProfiles || []).map((p) => {
            if (!matchedProfileIds.has(p.id)) return p;

            const singlePacketAttachment: GeneratedAttachmentDoc | null = fileId
              ? {
                  id: fileId,
                  order: 1,
                  key: 'combined_packet',
                  title: `Complete Packet — ${attachedManagedFile?.name || `${docData.documentType}.pdf`}`,
                  filename: attachedManagedFile?.name || `${docData.documentType}.pdf`,
                  mimeType: attachedManagedFile?.type || 'application/pdf',
                  size: attachedManagedFile?.size || 0,
                  content: attachedManagedFile?.content || '',
                  isCombinedPacket: true,
                  uploadDate: nowIso,
                }
              : null;

            return {
              ...p,
              status: docData.status === 'Approved' ? ('Approved' as const) : ('Compliance Review' as const),
              submittedToCompliance: true,
              submittedToComplianceAt: nowIso,
              submittedToComplianceBy: currentUser.name,
              complianceReviewedAt: docData.status === 'Approved' ? nowIso : undefined,
              complianceReviewedBy: docData.status === 'Approved' ? currentUser.name : undefined,
              complianceCorrectionItems: undefined,
              complianceCorrectionNotes: undefined,
              combinedPacketFileId: fileId || p.combinedPacketFileId,
              generatedAttachments: singlePacketAttachment ? [singlePacketAttachment] : p.generatedAttachments,
              documents: {
                ...(p.documents || { app: false, tic: false, qualificationDocs: false, consentToRelease: false, programGuidelines: false, acceptanceOfProgramRules: false }),
                tic: true,
                ...(fileId ? { ticId: fileId } : {}),
                otherDocumentIds: [],
              },
              notes: `${p.notes || ''}[${timestamp}] ${currentUser.name}: Uploaded Complete Packet PDF${attachedManagedFile?.name ? ` (${attachedManagedFile.name})` : ''} replacing any prior packet on this compliance row.\n`,
            };
        });
        
        // Create Workflow Item
        const property = prevState.lihtcProperties.find(p => p.id === docData.propertyId);
        const newWorkflowItem: WorkflowItem = {
            id: `wf-tic-${savedDoc.id}-${Date.now()}`,
            type: 'Imported Task',
            title: `${docData.documentType}: ${property?.name || 'Unknown'} - Unit ${docData.unitId || 'N/A'}`,
            submissionDate: nowIso,
            status: docData.status === 'Approved' ? 'Completed' : 'New',
            claimedBy: docData.status === 'Approved' ? currentUser.id : undefined,
            claimedByName: docData.status === 'Approved' ? currentUser.name : undefined,
            notes: [{
                timestamp: nowIso,
                authorName: 'System',
                note: `Automatically created via ${docData.documentType} Upload${existingMatch ? ' (Overwrote Previous)' : ''}. Status: ${savedDoc.status}`
            }],
            formData: {
                fileStatus: savedDoc.status,
                timestamp: nowIso,
                emailAddress: currentUser.email || '',
                agentRepNumber: currentUser.empId,
                locationSite: property?.name || '',
                commentsNotes: docData.notes || '',
                attachments: newFileObj ? newFileObj.name : 'Existing File',
                column8: ''
            }
        };
        nextWorkflowItems.unshift(newWorkflowItem);

        return {
            ...prevState,
            folders: nextFolders,
            managedFiles: nextFiles,
            lihtcDocuments: nextDocs,
            clientProgramProfiles: nextProfiles,
            workLogs: nextWorkLogs,
            workflowItems: nextWorkflowItems
        };
    });
    
    // Notifications
    addNotification({
        id: `lihtc-doc-${Date.now()}`,
        text: `Compliance document saved: ${docData.documentType}`,
        type: 'success',
        userId: currentUser.id
    });
    logAction('Compliance', `Uploaded document ${docData.documentType} for property ${docData.propertyId}`);

    // Notify Admins
    state.users.forEach(user => {
        if (user.role === 'admin' && user.id !== currentUser.id) {
            addNotification({
                id: `lihtc-review-${Date.now()}-for-${user.id}`,
                text: `New Compliance Upload: ${docData.documentType} for Unit ${docData.unitId || 'N/A'} submitted by ${currentUser.name}.`,
                type: 'info',
                link: { action: 'toggleComplianceAdmin', text: 'Review' },
                userId: user.id
            });
        }
    });
    
    setActiveModal(null);
  };

  const handleSaveTicDataFromViewer = (updatedTicData: LihtcTicFormData, targetProfileId?: string, targetDocId?: string | null) => {
    const resolvedProfileId = targetProfileId || activeTicProfileId || undefined;
    const totalIncomeVal = (updatedTicData.incomes || []).reduce(
      (acc, i) => acc + (i.employmentWages || 0) + (i.socSecurityPensions || 0) + (i.publicAssistance || 0) + (i.otherIncome || 0),
      0
    );
    const totalAssetsVal = (updatedTicData.assets || []).reduce((acc, a) => acc + (a.cashValue || 0), 0);
    const headLastName = updatedTicData.householdMembers?.[0]?.lastName;

    setTicToView((prev) => (prev ? { ...prev, data: updatedTicData } : null));

    setState((prevState) => {
      if (!prevState) return null;
      const timestamp = new Date().toLocaleString();
      const editLogNote = `[${timestamp}] ${currentUser?.name || 'System'}: Updated HUD Form 0059 TIC fields directly inside Certification Packet (Unit ${updatedTicData.unitNumber || 'N/A'}).\n`;

      const nextProfiles = (prevState.clientProgramProfiles || []).map((p) => {
        const isMatch =
          (resolvedProfileId && p.id === resolvedProfileId) ||
          (updatedTicData.clientFileNumber && p.clientFileNumber === updatedTicData.clientFileNumber);
        if (!isMatch) return p;
        return {
          ...p,
          certificationType: updatedTicData.certificationOption || p.certificationType,
          certificationDate: updatedTicData.effectiveDate || p.certificationDate,
          signatureDataUrl: updatedTicData.tenantSignatureUrl || p.signatureDataUrl,
          needsClientSignature:
            updatedTicData.needsClientSignature !== undefined
              ? Boolean(updatedTicData.needsClientSignature)
              : p.needsClientSignature,
          allFormsSigned:
            updatedTicData.tenantSignatureUrl && updatedTicData.needsClientSignature === false
              ? true
              : p.allFormsSigned,
          documents: {
            ...(p.documents || { app: false, tic: false, qualificationDocs: false, consentToRelease: false, programGuidelines: false, acceptanceOfProgramRules: false }),
            tic: true,
            ...(updatedTicData.tenantSignatureUrl && updatedTicData.needsClientSignature === false
              ? { allDocsSignedByClient: true }
              : {}),
          },
          ticData: {
            ...updatedTicData,
            clientFileNumber: p.clientFileNumber || updatedTicData.clientFileNumber,
            householdSize: updatedTicData.householdMembers?.length || 1,
            annualIncome: totalIncomeVal,
            totalAssets: totalAssetsVal,
          },
          notes: `${p.notes || ''}${editLogNote}`,
        };
      });

      const resolvedDocId = targetDocId || editingTicDocumentId;
      const nextDocs = (prevState.lihtcDocuments || []).map((d) => {
        if (resolvedDocId && d.id === resolvedDocId) {
          return {
            ...d,
            formData: updatedTicData,
            effectiveDate: updatedTicData.effectiveDate || d.effectiveDate,
            unitId: updatedTicData.unitNumber || d.unitId,
            lastName: headLastName || d.lastName,
            propertyId: updatedTicData.propertyId || d.propertyId,
          };
        }
        return d;
      });

      return {
        ...prevState,
        clientProgramProfiles: nextProfiles,
        lihtcDocuments: nextDocs,
      };
    });

    if (resolvedProfileId && (resolvedProfileId.startsWith('cp-ext-') || state?.clientProgramProfiles?.find((p) => p.id === resolvedProfileId)?.submittedViaExternalLink)) {
      const matched = state?.clientProgramProfiles?.find((p) => p.id === resolvedProfileId);
      fetch(`/api/public/tic-applications/${encodeURIComponent(resolvedProfileId)}/link-tic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticId: matched?.documents?.ticId || `tic-${Date.now()}`,
          ticData: updatedTicData,
          agentName: currentUser?.name || 'Compliance Staff',
          agentEmpId: currentUser?.empId || '',
        }),
      }).catch(() => {});
    }

    logAction('Compliance', `Updated HUD Form 0059 TIC fields for ${updatedTicData.clientFileNumber || resolvedProfileId || 'Unit ' + (updatedTicData.unitNumber || 'N/A')}`);
  };

  const handleSaveComplianceReviewFromViewer = (payload: ComplianceReviewSavePayload) => {
    setTicToView((prev) => {
      if (!prev || !prev.doc) return prev;
      return {
        ...prev,
        doc: {
          ...prev.doc,
          complianceReviewMarginChecklist: payload.marginChecklist,
          complianceReviewDocumentNotes: payload.documentNotes,
          complianceReviewNotes: payload.generalNotes,
        },
      };
    });

    setState((prevState) => {
      if (!prevState) return null;
      return {
        ...prevState,
        clientProgramProfiles: (prevState.clientProgramProfiles || []).map((p) =>
          payload.profileId && p.id === payload.profileId
            ? {
                ...p,
                complianceReviewMarginChecklist: payload.marginChecklist,
                complianceReviewDocumentNotes: payload.documentNotes,
                complianceReviewNotes: payload.generalNotes,
              }
            : p
        ),
        lihtcDocuments: (prevState.lihtcDocuments || []).map((d) =>
          payload.docId && d.id === payload.docId
            ? {
                ...d,
                complianceReviewMarginChecklist: payload.marginChecklist,
                complianceReviewDocumentNotes: payload.documentNotes,
                complianceReviewNotes: payload.generalNotes,
              }
            : d
        ),
      };
    });
    logAction('Compliance', `Saved margin audit checklist (${payload.checklistItems?.length || payload.marginChecklist.length} items) & reviewer notes for ${payload.profileId || payload.docId || 'compliance packet'}.`);
  };

  const handleAddClientFileNoteFromViewer = (payload: { profileId?: string; docId?: string; noteText: string }) => {
    const cleaned = (payload.noteText || '').trim();
    if (!cleaned || !currentUser) return;
    const timestamp = new Date().toLocaleString();
    const formattedLine = `[${timestamp}] ${currentUser.name}: ${cleaned}\n`;

    setTicToView((prev) => {
      if (!prev || !prev.doc) return prev;
      return {
        ...prev,
        doc: {
          ...prev.doc,
          notes: `${formattedLine}${prev.doc.notes || ''}`,
        },
      };
    });

    setState((prevState) => {
      if (!prevState) return null;
      return {
        ...prevState,
        clientProgramProfiles: (prevState.clientProgramProfiles || []).map((p) =>
          payload.profileId && p.id === payload.profileId
            ? {
                ...p,
                notes: `${p.notes || ''}${formattedLine}`,
              }
            : p
        ),
        lihtcDocuments: (prevState.lihtcDocuments || []).map((d) =>
          payload.docId && d.id === payload.docId
            ? {
                ...d,
                notes: `${formattedLine}${d.notes || ''}`,
              }
            : d
        ),
      };
    });
    logAction('Compliance', `Added client file note for ${payload.profileId || payload.docId || 'client file'}.`);
  };

  const handleSaveCompiledAttachmentsFromViewer = (payload: CompiledAttachmentsSavePayload) => {
    const nowIso = new Date().toISOString();
    setState((prevState) => {
      if (!prevState) return null;
      const complianceFolder = (prevState.folders || []).find((f) => f.name === 'Compliance' && f.parentId === null);
      const ticGenerated = payload.individualDocs.find((d) => d.key === 'tic_0059');
      const rulesGenerated = payload.individualDocs.find((d) => d.key === 'acceptance_of_program_rules');
      const allDocs = [payload.combinedDoc, ...payload.individualDocs];
      const newDocIdSet = new Set(allDocs.map((d) => d.id).filter(Boolean));
      const targetProfile = payload.profileId
        ? (prevState.clientProgramProfiles || []).find((p) => p.id === payload.profileId)
        : undefined;

      const supersededIds = new Set<string>();
      if (targetProfile) {
        if (targetProfile.combinedPacketFileId && !newDocIdSet.has(targetProfile.combinedPacketFileId)) {
          supersededIds.add(targetProfile.combinedPacketFileId);
        }
        if (targetProfile.documents?.ticId && !newDocIdSet.has(targetProfile.documents.ticId)) {
          supersededIds.add(targetProfile.documents.ticId);
        }
        (targetProfile.generatedAttachments || []).forEach((att) => {
          if (att.id && !newDocIdSet.has(att.id)) {
            supersededIds.add(att.id);
          }
        });
      }

      const otherReferencedIds = new Set<string>();
      (prevState.clientProgramProfiles || []).forEach((p) => {
        if (targetProfile && p.id === targetProfile.id) return;
        if (p.combinedPacketFileId) otherReferencedIds.add(p.combinedPacketFileId);
        if (p.documents?.ticId) otherReferencedIds.add(p.documents.ticId);
        (p.generatedAttachments || []).forEach((a) => {
          if (a.id) otherReferencedIds.add(a.id);
        });
      });

      const retainedFiles = (prevState.managedFiles || []).filter(
        (f) => !newDocIdSet.has(f.id) && !(supersededIds.has(f.id) && !otherReferencedIds.has(f.id))
      );
      const newFiles: ManagedFile[] = allDocs
        .filter((d) => d.id && d.content)
        .map((d) => ({
          id: d.id,
          name: d.filename,
          type: d.mimeType || 'application/pdf',
          size: d.size || 0,
          uploadDate: d.uploadDate || nowIso,
          parentId: complianceFolder ? complianceFolder.id : null,
          content: d.content,
          signatureDate: d.signatureDate,
        }));

      const nextDocs = (prevState.lihtcDocuments || []).map((d) => {
        const matchesProfileDoc =
          targetProfile &&
          ((targetProfile.clientFileNumber && d.data?.clientFileNumber === targetProfile.clientFileNumber) ||
            (targetProfile.combinedPacketFileId && d.fileId === targetProfile.combinedPacketFileId) ||
            (targetProfile.documents?.ticId && d.fileId === targetProfile.documents.ticId));
        if (!matchesProfileDoc) return d;
        return {
          ...d,
          fileId: payload.combinedDoc.id,
          uploadDate: nowIso,
          status: d.submittedToCompliance || targetProfile?.submittedToCompliance ? ('Pending Review' as const) : d.status,
          submittedToComplianceAt: d.submittedToCompliance ? nowIso : d.submittedToComplianceAt,
          complianceReviewedAt: d.submittedToCompliance ? undefined : d.complianceReviewedAt,
          complianceReviewedBy: d.submittedToCompliance ? undefined : d.complianceReviewedBy,
        };
      });

      return {
        ...prevState,
        managedFiles: [...newFiles, ...retainedFiles],
        lihtcDocuments: nextDocs,
        clientProgramProfiles: (prevState.clientProgramProfiles || []).map((p) => {
          if (!payload.profileId || p.id !== payload.profileId) return p;
          const prevCustomDocs = { ...(p.documents?.customChecklistDocs || {}) };
          payload.individualDocs.forEach((d) => {
            if (d.key.startsWith('custom_')) {
              const ci = payload.checklistItems.find((c) => c.key === d.key);
              prevCustomDocs[d.key] = {
                checked: Boolean(d.content),
                fileId: d.id,
                required: ci?.required,
                title: ci?.title || d.title,
              };
            }
          });
          return {
            ...p,
            status: p.submittedToCompliance ? ('Compliance Review' as const) : p.status,
            complianceReviewedAt: p.submittedToCompliance ? undefined : p.complianceReviewedAt,
            complianceReviewedBy: p.submittedToCompliance ? undefined : p.complianceReviewedBy,
            generatedAttachments: allDocs,
            certificationChecklist: payload.checklistItems,
            combinedPacketFileId: payload.combinedDoc.id,
            documents: {
              ...(p.documents || { app: false, tic: false, qualificationDocs: false, consentToRelease: false, programGuidelines: false, acceptanceOfProgramRules: false }),
              tic: Boolean(ticGenerated?.content || p.documents?.tic),
              ticId: ticGenerated?.id || p.documents?.ticId || payload.combinedDoc.id,
              acceptanceOfProgramRules: Boolean(rulesGenerated?.content || p.documents?.acceptanceOfProgramRules),
              acceptanceOfProgramRulesId: rulesGenerated?.id || p.documents?.acceptanceOfProgramRulesId,
              customChecklistDocs: prevCustomDocs,
            },
          };
        }),
      };
    });
  };

  const handleDeleteGeneratedAttachmentFromViewer = ({ profileId, fileId }: { profileId?: string; fileId: string }) => {
    setState((prevState) => {
      if (!prevState) return null;
      return {
        ...prevState,
        managedFiles: (prevState.managedFiles || []).filter((f) => f.id !== fileId),
        clientProgramProfiles: (prevState.clientProgramProfiles || []).map((p) => {
          if (profileId && p.id !== profileId) return p;
          const remaining = (p.generatedAttachments || []).filter((a) => a.id !== fileId);
          const nextDocs = { ...(p.documents || { app: false, tic: false, qualificationDocs: false, consentToRelease: false, programGuidelines: false }) };
          if (nextDocs.ticId === fileId) {
            nextDocs.tic = false;
            nextDocs.ticId = undefined;
          }
          if (nextDocs.acceptanceOfProgramRulesId === fileId) {
            nextDocs.acceptanceOfProgramRules = false;
            nextDocs.acceptanceOfProgramRulesId = undefined;
          }
          if (nextDocs.customChecklistDocs) {
            const updatedCustom = { ...nextDocs.customChecklistDocs };
            Object.keys(updatedCustom).forEach((ck) => {
              if (updatedCustom[ck]?.fileId === fileId) {
                updatedCustom[ck] = { ...updatedCustom[ck], checked: false, fileId: undefined };
              }
            });
            nextDocs.customChecklistDocs = updatedCustom;
          }
          return {
            ...p,
            generatedAttachments: remaining,
            documents: nextDocs,
          };
        }),
      };
    });
  };

  const handleSubmitToComplianceReviewFromViewer = (payload: ComplianceSubmissionPayload) => {
    if (!currentUser || !state) return;
    const nowIso = new Date().toISOString();
    const timestamp = new Date().toLocaleString();
    const resolvedProfileId = payload.profileId || activeTicProfileId || undefined;
    const matchedProfile = (state.clientProgramProfiles || []).find(
      (p) =>
        (resolvedProfileId && p.id === resolvedProfileId) ||
        (payload.ticData.clientFileNumber && p.clientFileNumber === payload.ticData.clientFileNumber)
    );
    const clientFileNo = matchedProfile?.clientFileNumber || payload.ticData.clientFileNumber || '';
    const unitLower = (payload.ticData.unitNumber || '').trim().toLowerCase();
    const hasRealUnit = Boolean(unitLower && !['tbd', 'n/a', 'na', 'pending', 'none', '-'].includes(unitLower));
    const resolvedPropertyId =
      payload.ticData.propertyId ||
      state.lihtcProperties.find((pr) => pr.name === payload.ticData.propertyName)?.id ||
      matchedProfile?.programId ||
      '';

    const existingDoc = (state.lihtcDocuments || []).find(
      (d) =>
        (payload.docId && d.id === payload.docId) ||
        (editingTicDocumentId && d.id === editingTicDocumentId) ||
        (clientFileNo && d.data?.clientFileNumber === clientFileNo) ||
        (matchedProfile?.combinedPacketFileId && d.fileId === matchedProfile.combinedPacketFileId) ||
        (matchedProfile?.documents?.ticId && d.fileId === matchedProfile.documents.ticId) ||
        (hasRealUnit &&
          d.documentType === 'TIC' &&
          d.propertyId === resolvedPropertyId &&
          (d.unitId === payload.ticData.unitNumber || d.unitNumber === payload.ticData.unitNumber))
    );

    const isOverwriteSubmission = Boolean(existingDoc || matchedProfile?.submittedToCompliance);
    const docId = existingDoc?.id || `doc-${Date.now()}`;
    const ticDocEntry = payload.individualDocs?.find((d) => d.key === 'tic_0059');
    const resolvedFileId =
      payload.combinedDoc?.id || ticDocEntry?.id || existingDoc?.fileId || matchedProfile?.combinedPacketFileId || matchedProfile?.documents?.ticId || '';

    const normalizedTic: LihtcTicFormData = {
      ...payload.ticData,
      clientFileNumber: clientFileNo || payload.ticData.clientFileNumber,
      needsClientSignature: false,
    };

    const nextDoc: LihtcDocument = {
      ...(existingDoc || {
        id: docId,
        documentType: 'TIC' as const,
        effectiveDate: normalizedTic.effectiveDate || nowIso.split('T')[0],
      }),
      id: docId,
      propertyId: resolvedPropertyId || existingDoc?.propertyId || '',
      fileId: resolvedFileId,
      effectiveDate: normalizedTic.effectiveDate || existingDoc?.effectiveDate || nowIso.split('T')[0],
      uploadDate: nowIso,
      status: 'Pending Review',
      submittedToCompliance: true,
      submittedToComplianceAt: nowIso,
      submittedToComplianceBy: currentUser.name,
      complianceReviewedAt: undefined,
      complianceReviewedBy: undefined,
      needsClientSignature: false,
      submittedByUserId: existingDoc?.submittedByUserId || currentUser.id,
      submittedByUserName: currentUser.name,
      unitId: normalizedTic.unitNumber || existingDoc?.unitId || '',
      unitNumber: normalizedTic.unitNumber || existingDoc?.unitNumber || '',
      lastName: normalizedTic.householdMembers?.[0]?.lastName || existingDoc?.lastName || matchedProfile?.clientName?.split(' ').slice(-1)[0] || '',
      certificationType: (() => {
        switch (normalizedTic.certificationOption) {
          case 'Initial Certification':
            return 'Initial';
          case 'Recertification':
            return 'Annual Recertification';
          case 'Other':
            return 'Other';
          default:
            return existingDoc?.certificationType || ('Initial' as CertificationType);
        }
      })(),
      formData: normalizedTic,
      data: {
        ...(existingDoc?.data || {}),
        clientFileNumber: clientFileNo,
      },
      complianceReviewMarginChecklist: payload.marginChecklist,
      complianceReviewDocumentNotes: payload.documentNotes,
      complianceReviewNotes: payload.generalNotes,
      correctionItems: undefined,
      correctionNotes: undefined,
      notes: `[${timestamp}] ${currentUser.name}: ${isOverwriteSubmission ? 'Overwrote previous submitted packet' : 'Submitted packet'} & checklist (#1–#${payload.checklistItems?.length || 11}) to Compliance Review (Pending Review).\n${existingDoc?.notes || ''}`,
    };

    const complianceFolder = (state.folders || []).find((f) => f.name === 'Compliance' && f.parentId === null);
    const rulesDocEntry = payload.individualDocs?.find((d) => d.key === 'acceptance_of_program_rules');
    const allGenerated = [
      ...(payload.combinedDoc ? [payload.combinedDoc] : []),
      ...(payload.individualDocs || []),
    ];

    setState((prevState) => {
      if (!prevState) return null;
      const newGeneratedIds = new Set(allGenerated.map((d) => d.id).filter(Boolean));
      const supersededIds = new Set<string>();
      if (existingDoc?.fileId && !newGeneratedIds.has(existingDoc.fileId)) {
        supersededIds.add(existingDoc.fileId);
      }
      if (matchedProfile?.combinedPacketFileId && !newGeneratedIds.has(matchedProfile.combinedPacketFileId)) {
        supersededIds.add(matchedProfile.combinedPacketFileId);
      }
      (matchedProfile?.generatedAttachments || []).forEach((att) => {
        if (att.id && !newGeneratedIds.has(att.id)) {
          supersededIds.add(att.id);
        }
      });

      const retainedFiles = (prevState.managedFiles || []).filter(
        (f) => !newGeneratedIds.has(f.id) && !supersededIds.has(f.id)
      );
      const newFiles: ManagedFile[] = allGenerated
        .filter((d) => d.id && d.content)
        .map((d) => ({
          id: d.id,
          name: d.filename,
          type: d.mimeType || 'application/pdf',
          size: d.size || 0,
          uploadDate: d.uploadDate || nowIso,
          parentId: complianceFolder ? complianceFolder.id : null,
          content: d.content,
          signatureDate: d.signatureDate,
        }));

      const nextDocs = existingDoc
        ? (prevState.lihtcDocuments || []).map((d) => (d.id === docId ? nextDoc : d))
        : [nextDoc, ...(prevState.lihtcDocuments || [])];

      const nextProfiles = (prevState.clientProgramProfiles || []).map((p) => {
        const isMatch =
          (resolvedProfileId && p.id === resolvedProfileId) ||
          (clientFileNo && p.clientFileNumber === clientFileNo);
        if (!isMatch) return p;
        return {
          ...p,
          status: 'Compliance Review' as const,
          submittedToCompliance: true,
          submittedToComplianceAt: nowIso,
          submittedToComplianceBy: currentUser.name,
          complianceReviewedAt: undefined,
          complianceReviewedBy: undefined,
          complianceCorrectionItems: undefined,
          complianceCorrectionNotes: undefined,
          needsClientSignature: false,
          certificationChecklist: payload.checklistItems,
          complianceReviewMarginChecklist: payload.marginChecklist,
          complianceReviewDocumentNotes: payload.documentNotes,
          complianceReviewNotes: payload.generalNotes,
          generatedAttachments: allGenerated.length > 0 ? allGenerated : p.generatedAttachments,
          combinedPacketFileId: payload.combinedDoc?.id || p.combinedPacketFileId,
          ticData: normalizedTic,
          documents: {
            ...(p.documents || { app: false, tic: false, qualificationDocs: false, consentToRelease: false, programGuidelines: false, acceptanceOfProgramRules: false }),
            tic: true,
            acceptanceOfProgramRules: Boolean(rulesDocEntry?.content || p.documents?.acceptanceOfProgramRules),
            acceptanceOfProgramRulesId: rulesDocEntry?.id || p.documents?.acceptanceOfProgramRulesId,
            allDocsSignedByClient: true,
            ticId: ticDocEntry?.id || p.documents?.ticId || payload.combinedDoc?.id,
          },
          notes: `${p.notes || ''}[${timestamp}] ${currentUser.name}: ${isOverwriteSubmission ? 'Overwrote previous submitted packet' : 'Submitted application packet'} & checklist (#1–#${payload.checklistItems?.length || 11}) to Compliance Review (Pending Review).\n`,
        };
      });

      return {
        ...prevState,
        managedFiles: newFiles.length > 0 ? [...newFiles, ...retainedFiles] : retainedFiles,
        lihtcDocuments: nextDocs,
        clientProgramProfiles: nextProfiles,
      };
    });

    setEditingTicDocumentId(docId);
    setTicToView((prev) => (prev ? { ...prev, doc: nextDoc, data: normalizedTic } : prev));
    addNotification({
      id: `compliance-submit-${docId}-${Date.now()}`,
      text: `${isOverwriteSubmission ? 'Updated packet overwrote prior submission' : 'Application submitted to Compliance Review'} (${clientFileNo || normalizedTic.unitNumber || 'Client File'}) — listed under Pending Review.`,
      type: 'success',
      link: { action: 'toggleComplianceAdmin', text: 'Open Compliance' },
      userId: currentUser.id,
    });
    (state.users || []).forEach((user) => {
      if (user.role === 'admin' && user.id !== currentUser.id) {
        addNotification({
          id: `compliance-review-pending-${docId}-${user.id}-${Date.now()}`,
          text: `${isOverwriteSubmission ? 'Updated packet submitted (overwrote prior)' : 'New file submitted'} to Compliance Review by ${currentUser.name}: ${matchedProfile?.clientName || nextDoc.lastName || 'Client'} (${clientFileNo || 'Pending Review'}).`,
          type: 'info',
          link: { action: 'toggleComplianceAdmin', text: 'Review Packet' },
          userId: user.id,
        });
      }
    });
    playNotificationSound();
    logAction('Compliance', `${isOverwriteSubmission ? 'Overwrote submitted compliance packet' : 'Submitted packet'} for ${clientFileNo || docId} (Pending Review).`);
    pushSystemEmail({
      subject: `[Compliance Queue] ${isOverwriteSubmission ? 'Packet Overwritten' : 'Packet Submitted'} — ${matchedProfile?.clientName || nextDoc.lastName || 'Applicant'} (${clientFileNo || docId})`,
      body: `Submitted By: ${currentUser.name}\nUnit: ${normalizedTic.unitNumber || 'Pending'}\nAction: ${isOverwriteSubmission ? 'Overwrote prior submitted packet' : 'Submitted initial packet'}\nStatus: Pending Review`,
      category: 'Compliance Update',
      notificationText: `${isOverwriteSubmission ? 'Updated packet overwrote prior submission' : 'Packet submitted'} for ${matchedProfile?.clientName || clientFileNo || 'Client'}.`,
      notificationType: 'info',
      linkAction: 'toggleComplianceAdmin',
      linkText: 'Open Compliance Queue',
    });
  };

  const handleSubmitProfileToComplianceFromDashboard = (profile: ClientProgramProfile) => {
    if (!currentUser || !state) return;
    const nowIso = new Date().toISOString();
    const timestamp = new Date().toLocaleString();
    const rawTic = profile.ticData || {};
    const matchedProgram = activePrograms.find((p) => p.id === profile.programId);
    const matchedProperty = state.lihtcProperties.find(
      (p) =>
        p.id === rawTic.propertyId ||
        p.id === profile.programId ||
        (matchedProgram?.name && p.name.toLowerCase() === matchedProgram.name.toLowerCase())
    );
    const existingDoc = (state.lihtcDocuments || []).find(
      (d) =>
        (profile.clientFileNumber && d.data?.clientFileNumber === profile.clientFileNumber) ||
        (profile.documents?.ticId && d.fileId === profile.documents.ticId) ||
        (profile.combinedPacketFileId && d.fileId === profile.combinedPacketFileId)
    );

    const isOverwriteSubmission = Boolean(existingDoc || profile.submittedToCompliance);
    const headMember = rawTic.householdMembers?.[0];
    const nameParts = (profile.clientName || '').trim().split(/\s+/);
    const docId = existingDoc?.id || `doc-${Date.now()}`;
    const resolvedFileId = profile.combinedPacketFileId || profile.documents?.ticId || existingDoc?.fileId || '';
    const lastName = headMember?.lastName || nameParts.slice(-1)[0] || existingDoc?.lastName || '';

    const normalizedTic: LihtcTicFormData = {
      clientFileNumber: profile.clientFileNumber,
      certificationOption: rawTic.certificationOption || 'Initial Certification',
      otherTransferUnit: rawTic.otherTransferUnit || '',
      effectiveDate: rawTic.effectiveDate || profile.certificationDate || nowIso.split('T')[0],
      moveInDate: rawTic.moveInDate || profile.certificationDate || nowIso.split('T')[0],
      propertyId: matchedProperty?.id || rawTic.propertyId || profile.programId || '',
      propertyName: rawTic.propertyName || matchedProperty?.name || matchedProgram?.name || profile.programName || '',
      county: rawTic.county || '',
      bin: rawTic.bin || '',
      cmts: rawTic.cmts || '',
      unitNumber: rawTic.unitNumber || existingDoc?.unitId || '',
      bedrooms: rawTic.bedrooms || '',
      address: rawTic.address || matchedProperty?.address || '',
      householdMembers: rawTic.householdMembers || [
        {
          id: `m-${Date.now()}`,
          firstName: nameParts[0] || '',
          lastName,
          relationship: 'HEAD',
          dob: '',
          studentStatus: 'NA',
          ssnLastFour: '',
          sex: '',
          ethnicity: '',
          race: [],
          disabled: '',
        },
      ],
      incomes: rawTic.incomes || [],
      assets: rawTic.assets || [],
      totalNonNecessaryPersonalProperty: Number(rawTic.totalNonNecessaryPersonalProperty || 0),
      currentIncomeLimit: Number(rawTic.currentIncomeLimit || 0),
      programSelections: rawTic.programSelections || {},
      isOverIncome: Boolean(rawTic.isOverIncome),
      tenantPaidRent: Number(rawTic.tenantPaidRent || 0),
      utilityAllowance: Number(rawTic.utilityAllowance || 0),
      rentalAssistance: Number(rawTic.rentalAssistance || 0),
      otherFees: Number(rawTic.otherFees || 0),
      applicableRentLimit: Number(rawTic.applicableRentLimit || 0),
      isFederalAssistance: rawTic.isFederalAssistance || 'No',
      federalAssistanceType: rawTic.federalAssistanceType || '',
      otherFederalAssistance: rawTic.otherFederalAssistance || '',
      areAllFullTimeStudents: rawTic.areAllFullTimeStudents || 'No',
      studentExplanationCode: rawTic.studentExplanationCode || '',
      studentExplanationDocAttached: Boolean(rawTic.studentExplanationDocAttached),
      doNotWishToFurnishDemographics: Boolean(rawTic.doNotWishToFurnishDemographics),
      tenantSignatureDates: rawTic.tenantSignatureDates || [],
      ownerSignatureDate: rawTic.ownerSignatureDate || '',
      tenantSignatureUrl: profile.signatureDataUrl || rawTic.tenantSignatureUrl,
      submitterInfo: rawTic.submitterInfo || profile.submitterInfo,
      employmentInfo: rawTic.employmentInfo || profile.employmentInfo,
      tosAgreement: rawTic.tosAgreement || profile.tosAgreement,
      certificationChecklist: rawTic.certificationChecklist || profile.certificationChecklist,
      needsClientSignature: false,
      incomeWorksheets: rawTic.incomeWorksheets || [],
    };

    const nextDoc: LihtcDocument = {
      ...(existingDoc || {
        id: docId,
        documentType: 'TIC' as const,
        effectiveDate: normalizedTic.effectiveDate,
      }),
      id: docId,
      propertyId: normalizedTic.propertyId,
      fileId: resolvedFileId,
      effectiveDate: normalizedTic.effectiveDate,
      uploadDate: nowIso,
      status: 'Pending Review',
      submittedToCompliance: true,
      submittedToComplianceAt: nowIso,
      submittedToComplianceBy: currentUser.name,
      needsClientSignature: false,
      submittedByUserId: existingDoc?.submittedByUserId || currentUser.id,
      submittedByUserName: currentUser.name,
      unitId: normalizedTic.unitNumber || existingDoc?.unitId || '',
      unitNumber: normalizedTic.unitNumber || existingDoc?.unitNumber || '',
      lastName,
      certificationType: 'Initial',
      formData: normalizedTic,
      data: {
        ...(existingDoc?.data || {}),
        clientFileNumber: profile.clientFileNumber,
      },
      complianceReviewMarginChecklist: profile.complianceReviewMarginChecklist || existingDoc?.complianceReviewMarginChecklist,
      complianceReviewDocumentNotes: profile.complianceReviewDocumentNotes || existingDoc?.complianceReviewDocumentNotes,
      complianceReviewNotes: profile.complianceReviewNotes || existingDoc?.complianceReviewNotes,
      complianceReviewedAt: undefined,
      complianceReviewedBy: undefined,
      correctionItems: undefined,
      correctionNotes: undefined,
      notes: `[${timestamp}] ${currentUser.name}: ${isOverwriteSubmission ? 'Overwrote previous submitted packet' : 'Submitted application checklist'} to Compliance Review (Pending Review).\n${existingDoc?.notes || ''}`,
    };

    setState((prevState) => {
      if (!prevState) return null;
      const nextDocs = existingDoc
        ? (prevState.lihtcDocuments || []).map((d) => (d.id === docId ? nextDoc : d))
        : [nextDoc, ...(prevState.lihtcDocuments || [])];
      const nextProfiles = (prevState.clientProgramProfiles || []).map((p) =>
        p.id === profile.id || (profile.clientFileNumber && p.clientFileNumber === profile.clientFileNumber)
          ? {
              ...p,
              status: 'Compliance Review' as const,
              submittedToCompliance: true,
              submittedToComplianceAt: nowIso,
              submittedToComplianceBy: currentUser.name,
              complianceReviewedAt: undefined,
              complianceReviewedBy: undefined,
              complianceCorrectionItems: undefined,
              complianceCorrectionNotes: undefined,
            }
          : p
      );
      return {
        ...prevState,
        lihtcDocuments: nextDocs,
        clientProgramProfiles: nextProfiles,
      };
    });

    (state.users || []).forEach((user) => {
      if (user.role === 'admin' && user.id !== currentUser.id) {
        addNotification({
          id: `compliance-profile-submit-${docId}-${user.id}-${Date.now()}`,
          text: `${profile.clientName} (${profile.clientFileNumber}) ${isOverwriteSubmission ? 'updated packet overwrote prior submission' : 'submitted to Compliance Review'} by ${currentUser.name}.`,
          type: 'info',
          link: { action: 'toggleComplianceAdmin', text: 'Open Compliance Dashboard' },
          userId: user.id,
        });
      }
    });
    playNotificationSound();
    addToast({
      message: isOverwriteSubmission
        ? `Updated packet for ${profile.clientName} overwrote prior submission and is now Pending Review.`
        : `${profile.clientName} submitted to Compliance Review.`,
      type: 'success',
    });
    logAction('Compliance', `${isOverwriteSubmission ? 'Overwrote submitted compliance packet' : 'Submitted'} ${profile.clientName} (${profile.clientFileNumber}) (Pending Review).`);
  };

  const handleEditTic = (docOrData: LihtcDocument | LihtcTicFormData) => {
    let docToEdit: LihtcDocument | undefined;
    let dataToEdit: LihtcTicFormData;
    let docIdToUpdate: string | null = null;

    if (ticToView?.profileId) {
      setActiveTicProfileId(ticToView.profileId);
    }
    
    if ('id' in docOrData && 'documentType' in docOrData) { // It's a LihtcDocument
        docToEdit = docOrData as LihtcDocument;
        if (!docToEdit.formData) {
            alert('Original form data not found for this TIC. Cannot edit.');
            return;
        }
        dataToEdit = docToEdit.formData;
        docIdToUpdate = docToEdit.id;
        if (docToEdit.status === 'Awaiting Corrections') {
          setTicToCorrect(docToEdit);
        } else {
          setTicToCorrect(null);
        }
    } else { // It's LihtcTicFormData from a new preview
        dataToEdit = docOrData as LihtcTicFormData;
        docIdToUpdate = editingTicDocumentId; // This was set when editing started
        setTicToCorrect(null);
    }

    setTicFormInitialData(dataToEdit);
    setEditingTicDocumentId(docIdToUpdate);
    setActiveModal('lihtcTicForm');
    setTicToView(null);
  };
  
  const resolveManagedFileById = (fileId?: string): ManagedFile | undefined => {
    if (!fileId) return undefined;
    const fromManaged = state.managedFiles.find(f => f.id === fileId);
    if (fromManaged) return fromManaged;
    for (const profile of state.clientProgramProfiles || []) {
      const att = (profile.generatedAttachments || []).find(a => a.id === fileId);
      if (att && att.content) {
        return {
          id: att.id,
          name: att.filename || att.title || 'Compliance_Document.pdf',
          type: att.mimeType || 'application/pdf',
          size: att.size || 0,
          parentId: null,
          uploadDate: att.uploadDate || new Date().toISOString(),
          content: att.content,
        };
      }
    }
    return undefined;
  };

  const handleOpenPortalFileById = async (fileId: string) => {
    const cleanId = (fileId || '').trim();
    const found = resolveManagedFileById(cleanId);
    if (found) {
      setPdfToView(found);
      return;
    }
    if (cleanId) {
      try {
        const packetUrl = `/api/sheets/packet-pdf/${encodeURIComponent(cleanId)}`;
        const headRes = await fetch(packetUrl, { method: 'HEAD' });
        if (headRes.ok) {
          setPdfToView({
            id: cleanId,
            name: `Packet_${cleanId.slice(-10)}.pdf`,
            type: 'application/pdf',
            size: 0,
            parentId: null,
            uploadDate: new Date().toISOString(),
            content: packetUrl,
          });
          return;
        }
      } catch {
        // Fallback to warning toast below
      }
    }
    addToast({ message: 'Associated document file was not found in the portal.', type: 'warning' });
  };

  const handleViewTicByRef = (refId: string) => {
    const key = (refId || '').trim();
    if (!key) return;
    const matchedDoc = (state.lihtcDocuments || []).find(
      (d) => d.id === key || d.fileId === key || d.data?.clientFileNumber === key
    );
    if (matchedDoc) {
      handleViewTic(matchedDoc, false);
      return;
    }
    const matchedProfile = (state.clientProgramProfiles || []).find(
      (p) => p.id === key || p.clientFileNumber === key || p.combinedPacketFileId === key || p.documents?.ticId === key
    );
    if (matchedProfile) {
      handleGenerateTicFromProfile(matchedProfile);
      return;
    }
    const file = resolveManagedFileById(key);
    if (file) {
      setPdfToView(file);
      return;
    }
    addToast({ message: `Application packet "${key}" could not be located.`, type: 'warning' });
  };

  const handleViewTic = (doc: LihtcDocument, isSupervisorReview: boolean = false) => {
    const effectiveSupervisorReview = Boolean(isSupervisorReview && activeModal === 'complianceAdmin');
    setTicReturnModal(activeModal === 'complianceAdmin' || activeModal === 'ticReport' ? activeModal : null);
    const docCf = (doc.data?.clientFileNumber || '').trim();
    const docUnit = (doc.unitId || doc.unitNumber || '').trim();
    const isRealDocUnit = Boolean(docUnit && !['tbd', 'n/a', 'na', 'pending', 'none', '-'].includes(docUnit.toLowerCase()));
    const matchedProfile = (state.clientProgramProfiles || []).find(p =>
      (docCf && p.clientFileNumber === docCf) ||
      (doc.fileId && (p.documents?.ticId === doc.fileId || p.combinedPacketFileId === doc.fileId)) ||
      (!docCf && !doc.fileId && isRealDocUnit && p.ticData?.unitNumber === docUnit && (!doc.lastName || p.clientName?.toLowerCase().includes(doc.lastName.toLowerCase())))
    );

    if (doc.formData) {
      setTicToView({ data: doc.formData, doc, isSupervisorReview: effectiveSupervisorReview, profileId: matchedProfile?.id });
      setActiveModal('viewTic');
      return;
    }

    const file = resolveManagedFileById(doc.fileId);
    if (file) {
      setPdfToView(file);
      return;
    }

    if (matchedProfile?.ticData && Array.isArray(matchedProfile.ticData.householdMembers)) {
      setTicToView({ data: matchedProfile.ticData, doc, isSupervisorReview: effectiveSupervisorReview, profileId: matchedProfile.id });
      setActiveModal('viewTic');
      return;
    }

    if (matchedProfile?.combinedPacketFileId) {
      const combinedFile = resolveManagedFileById(matchedProfile.combinedPacketFileId);
      if (combinedFile) {
        setPdfToView(combinedFile);
        return;
      }
    }

    addToast({ message: 'Original form data and associated PDF file were not found for this record.', type: 'warning' });
  };

  const calculateTotalAnnualIncome = (ticData: LihtcTicFormData): number => {
    const totalE = ticData.incomes.reduce((total, income) => {
      return total + income.employmentWages + income.socSecurityPensions + income.publicAssistance + income.otherIncome;
    }, 0);
  
    const totalM = ticData.assets.reduce((sum, asset) => sum + (asset.cashValue * (asset.ai || 0)), 0);
    
    const netFamilyAssetsN = (ticData.totalNonNecessaryPersonalProperty || 0) + ticData.assets.reduce((sum, a) => sum + (a.cd !== 'C' ? a.cashValue : 0), 0);
    
    const imputedIncomeO = netFamilyAssetsN > 5000 ? netFamilyAssetsN * 0.02 : 0;
    
    const totalP = totalM + imputedIncomeO;
    
    return totalE + totalP;
  };
  
  const handleSupervisorReview = (doc: LihtcDocument, newStatus: LihtcDocumentStatus, notes: string) => {
    if (!currentUser || !state) return;
    
    let updatedFolders = state.folders;
    let updatedFiles = state.managedFiles;

    if (newStatus === 'Approved') {
        const approvedFolderName = "Approved Compliance Documents";
        let approvedFolder = updatedFolders.find(f => f.name === approvedFolderName && f.parentId === null);
        
        if (!approvedFolder) {
            approvedFolder = {
                id: `folder-approved-compliance-${Date.now()}`,
                name: approvedFolderName,
                parentId: null
            };
            updatedFolders = [...updatedFolders, approvedFolder];
        }
        
        updatedFiles = updatedFiles.map(f => {
            if (f.id === doc.fileId) {
                return { ...f, parentId: approvedFolder!.id };
            }
            return f;
        });
    }
    
    const nowReviewIso = new Date().toISOString();
    const latestDoc = (state.lihtcDocuments || []).find(d => d.id === doc.id) || doc;
    let updatedDoc: LihtcDocument = {
      ...latestDoc,
      status: newStatus,
      submittedToCompliance: true,
      complianceReviewedAt: nowReviewIso,
      complianceReviewedBy: currentUser.name,
      complianceReviewNotes: notes,
      notes: `${new Date().toLocaleString()}: Reviewed by ${currentUser.name}. Status: ${newStatus}. \nNotes: ${notes}\n---\n${latestDoc.notes || ''}`
    };

    if (newStatus === 'Awaiting Corrections' || newStatus === 'Denied') {
      const items = notes.split('\n').filter(line => line.trim() !== '' && !line.startsWith('[CORRECTION REQUESTED]')).map((line, index) => ({
        id: `corr-${doc.id}-${Date.now()}-${index}`,
        text: line.trim(),
        isComplete: false,
      }));
      updatedDoc = {
        ...updatedDoc,
        correctionNotes: notes,
        correctionItems: items,
        correctionVersion: (latestDoc.correctionVersion || 0) + (newStatus === 'Awaiting Corrections' ? 1 : 0),
      };
    } else {
      updatedDoc.correctionNotes = undefined;
      updatedDoc.correctionItems = undefined;
    }
    
    const timestampReview = new Date().toLocaleString();
    let profileStatusToSet: ParticipationStatus = 'Compliance Review';
    let complianceReviewLogNote = '';
    
    if (newStatus === 'Approved') {
        profileStatusToSet = 'Approved';
        complianceReviewLogNote = `[${timestampReview}] System: Compliance review response - Approved by supervisor ${currentUser.name}. Notes: ${notes}. Participation Status updated to Approved.\n`;
    } else if (newStatus === 'Awaiting Corrections') {
        profileStatusToSet = 'Corrections Requested';
        complianceReviewLogNote = `[${timestampReview}] System: Compliance review response - Corrections Requested by supervisor ${currentUser.name}. Notes: ${notes}. Participation Status set to Corrections Requested.\n`;
    } else if (newStatus === 'Denied') {
        profileStatusToSet = 'Denied';
        complianceReviewLogNote = `[${timestampReview}] System: Compliance review response - Denied by supervisor ${currentUser.name}. Notes: ${notes}. Participation Status set to Denied.\n`;
    }

    const viewedProfileId = ticToView?.profileId;
    const docCf = latestDoc.data?.clientFileNumber;

    // Update state
    setState(prev => {
        if (!prev) return null;
        return {
            ...prev,
            lihtcDocuments: prev.lihtcDocuments.map(d => d.id === doc.id ? updatedDoc : d),
            folders: newStatus === 'Approved' ? updatedFolders : prev.folders,
            managedFiles: newStatus === 'Approved' ? updatedFiles : prev.managedFiles,
            clientProgramProfiles: prev.clientProgramProfiles.map(p => {
                const isMatch =
                    (viewedProfileId && p.id === viewedProfileId) ||
                    (docCf && p.clientFileNumber === docCf) ||
                    (latestDoc.fileId && (p.documents?.ticId === latestDoc.fileId || p.combinedPacketFileId === latestDoc.fileId)) ||
                    (latestDoc.unitId && latestDoc.unitId !== 'TBD' && p.ticData?.unitNumber === latestDoc.unitId && (!latestDoc.lastName || p.clientName?.toLowerCase().includes(latestDoc.lastName.toLowerCase())));
                if (isMatch) {
                    return {
                        ...p,
                        status: profileStatusToSet,
                        complianceReviewedAt: nowReviewIso,
                        complianceReviewedBy: currentUser.name,
                        complianceReviewNotes: notes,
                        complianceCorrectionItems: updatedDoc.correctionItems,
                        complianceCorrectionNotes: updatedDoc.correctionNotes,
                        notes: `${p.notes || ''}${complianceReviewLogNote}`
                    };
                }
                return p;
            })
        };
    });
    
    // Send email notification to the agent
    const agent = state.users.find(u => u.id === doc.submittedByUserId);
    if (agent && agent.email && state.emailServiceEndpoint) {
      const subject = `Update on your TIC submission for Unit ${doc.unitId}`;
      const body = `Hello ${agent.name},\n\nYour recent TIC submission for Unit ${doc.unitId} has been reviewed. The new status is: ${newStatus}.\n\nSupervisor Notes:\n${notes}\n\nYou can view the details in the agent portal.\n\nThank you,\nAMPCG Compliance`;
      emailService.sendEmail(state.emailServiceEndpoint, {
        to: agent.email,
        subject,
        body,
        replyTo: 'helpdesk@myampcg.online',
        bcc: state.emailBccAddress || 'helpdesk@myampcg.online',
      });
    }

    if (agent && agent.id !== currentUser.id) {
        let notificationText = ``;
        if (newStatus === 'Approved') {
            notificationText = `Your TIC submission for Unit ${doc.unitId} has been approved.`;
        } else if (newStatus === 'Awaiting Corrections') {
            notificationText = `Corrections are required for your TIC submission for Unit ${doc.unitId}.`;
        } else if (newStatus === 'Denied') {
            notificationText = `Your TIC submission for Unit ${doc.unitId} has been denied.`;
        }

        if (notificationText) {
            playNotificationSound();
            addNotification({
                id: `tic-review-for-agent-${doc.id}`,
                text: notificationText,
                type: newStatus === 'Approved' ? 'success' : 'warning',
                link: { action: 'toggleTicReport', text: 'View Report' },
                userId: agent.id
            });
        }
    }
    
    addNotification({id: `tic-review-${doc.id}`, text: `TIC for Unit ${doc.unitId} has been updated to "${newStatus}".`, type: 'info', userId: currentUser.id});
    pushSystemEmail({
      subject: `[Compliance Decision] ${newStatus}: Unit ${doc.unitId || 'N/A'} (${docCf || doc.id})`,
      body: `Reviewed By: ${currentUser.name}\nDecision: ${newStatus}\nNotes:\n${notes || 'No notes provided.'}`,
      category: 'Compliance Review',
      notificationText: `Compliance decision updated to "${newStatus}" for Unit ${doc.unitId || 'N/A'}.`,
      notificationType: newStatus === 'Approved' ? 'success' : 'warning',
      linkAction: 'Email Client',
      linkText: 'View System Updates',
    });
    setTicToView(null);
    setTicReturnModal(null);
    setActiveModal('complianceAdmin'); // Return to dashboard

    if (newStatus === 'Approved' && doc.formData) {
        if (state.sheetsServiceEndpoint) {
            const totalAnnualIncome = calculateTotalAnnualIncome(doc.formData);
            sheetsService.appendTicToSheet(
                state.sheetsServiceEndpoint, 
                doc.formData,
                totalAnnualIncome,
                currentUser.name
            ).then(result => {
                if (result.success) {
                    addNotification({ id: `tic-log-succ-${doc.id}`, text: `Approved TIC for unit ${doc.unitId} has been logged.`, type: 'success', userId: currentUser.id });
                    logAction('Compliance', `Logged approved TIC for unit ${doc.unitId} to sheet.`);
                } else {
                    addNotification({ id: `tic-log-fail-${doc.id}`, text: `Failed to log TIC to spreadsheet: ${result.message}`, type: 'warning', userId: currentUser.id });
                    logAction('Compliance', `Failed to log TIC: ${result.message}`);
                }
            });
        } else {
            addNotification({ id: `tic-log-fail-${doc.id}`, text: 'Spreadsheet service not configured. Could not log TIC.', type: 'warning', userId: currentUser.id });
        }
    }
  };

  const handleUpdateComplianceRowStatus = useCallback((refId: string, newStatus: string) => {
    if (!currentUser) return;
    const key = (refId || '').trim();
    if (!key) return;

    const normalizedLower = newStatus.trim().toLowerCase();
    const docStatus: LihtcDocumentStatus =
      normalizedLower === 'approved'
        ? 'Approved'
        : normalizedLower.includes('correction')
        ? 'Awaiting Corrections'
        : normalizedLower.includes('denied') || normalizedLower.includes('reject')
        ? 'Denied'
        : 'Pending Review';

    const profileStatus: ParticipationStatus =
      docStatus === 'Approved'
        ? 'Approved'
        : docStatus === 'Awaiting Corrections'
        ? 'Corrections Requested'
        : docStatus === 'Denied'
        ? 'Denied'
        : 'Compliance Review';

    const nowIso = new Date().toISOString();
    const stamp = new Date().toLocaleString();

    setState((prev) => {
      if (!prev) return null;
      const matchedFileIds = new Set<string>();
      const nextProfiles = (prev.clientProgramProfiles || []).map((p) => {
        if ((p.clientFileNumber || '').trim() === key || p.id === key) {
          if (p.combinedPacketFileId) matchedFileIds.add(p.combinedPacketFileId);
          if (p.documents?.ticId) matchedFileIds.add(p.documents.ticId);
          return {
            ...p,
            status: profileStatus,
            submittedToCompliance: true,
            complianceReviewedAt: docStatus === 'Pending Review' ? undefined : nowIso,
            complianceReviewedBy: docStatus === 'Pending Review' ? undefined : currentUser.name,
            notes: `${p.notes || ''}[${stamp}] ${currentUser.name}: Compliance row status changed to ${newStatus}.\n`,
          };
        }
        return p;
      });

      const nextDocs = (prev.lihtcDocuments || []).map((d) => {
        const docCf = (d.data?.clientFileNumber || d.formData?.clientFileNumber || '').trim();
        const matches =
          d.id === key ||
          docCf === key ||
          (d.fileId && matchedFileIds.has(d.fileId));
        if (!matches) return d;
        return {
          ...d,
          status: docStatus,
          submittedToCompliance: true,
          complianceReviewedAt: docStatus === 'Pending Review' ? undefined : nowIso,
          complianceReviewedBy: docStatus === 'Pending Review' ? undefined : currentUser.name,
          notes: `[${stamp}] ${currentUser.name}: Status updated to ${docStatus} via Compliance Worksheet.\n${d.notes || ''}`,
        };
      });

      return {
        ...prev,
        clientProgramProfiles: nextProfiles,
        lihtcDocuments: nextDocs,
      };
    });

    addToast({
      message: `Compliance status for ${key} updated to "${newStatus}".`,
      type: docStatus === 'Approved' ? 'success' : docStatus === 'Pending Review' ? 'info' : 'warning',
    });
    logAction('Compliance', `Updated compliance status for ${key} to ${newStatus}.`);
    pushSystemEmail({
      subject: `[Compliance Status Updated] ${key} — ${newStatus}`,
      body: `Updated By: ${currentUser.name}\nClient Reference: ${key}\nNew Status: ${newStatus}`,
      category: 'Compliance Review',
      notificationText: `${key} status updated to ${newStatus}.`,
      notificationType: docStatus === 'Approved' ? 'success' : 'info',
      linkAction: 'toggleAllReports',
      linkText: 'Open Compliance Spreadsheet',
    });
  }, [currentUser, logAction, pushSystemEmail, addToast]);

  const handleImportPortalDataFromSheets = useCallback(
    (
      patch: Partial<AppState>,
      meta: { summaryText: string; missingAttachmentItems: sheetsService.MissingAttachmentNotice[] }
    ) => {
      setState((prev) => (prev ? { ...prev, ...patch } : prev));
      logAction('Google Sheets Import', meta.summaryText);
      addToast({
        message: meta.summaryText,
        type: meta.missingAttachmentItems.length > 0 ? 'warning' : 'success',
      });
      if (meta.missingAttachmentItems.length > 0) {
        pushSystemEmail({
          subject: `[Report Errors] No attachment (${meta.missingAttachmentItems.length} record(s))`,
          body: `Records without an associated packet attachment are logged in the Report Errors tab and excluded from report tables:\n${meta.missingAttachmentItems
            .map((m) => `• ${m.refId} (${m.clientName}) — No attachment`)
            .join('\n')}`,
          category: 'Missing Attachment Alert',
          notificationText: `Report Errors: ${meta.missingAttachmentItems.length} record(s) missing packet attachment.`,
          notificationType: 'warning',
          linkAction: 'openReportErrors',
          linkText: 'Open Errors Tab',
        });
      }
    },
    [addToast, logAction, pushSystemEmail]
  );

  const seenMissingAttachmentKeysRef = useRef<Set<string>>(new Set());
  const hasInitializedMissingCheckRef = useRef(false);

  useEffect(() => {
    if (!state) return;
    const missing = sheetsService.findMissingPacketAttachments(state);
    if (!hasInitializedMissingCheckRef.current) {
      hasInitializedMissingCheckRef.current = true;
      missing.forEach((m) => seenMissingAttachmentKeysRef.current.add(m.id));
      return;
    }

    const newlyMissing = missing.filter((m) => !seenMissingAttachmentKeysRef.current.has(m.id));
    if (newlyMissing.length > 0) {
      newlyMissing.forEach((m) => seenMissingAttachmentKeysRef.current.add(m.id));
      pushSystemEmail({
        subject: `[Report Errors] No attachment — ${newlyMissing.map((m) => m.refId).join(', ')}`,
        body: `Automatic compliance check logged ${newlyMissing.length} record(s) without an associated Complete Packet PDF attachment in the Report Errors tab:\n\n${newlyMissing
          .map((m) => `• ${m.refId} (${m.clientName}) — No attachment`)
          .join('\n')}`,
        category: 'Missing Attachment Alert',
        notificationText: `Report Errors: No attachment for ${newlyMissing[0].refId}${newlyMissing.length > 1 ? ` (+${newlyMissing.length - 1} more)` : ''}.`,
        notificationType: 'warning',
        linkAction: 'openReportErrors',
        linkText: 'View Errors Tab',
      });
    }
  }, [state?.clientProgramProfiles, state?.lihtcDocuments, state?.managedFiles, pushSystemEmail]);

  const hasMountedQueueSyncRef = useRef(false);
  useEffect(() => {
    if (!state) return;
    if (!hasMountedQueueSyncRef.current) {
      hasMountedQueueSyncRef.current = true;
      void sheetsService.ensurePacketPdfsCachedOnServer(state);
      return;
    }
    const timer = setTimeout(() => {
      void sheetsService.syncComplianceQueueToConnectedSheet(state);
    }, 1200);
    return () => clearTimeout(timer);
  }, [state?.clientProgramProfiles, state?.lihtcDocuments, state?.managedFiles]);

  const handleUpdateTask = (updatedTask: Task) => {
    updateState('tasks', state.tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
    logAction('Task Manager', `Updated task "${updatedTask.title}" to status: ${updatedTask.status}`);
    if (updatedTask.status === 'Completed') {
        addToast({ message: `Task "${updatedTask.title}" completed!`, type: 'success' });
    }
  };

  const handleSavePdf = (updatedFile: ManagedFile) => {
    updateState('managedFiles', state.managedFiles.map(f => f.id === updatedFile.id ? updatedFile : f));
    addToast({ message: `Stamps saved for ${updatedFile.name}.`, type: 'success' });
    logAction('File Manager', `Updated stamps on file: ${updatedFile.name}`);
  };

  const handleStartSubsidySync = (ticData: LihtcTicFormData, profileId?: string) => {
      const resolvedProfileId = profileId || ticToView?.profileId || activeTicProfileId || null;
      setSubsidySyncProfileId(resolvedProfileId);
      setTicForSubsidySync(ticData);
      setActiveModal('subsidySyncPin');
      setTicToView(null);
  };

  // --- RENDER LOGIC ---

  return (
    <>
      {showDisclaimer && <DisclaimerModal onAgree={handleAgreeToDisclaimer} />}
      {isAppLocked ? (
        <LockScreen
          user={currentUser}
          onUnlock={handleUnlockPassword}
          onLogout={handleLogout}
        />
      ) : functionalLock && !isSupervisorMode ? (
        <FunctionalLockScreen 
          user={currentUser} 
          daysPastDue={daysPastDue} 
          onLogout={handleLogout}
          onSyncDate={() => {
            updateState('currentSystemDate', new Date().toISOString().split('T')[0]);
            addToast({ message: 'System date synchronized to current date.', type: 'success' });
          }}
        />
      ) : (
        <>
          <div className="flex h-screen bg-gray-100 overflow-hidden">
            <MainSidebar 
              cards={LINK_CARDS}
              activeView={mainView}
              onNavSelect={handleNavSelect}
              currentUser={currentUser}
              intakeFormEndpoint={state.intakeFormEndpoint}
              advanceDirectiveFormEndpoint={state.advanceDirectiveFormEndpoint}
              policyAgreementFormEndpoint={state.policyAgreementFormEndpoint}
              emailServiceEndpoint={state.emailServiceEndpoint}
              clientFormTemplates={state.clientFormTemplates}
              emailBccAddress={state.emailBccAddress}
              addNotification={addNotification}
              addNoteToClientProfile={addNoteToClientProfile}
              searchState={state}
              isSupervisor={isSupervisorMode}
              onSearchResultClick={handleSearchResultClick}
              onAction={handleAction}
              onLogout={handleLogout}
            />
            <div className="flex-1 flex flex-col overflow-hidden">
              <TopHeader 
                currentUser={currentUser}
                unreadMailCount={inboxEmails.filter(e => !e.read).length + systemEmails.filter(e => !e.read).length}
                notificationCount={notifications.filter(n => !n.read).length}
                activeView={mainView}
                currentSystemDate={currentSystemDate}
                supportStatus="available"
                onAction={handleAction}
                onLock={() => setIsAppLocked(true)}
                onLogout={handleLogout}
                searchState={state}
                isSupervisor={isSupervisorMode}
                onSearchResultClick={handleSearchResultClick}
              />
              <main className="flex-1 overflow-y-auto">
                {mainView === 'Dashboard' && (
                    isSupervisorMode 
                    ? <SupervisorDashboardContent 
                        closeoutRequests={closeoutRequests} 
                        commissionRequests={commissionRequests}
                        leads={leads}
                        workflowItems={workflowItems}
                        helpdeskTickets={helpdeskTickets}
                        onAction={handleAction}
                        onOpenHelpdeskTicket={(id) => { setInitialHelpdeskTicketId(id); setActiveModal('helpdesk'); }}
                        currentUser={currentUser}
                        userTimeClockEntries={userTimeClockEntries}
                        handleClockIn={() => handleClockIn()}
                        handleClockOut={() => handleClockOut()}
                        events={events}
                        tasks={userTasks}
                        updateState={updateState}
                        onRefreshWorkflow={async () => console.log("Refresh!")}
                        infoSpaceContent={infoSpaceContent}
                        handleOpenWorkflowItem={handleOpenWorkflowItem}
                        searchState={state}
                        isSupervisor={isSupervisorMode}
                        onSearchResultClick={handleSearchResultClick}
                      />
                    : <DashboardContent 
                        workflowItems={workflowItems}
                        handleOpenWorkflowItem={handleOpenWorkflowItem}
                        currentUser={currentUser}
                        userTimeClockEntries={userTimeClockEntries}
                        handleClockIn={() => handleClockIn()}
                        handleClockOut={() => handleClockOut()}
                        handleAction={handleAction}
                        events={events}
                        tasks={userTasks}
                        updateState={updateState}
                        onRefreshWorkflow={async () => console.log("Refresh!")}
                        infoSpaceContent={infoSpaceContent}
                        searchState={state}
                        isSupervisor={isSupervisorMode}
                        onSearchResultClick={handleSearchResultClick}
                      />
                )}
                {mainView === 'AMP LIHTC Compliance' && <ComplianceHub documents={lihtcDocuments} properties={lihtcProperties} users={users} currentUser={currentUser} clientProfiles={clientProgramProfiles} onUpdateClientProfiles={(profiles) => updateState('clientProgramProfiles', profiles)} onGenerateTic={handleGenerateTicFromProfile} onViewTic={(doc) => handleViewTic(doc, false)} onAction={handleAction} />}
                {mainView === 'AMPCAP CMS' && <ActiveProgramsDashboard emailServiceEndpoint={state.emailServiceEndpoint} initialProfileId={initialProfileId} activePrograms={activePrograms} clientProfiles={clientProgramProfiles} onUpdateState={(key, value) => updateState(key, value)} leads={leads} currentUser={currentUser} onGenerateTic={handleGenerateTicFromProfile} managedFiles={state.managedFiles} workflowItems={workflowItems} lihtcDocuments={state.lihtcDocuments} customChecklistItems={state.customComplianceChecklistItems || []} onOpenFile={setPdfToView} onComposeWithAttachment={handleComposeWithAttachment} onSubmitToComplianceReview={handleSubmitProfileToComplianceFromDashboard} onSubmitFile={(profile) => {
                    setActiveModal('lihtcUpload');
                }} />}
                {mainView === 'Google Sheets' && (
                  isSheetsPinVerified ? (
                    <SheetsDataManager
                      state={state}
                      currentUser={currentUser}
                      onUpdateState={(k, v) => updateState(k, v)}
                      onImportAllPortalData={handleImportPortalDataFromSheets}
                      onLogAction={logAction}
                      onNotify={(message, type) => addToast({ message, type })}
                      onOpenFile={handleOpenPortalFileById}
                      onUpdateComplianceStatus={handleUpdateComplianceRowStatus}
                      onClose={() => {
                        setIsSheetsPinVerified(false);
                        setMainView('AMP LIHTC Compliance');
                      }}
                    />
                  ) : (
                    <div className="p-8 flex justify-center">
                      <CompliancePinModal
                        currentUser={currentUser || undefined}
                        onClose={() => setMainView('AMP LIHTC Compliance')}
                        onSuccess={() => setIsSheetsPinVerified(true)}
                      />
                    </div>
                  )
                )}
                {mainView !== 'Dashboard' && mainView !== 'AMP LIHTC Compliance' && mainView !== 'AMPCAP CMS' && mainView !== 'Google Sheets' && (

                  <NavCategoryContent 
                    card={LINK_CARDS.find(c => c.name === mainView) || { name: mainView, description: 'View details and options.', buttons: [] }} 
                    onAction={handleAction} 
                    currentUser={currentUser}
                    userTimeClockEntries={userTimeClockEntries}
                    handleClockIn={() => handleClockIn()}
                    handleClockOut={() => handleClockOut()}
                    appState={state}
                    onOpenFile={handleOpenPortalFileById}
                    onViewTicByRef={handleViewTicByRef}
                    onUpdateComplianceStatus={currentUser?.role === 'admin' || isSheetsPinVerified ? handleUpdateComplianceRowStatus : undefined}
                    onImportPortalData={handleImportPortalDataFromSheets}
                    onNotify={(message, type) => addToast({ message, type })}
                  />
                )}
                <Footer
                  onOpenAdminGear={() =>
                    setActiveModal(isFooterAdminPinVerified ? 'footerAdminConfig' : 'footerAdminPin')
                  }
                  isAdminPinUnlocked={isFooterAdminPinVerified}
                />
              </main>
            </div>
          </div>
          
          {/* --- Modals --- */}
          {activeModal && (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1001]">
              {activeModal === 'aiAssistant' && <AIAssistant onClose={() => setActiveModal(null)} />}
              {activeModal === 'assetEvaluation' && <AssetEvaluationForm onClose={() => setActiveModal(null)} />}
              {activeModal === 'calendar' && <CalendarSection events={events} onEventsChange={(updated) => updateState('events', updated)} onClose={() => setActiveModal(null)} />}
              {activeModal === 'calculator' && <Calculator onClose={() => setActiveModal(null)} />}
              {activeModal === 'incomeCalculator' && <IncomeCalculator onClose={() => setActiveModal(null)} />}
              {activeModal === 'clientIntakeForm' && <ClientIntakeForm onClose={() => setActiveModal(null)} onSubmit={handleClientIntakeSubmit} />}
              {activeModal === 'clientManager' && <ClientManager onClose={() => setActiveModal(null)} leads={leads} invoices={invoices} tasks={tasks} workflowItems={workflowItems} signatureRecords={signatureRecords} currentUser={currentUser} onUpdateLeads={(l) => updateState('leads', l)} onAddTask={handleAddTask} onUpdateTask={handleUpdateTask} addNoteToClientProfile={addNoteToClientProfile} />}
              {activeModal === 'clientCms' && <ClientCmsManager onClose={() => setActiveModal(null)} state={state} updateState={updateState} addNotification={addNotification} />}
              {activeModal === 'leads' && <LeadsDisplay onClose={() => setActiveModal(null)} leads={leads} onUpdateLeads={(l) => updateState('leads', l)} agentGroups={agentGroups} isSupervisor={isSupervisorMode} initialLeadId={initialLeadId} currentUser={currentUser} onDeleteLead={(id) => updateState('leads', leads.filter(l => l.id !== id))} onInitiateCall={onInitiateCall} />}
              {activeModal === 'leadProcessor' && <LeadProcessor onClose={() => setActiveModal(null)} leads={leads} onUpdateLeads={(l) => updateState('leads', l)} onLeadProcessed={(l) => {}} />}
              {activeModal === 'callQueue' && <CallQueue onClose={() => setActiveModal(null)} onAddCallLog={(log) => updateState('callLogs', [log, ...callLogs])} callLogs={callLogs} />}
              {activeModal === 'callLogsReport' && <CallLogsReport onClose={() => setActiveModal(null)} callLogs={callLogs} />}
              {activeModal === 'invoiceForm' && <ClientIntakeForm onClose={() => setActiveModal(null)} onSubmit={handleClientIntakeSubmit} />}
              {activeModal === 'invoiceReport' && <OpenInvoicesReport onClose={() => setActiveModal(null)} invoices={invoices} onUpdateInvoice={(inv) => updateState('invoices', invoices.map(i => i.id === inv.id ? inv : i))} currentUser={currentUser} activeStamp={activeStamp} setActiveStamp={setActiveStamp} initialInvoice={initialInvoice} onComposeWithAttachment={handleComposeWithAttachment} />}
              {activeModal === 'grossProcessingVolume' && <GrossProcessingVolume onClose={() => setActiveModal(null)} />}
              {activeModal === 'workLog' && <WorkLogModal onClose={() => setActiveModal(null)} onSubmit={(task, time) => logAction('Work Log', `${task} - ${time}`)} />}
              {activeModal === 'taskManager' && <TaskManager tasks={userTasks} onAddTask={handleAddTask} onUpdateTask={handleUpdateTask} onDeleteTask={() => {}} onClose={() => setActiveModal(null)} />}
              {activeModal === 'profileModal' && <ProfileModal user={currentUser} onUpdateUser={(u) => setCurrentUser(u)} onClose={() => setActiveModal(null)} onAction={handleAction} />}
              {activeModal === 'commissionPayout' && <CommissionPayoutForm onClose={() => setActiveModal(null)} onSubmit={handleCommissionRequestSubmit} currentUser={currentUser} commissionRequests={commissionRequests} timeEntries={userTimeClockEntries} />}
              {activeModal === 'directiveWizard' && <DirectiveWizardModal onClose={() => setActiveModal(null)} currentUser={currentUser} onInitiate={() => {}}/>}
              {activeModal === 'advanceDirectiveForm' && <AdvanceDirectiveForm onClose={() => setActiveModal(null)} onComplete={(data) => {setCompletedAdvanceDirectiveData(data); setActiveModal('printableAdvanceDirective');}} />}
              {activeModal === 'printableAdvanceDirective' && completedAdvanceDirectiveData && <PrintableAdvanceDirective formData={completedAdvanceDirectiveData} onClose={() => setActiveModal(null)} onFileCreated={(file) => {updateState('managedFiles', [...managedFiles, file]);}} onClientAndTaskCreated={() => {}}/>}
              {activeModal === 'w9Form' && <W9Form user={currentUser} onClose={() => setActiveModal(null)} onSubmit={() => {}} />}
              {activeModal === 'viewW9' && currentUser.w9Data && <ViewW9 onClose={() => setActiveModal(null)} w9Data={currentUser.w9Data} />}
              {activeModal === 'agentCloseout' && <AgentCloseoutModal onClose={() => setActiveModal(null)} onSubmit={handleAgentCloseoutSubmit} />}
              {activeModal === 'irReportForm' && <IRReportForm onClose={() => setActiveModal(null)} onSubmit={handleIrReportSubmit} />}
              {activeModal === 'irReportSpreadsheet' && <IRReportSpreadsheet onClose={() => setActiveModal(null)} embedUrl={state.irSheetEmbedUrl} />}
              {activeModal === 'dailySummary' && <DailySummaryReport onClose={() => setActiveModal(null)} leads={leads} workLogs={workLogs} invoices={invoices} callLogs={callLogs} currentUser={currentUser} onComposeWithAttachment={handleComposeWithAttachment} />}
              {activeModal === 'generateReport' && <GenerateReport onClose={() => setActiveModal(null)} invoices={invoices} logs={workLogs} currentUser={currentUser} onComposeWithAttachment={handleComposeWithAttachment} />}
              {activeModal === 'viewAllReports' && (
                <ViewAllReports
                  onClose={() => setActiveModal(null)}
                  onSelectReport={(action) => { setActiveModal(null); handleAction(action); }}
                  state={state}
                  onOpenFile={handleOpenPortalFileById}
                  onViewTicByRef={handleViewTicByRef}
                  onUpdateComplianceStatus={currentUser?.role === 'admin' || isSheetsPinVerified ? handleUpdateComplianceRowStatus : undefined}
                  onImportPortalData={handleImportPortalDataFromSheets}
                  onNotify={(message, type) => addToast({ message, type })}
                  initialView={reportsInitialView}
                />
              )}
              {activeModal === 'weeklyReport' && <WeeklyReport onClose={() => setActiveModal(null)} invoices={invoices} logs={workLogs} quickLogs={quickLogs} currentUser={currentUser} onComposeWithAttachment={handleComposeWithAttachment} clientProgramProfiles={clientProgramProfiles} activePrograms={activePrograms} />}
              {activeModal === 'supervisorPanel' && isSupervisorMode && <SupervisorFunctions onClose={() => setActiveModal(null)} currentUser={currentUser} users={users} managedFiles={managedFiles} onFilesChange={(f) => updateState('managedFiles', f)} onInviteAgent={() => setActiveModal('inviteAgent')} onDeleteUser={(id) => updateState('users', users.filter(u => u.id !== id))} onUpdateUser={(user) => updateState('users', users.map(u => u.id === user.id ? user : u))} onResetPassword={(user) => alert(`Password reset for ${user.name}`)} announcements={announcements} onAddAnnouncement={(title, content, type, link, linkText) => { updateState('announcements', [{id: Date.now(), title, content, timestamp: new Date().toISOString(), type, link, linkText}, ...announcements]); pushSystemEmail({ subject: `[Announcement] ${title}`, body: content, category: type === 'urgent' ? 'Urgent System Notice' : 'Announcement', notificationText: `Announcement Posted: ${title}`, notificationType: type === 'urgent' ? 'warning' : 'info' }); }} onDeleteAnnouncement={(id) => updateState('announcements', announcements.filter(a => a.id !== id))} isPortalLocked={isPortalLocked} onLock={() => updateState('isPortalLocked', true)} onUnlock={() => updateState('isPortalLocked', false)} commissionRequests={commissionRequests} onUpdateRequestStatus={(id, status) => updateState('commissionRequests', commissionRequests.map(r => r.id === id ? {...r, status} : r))} onRunPayoutReport={() => setActiveModal('payoutReport')} lastPayoutRunDate={lastPayoutRunDate} closeoutRequests={closeoutRequests} onReviewCloseout={(req) => updateState('closeoutRequests', closeoutRequests.map(r => r.id === req.id ? req : r))} onRunBackup={() => {}} lastBackupDate={lastBackupDate} availableBackups={availableBackups} onRestoreBackup={(key) => {}} onToggleSystemLog={() => handleAction('toggleSystemLog')} onToggleDayAdvancementSummary={() => handleAction('toggleDayAdvancementSummary')} currentSystemDate={currentSystemDate} onAttemptAdvancement={() => {}} emailServiceEndpoint={state.emailServiceEndpoint} sheetsServiceEndpoint={state.sheetsServiceEndpoint} intakeFormEndpoint={state.intakeFormEndpoint} irSheetEmbedUrl={state.irSheetEmbedUrl} storageEndpoint={state.storageEndpoint} advanceDirectiveFormEndpoint={state.advanceDirectiveFormEndpoint} workflowInboxEmbedUrl={state.workflowInboxEmbedUrl} policyAgreementFormEndpoint={state.policyAgreementFormEndpoint} emailBccAddress={state.emailBccAddress} onUpdateSystemConfig={(config) => {setState(s => s ? { ...s, ...config } : null); logAction('System Config', `Updated service endpoints.`);}} onBulkUploadWorkflowItems={(items) => {}} agentGroups={agentGroups} onUpdateAgentGroups={(groups) => updateState('agentGroups', groups)} onAdvanceGroupDate={(id) => {}} initialUserIdToManage={initialUserIdToManage} onClearAllWorkflow={async () => ({success: false, message: "Not implemented"})} onCheckForUpdates={checkForUpdates} clientFormTemplates={clientFormTemplates} onUpdateClientFormTemplates={(templates) => updateState('clientFormTemplates', templates)} tosSignaturesEmbedUrl={state.tosSignaturesEmbedUrl} onOpenSheetsManager={() => handleAction('toggleSheetsDataManager')} />}
              {activeModal === 'emailClient' && <EmailClient onClose={() => setActiveModal(null)} onMinimize={() => setActiveModal(null)} onCompose={handleComposeEmail} onReply={handleReplyEmail} onCreateWorkflow={handleCreateWorkflowFromEmail} inboxEmails={inboxEmails} systemEmails={systemEmails} sentEmails={sentEmails} trashEmails={trashEmails} onEmailsChange={handleEmailsChange} onRefreshEmails={handleRefreshEmails} onArchiveEmails={handleArchiveEmails} syncError={mailboxSyncNotice} />}
              {activeModal === 'webBrowser' && <WebBrowser initialUrl={browserUrl} onClose={() => setActiveModal(null)} />}
              {activeModal === 'composeEmail' && <ComposeEmail currentUser={currentUser} onClose={() => setActiveModal('emailClient')} onEmailSent={handleEmailSent} data={composeEmailData} onDataChange={setComposeEmailData} onOpenContacts={() => setActiveModal('contactList')} onOpenTemplates={() => setActiveModal('emailTemplates')} isReply={!!emailToReply} users={users} bccAddress={state.emailBccAddress} attachment={composeAttachment} onAttachmentChange={setComposeAttachment} attachments={composeAttachments} onAttachmentsChange={setComposeAttachments} managedFiles={managedFiles} />}
              {activeModal === 'contactList' && <ContactListModal onClose={() => setActiveModal('composeEmail')} onSelect={(email) => setComposeEmailData(d => ({ ...d, to: email }))} users={users} leads={leads} />}
              {activeModal === 'emailTemplates' && <EmailTemplatesModal onClose={() => setActiveModal('composeEmail')} onSelect={(template) => setComposeEmailData(d => ({...d, subject: template.subject, body: template.body}))} />}
              {activeModal === 'fileManager' && <FileManager onClose={() => setActiveModal(null)} files={managedFiles} onFilesChange={(f) => updateState('managedFiles', f)} folders={folders} onFoldersChange={(f) => updateState('folders', f)} onOpenFile={setPdfToView} initialFileOrFolderId={initialFileOrFolderId} />}
              {activeModal === 'systemLog' && <SystemLogViewer onClose={() => setActiveModal(null)} logs={systemLogs} />}
              {activeModal === 'dayAdvancementSummary' && <DayAdvancementSummary onClose={() => setActiveModal(null)} logs={dayAdvancementLogs} />}
              {activeModal === 'invoiceSpreadsheet' && <InvoiceSpreadsheetReport onClose={() => setActiveModal(null)} invoices={invoices} />}
              {activeModal === 'timesheetReport' && <TimesheetReport onClose={() => setActiveModal(null)} timeEntries={userTimeClockEntries} />}
              {activeModal === 'dateWarning' && <DateWarningModal onClose={() => setShowDateWarning(false)} onNavigate={() => { setShowDateWarning(false); handleAction('toggleSupervisorPanel'); }} daysPastDue={daysPastDue} />}
              {activeModal === 'workflowInbox' && <WorkflowInbox onClose={() => setActiveModal(null)} workflowItems={workflowItems} onUpdateWorkflowItems={(items) => updateState('workflowItems', items)} currentUser={currentUser} initialSelectedItemId={initialWorkflowItemId} onOpenFileInViewer={setPdfToView} onRefreshItems={async () => {}} isSupervisor={isSupervisorMode} onDeleteWorkflowItem={(id) => updateState('workflowItems', workflowItems.filter(i => i.id !== id))} users={users} managedFiles={managedFiles} clientProfiles={clientProgramProfiles} />}
              {activeModal === 'signatureReport' && <SignatureReport onClose={() => setActiveModal(null)} records={signatureRecords} />}
              {activeModal === 'tosSignaturesReport' && <TosSignaturesReport onClose={() => setActiveModal(null)} embedUrl={state.tosSignaturesEmbedUrl} />}
              {activeModal === 'quickLogReport' && <QuickLogReport onClose={() => setActiveModal(null)} logs={quickLogs} onClearLogs={() => updateState('quickLogs', [])} currentUser={currentUser} />}
              {activeModal === 'quickLog' && (
                <QuickLogModal 
                  onClose={() => setActiveModal(null)} 
                  currentUser={currentUser} 
                  onLog={(entry) => updateState('quickLogs', [{...entry, id: Date.now().toString()}, ...quickLogs])}
                  onSubmit={(note) => {
                    const entry: QuickLogEntry = {
                      id: Date.now().toString(),
                      timestamp: new Date().toISOString(),
                      userName: currentUser?.name || 'Agent',
                      userId: currentUser?.empId || String(currentUser?.id || 'AMP-001'),
                      systemDate: new Date().toLocaleDateString(),
                      currentView: 'Quick Log',
                      note: note.trim() || 'General activity check-in',
                      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'AMP-Client',
                      openTasksCount: 0,
                      timeInView: 'N/A'
                    };
                    updateState('quickLogs', [entry, ...quickLogs]);
                    logAction('Quick Log', `Added entry: ${note.slice(0, 50)}...`);
                    return { success: true, message: 'Log entry recorded successfully!' };
                  }}
                />
              )}
              {activeModal === 'helpdesk' && <Helpdesk currentUser={currentUser} tickets={helpdeskTickets} onAddTicket={handleAddHelpdeskTicket} onUpdateTicket={handleUpdateHelpdeskTicket} onClose={() => setActiveModal(null)} initialTicketId={initialHelpdeskTicketId} />}
              {activeModal === 'helpdeskAdmin' && isSupervisorMode && <HelpdeskAdmin tickets={helpdeskTickets} users={users} currentUserName={currentUser?.name} onUpdateTicket={(ticketId, updates, replyMessage) => {
                const now = new Date().toISOString();
                updateState('helpdeskTickets', helpdeskTickets.map(t => {
                  if (t.id !== ticketId) return t;
                  return {
                    ...t,
                    ...updates,
                    lastUpdatedDate: now,
                    updates: replyMessage ? [...t.updates, { author: currentUser?.name || 'Support Staff', message: replyMessage, timestamp: now }] : t.updates,
                  };
                }));
              }} onClose={() => setActiveModal(null)} />}
              {/* FIX: Passed handleLihtcDocumentUpload to LihtcUploadForm */}
              {activeModal === 'lihtcUpload' && <LihtcUploadForm onClose={() => setActiveModal(null)} properties={lihtcProperties} onAddDocument={handleLihtcDocumentUpload} onAddProperty={(p) => { const newProp = {...p, id:`prop-${Date.now()}`}; updateState('lihtcProperties', [...lihtcProperties, newProp]); return newProp; }} currentUser={currentUser} files={managedFiles} clientProfiles={clientProgramProfiles} />}
              {activeModal === 'lihtcReports' && <LihtcReportsView onClose={() => setActiveModal(null)} documents={lihtcDocuments} properties={lihtcProperties} files={managedFiles} onUpdateDocument={(doc) => {
                if (doc.status === 'Approved' || doc.status === 'Awaiting Corrections' || doc.status === 'Denied') {
                  handleSupervisorReview(doc, doc.status, doc.complianceReviewNotes || doc.correctionNotes || `Status updated to ${doc.status} in Compliance Reports.`);
                  return;
                }
                updateState('lihtcDocuments', lihtcDocuments.map(d => d.id === doc.id ? doc : d));
              }} isSupervisor={isSupervisorMode} clientProfiles={clientProgramProfiles} users={users} onViewTic={(doc) => handleViewTic(doc, false)} />}
              {activeModal === 'lihtcAnnualReport' && <LihtcAnnualReport onClose={() => setActiveModal(null)} documents={lihtcDocuments} properties={lihtcProperties} files={managedFiles} />}
              {activeModal === 'lihtcTicForm' && <LihtcTicForm onClose={() => { setActiveModal(ticReturnModal); setTicReturnModal(null); setTicFormInitialData(null); setTicToCorrect(null); }} properties={lihtcProperties} onSubmit={handleTicFormSubmit} initialData={ticFormInitialData} docToCorrect={ticToCorrect} />}
              {activeModal === 'viewTic' && ticToView && <PrintableTic ticData={ticToView.data} doc={ticToView.doc} properties={lihtcProperties} onClose={() => { setActiveModal(ticReturnModal); setTicReturnModal(null); setTicToView(null); }} onFileCreated={handleTicFileCreated} onEdit={handleEditTic} docId={editingTicDocumentId} isSupervisorReview={ticToView.isSupervisorReview} profileId={ticToView.profileId} onSupervisorReview={handleSupervisorReview} onStartSubsidySync={handleStartSubsidySync} managedFiles={managedFiles} clientProfiles={clientProgramProfiles} onOpenFileInViewer={(file) => setPdfToView(file)} onSaveTicData={handleSaveTicDataFromViewer} onSaveComplianceReview={handleSaveComplianceReviewFromViewer} onSaveCompiledAttachments={handleSaveCompiledAttachmentsFromViewer} onDeleteGeneratedAttachment={handleDeleteGeneratedAttachmentFromViewer} onSubmitToComplianceReview={handleSubmitToComplianceReviewFromViewer} onAddClientFileNote={handleAddClientFileNoteFromViewer} reviewerName={currentUser?.name} customChecklistItems={state.customComplianceChecklistItems || []} onUpdateCustomChecklistItems={handleUpdateCustomChecklistItems} onUpdateProfileCustomChecklistItems={handleUpdateProfileCustomChecklistItems} />}
              {activeModal === 'subsidySyncPin' && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"><CompliancePinModal onClose={() => { setActiveModal(null); setTicForSubsidySync(null); setSubsidySyncProfileId(null); }} onSuccess={() => setActiveModal('subsidySync')} /></div>}
              {activeModal === 'subsidySync' && ticForSubsidySync && (() => {
                  const headMember = ticForSubsidySync.householdMembers?.find(m => m.relationship === 'HEAD') || ticForSubsidySync.householdMembers?.[0];
                  const headLastName = (headMember?.lastName || '').trim().toLowerCase();
                  const headFullName = `${headMember?.firstName || ''} ${headMember?.lastName || ''}`.trim().toLowerCase();
                  const unitNum = (ticForSubsidySync.unitNumber || '').trim();
                  const explicitCf = (ticForSubsidySync.clientFileNumber || '').trim();
                  const matchedProfile = clientProgramProfiles.find(p => 
                      (subsidySyncProfileId && p.id === subsidySyncProfileId) ||
                      (explicitCf && p.clientFileNumber === explicitCf) ||
                      (unitNum && p.ticData?.unitNumber === unitNum) || 
                      (headFullName && p.clientName.toLowerCase().includes(headFullName)) ||
                      (headLastName && p.clientName.toLowerCase().includes(headLastName))
                  );
                  const clientFileNumber = matchedProfile?.clientFileNumber || explicitCf || '';
                  return (
                      <SubsidySyncWizard 
                          ticData={ticForSubsidySync} 
                          clientFileNumber={clientFileNumber}
                          onClose={() => { setActiveModal(null); setTicForSubsidySync(null); setSubsidySyncProfileId(null); }} 
                          onOpenAgencyProof={() => setActiveModal('agencyProof')}
                          onOpenLandlordPortal={() => setActiveModal('landlordPortal')}
                          onOpenClientForms={() => setActiveModal('clientForms')}
                          onComplete={(packetFile, details) => {
                              updateState('managedFiles', [...managedFiles, packetFile]);
                              addNotification({ id: `subsidy-sync-${Date.now()}`, text: `SubsidySync onboarding completed for Unit ${ticForSubsidySync.unitNumber || 'N/A'}.`, type: 'success', link: { action: 'File Manager', text: 'View Packet' }});
                              
                              // Sync custom parameters and update Participation status to Approved
                              const timestamp = new Date().toLocaleString();
                              const syncLogNote = `[${timestamp}] System: SubsidySync onboarding completed. Program parameters finalized: Frequency: ${details.certFrequency} Certification, Max Award: $${parseFloat(details.maxAwardAmount || '0').toLocaleString()}. Notes: ${details.specialNotes}.\n`;
                              
                              const updatedProfiles = clientProgramProfiles.map(p => {
                                  const isMatch = (matchedProfile && p.id === matchedProfile.id) ||
                                                  (subsidySyncProfileId && p.id === subsidySyncProfileId) ||
                                                  (explicitCf && p.clientFileNumber === explicitCf) ||
                                                  (unitNum && unitNum !== 'TBD' && p.ticData?.unitNumber === unitNum && (!headLastName || p.clientName.toLowerCase().includes(headLastName)));
                                  if (isMatch) {
                                      const existingDocIds = p.documents?.otherDocumentIds || [];
                                      const updatedDocIds = existingDocIds.includes(packetFile.id) 
                                          ? existingDocIds 
                                          : [...existingDocIds, packetFile.id];
                                      return {
                                          ...p,
                                          status: p.status === 'Approved' ? ('Approved' as const) : (p.submittedToCompliance ? ('Compliance Review' as const) : p.status),
                                          certificationType: details.certFrequency as any,
                                          documents: {
                                              ...(p.documents || {}),
                                              otherDocumentIds: updatedDocIds
                                          },
                                          notes: `${p.notes || ''}${syncLogNote}`
                                      };
                                  }
                                  return p;
                              });
                              updateState('clientProgramProfiles', updatedProfiles);
                              const updatedDocs = (lihtcDocuments || []).map(d => {
                                  const isDocMatch =
                                      (explicitCf && d.data?.clientFileNumber === explicitCf) ||
                                      (matchedProfile?.documents?.ticId && d.fileId === matchedProfile.documents.ticId) ||
                                      (matchedProfile?.combinedPacketFileId && d.fileId === matchedProfile.combinedPacketFileId);
                                  if (!isDocMatch) return d;
                                  return {
                                      ...d,
                                      notes: `${syncLogNote}${d.notes || ''}`,
                                  };
                              });
                              updateState('lihtcDocuments', updatedDocs);
                              logAction('SubsidySync', `SubsidySync onboarding completed for Unit ${ticForSubsidySync.unitNumber || 'N/A'}. Parameters synced (Compliance submission & review required before approval).`);

                              // Log to Sheet
                              if (state?.sheetsServiceEndpoint && currentUser) {
                                  const tenantName = headMember
                                      ? `${headMember.firstName} ${headMember.lastName}`.trim() || 'Unknown'
                                      : 'Unknown';

                                  appendSubsidySyncLog(state.sheetsServiceEndpoint, {
                                      timestamp: new Date().toISOString(),
                                      unitNumber: ticForSubsidySync.unitNumber,
                                      tenantName: tenantName,
                                      propertyName: ticForSubsidySync.propertyName,
                                      packetFileName: packetFile.name,
                                      agentName: currentUser.name
                                  }).then(res => {
                                      if (res.success) {
                                          logAction('SubsidySync', `Logged completion for Unit ${ticForSubsidySync.unitNumber} to sheet.`);
                                      } else {
                                          console.error("Failed to log SubsidySync:", res.message);
                                      }
                                  });
                              }

                              setActiveModal(null);
                              setTicForSubsidySync(null);
                              setSubsidySyncProfileId(null);
                          }}
                      />
                  );
              })()}
              {activeModal === 'compliancePin' && <CompliancePinModal currentUser={currentUser || undefined} onClose={() => setActiveModal(null)} onSuccess={() => setActiveModal('complianceAdmin')} />}
              {activeModal === 'complianceSpreadsheetPin' && <CompliancePinModal currentUser={currentUser || undefined} onClose={() => setActiveModal(null)} onSuccess={() => setActiveModal('complianceSpreadsheet')} />}
              {activeModal === 'sheetsAdminPin' && (
                <CompliancePinModal
                  currentUser={currentUser || undefined}
                  onClose={() => setActiveModal(null)}
                  onSuccess={() => {
                    setIsSheetsPinVerified(true);
                    setActiveModal(null);
                    setMainView('Google Sheets');
                  }}
                />
              )}
              {activeModal === 'sheetSummaryPin' && (
                <CompliancePinModal
                  currentUser={currentUser || undefined}
                  onClose={() => setActiveModal(null)}
                  onSuccess={() => setActiveModal('sheetSummaryGenerator')}
                />
              )}
              {activeModal === 'footerAdminPin' && (
                <CompliancePinModal
                  currentUser={currentUser || undefined}
                  onClose={() => setActiveModal(null)}
                  onSuccess={() => {
                    setIsFooterAdminPinVerified(true);
                    setActiveModal('footerAdminConfig');
                  }}
                />
              )}
              {activeModal === 'footerAdminConfig' && isFooterAdminPinVerified && (
                <FooterAdminConfigModal
                  onClose={() => setActiveModal(null)}
                  onLockAdminSettings={() => {
                    setIsFooterAdminPinVerified(false);
                    setActiveModal(null);
                  }}
                  documents={lihtcDocuments}
                  properties={lihtcProperties}
                  customChecklistItems={state.customComplianceChecklistItems || []}
                  onUpdateCustomChecklistItems={handleUpdateCustomChecklistItems}
                  stripeCreditCheckConfig={state.stripeCreditCheckConfig}
                  onUpdateStripeConfig={(cfg) => updateState('stripeCreditCheckConfig', cfg)}
                  sheetsServiceEndpoint={state.sheetsServiceEndpoint}
                  linkedGoogleSheetId={state.linkedGoogleSheetId}
                  onUpdateSheetsConfig={(cfg) => {
                    setState((prev) =>
                      prev
                        ? {
                            ...prev,
                            sheetsServiceEndpoint: cfg.sheetsServiceEndpoint,
                            linkedGoogleSheetId: cfg.linkedGoogleSheetId,
                          }
                        : null
                    );
                    logAction('Google Sheets', 'Updated Google Apps Script endpoint & linked sheet ID from Admin Config.');
                  }}
                  onSyncAllToSheets={async () => {
                    const targetSheet =
                      (state.linkedGoogleSheetId || sheetsService.COMPLIANCE_REVIEW_SPREADSHEET_ID).trim();
                    const res = await sheetsService.exportAllPortalDataToSheet(state, targetSheet);
                    logAction('Google Sheets', res.message);
                    addToast({ message: res.message, type: res.missingAttachmentCount > 0 ? 'warning' : 'success' });
                    return res.message;
                  }}
                  isPortalLocked={isPortalLocked}
                  onTogglePortalLock={(lock) => updateState('isPortalLocked', lock)}
                  currentSystemDate={currentSystemDate}
                  isSupervisorMode={isSupervisorMode}
                  onAction={handleAction}
                  onOpenProgramsConfig={() => {
                    setActiveModal(null);
                    setMainView('AMPCAP CMS');
                  }}
                />
              )}
              {activeModal === 'complianceSpreadsheet' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm p-4">
                  <ComplianceActionsReport
                    onClose={() => setActiveModal(null)}
                    documents={lihtcDocuments}
                    properties={lihtcProperties}
                    clientProgramProfiles={clientProgramProfiles}
                    systemLogs={systemLogs}
                    files={managedFiles}
                    folders={folders}
                    currentUser={currentUser}
                    onOpenFile={(fileOrId) => {
                      if (typeof fileOrId === 'string') {
                        const resolved = resolveManagedFileById(fileOrId);
                        if (resolved) {
                          setPdfToView(resolved);
                        } else {
                          addToast({ message: 'Associated document file was not found.', type: 'warning' });
                        }
                      } else if (fileOrId) {
                        setPdfToView(fileOrId);
                      }
                    }}
                    onUpdateState={(k, v) => updateState(k as any, v)}
                    addNotification={addNotification}
                    logAction={logAction}
                  />
                </div>
              )}
              {activeModal === 'activeProgramsPin' && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"><CompliancePinModal onClose={() => setActiveModal(null)} onSuccess={() => { setActiveModal(null); setMainView('AMPCAP CMS'); }} /></div>}
              {activeModal === 'newIntake' && <NewIntakeModal onClose={() => setActiveModal(null)} activePrograms={activePrograms} leads={leads} onUpdateState={(k, v) => updateState(k, v)} clientProfiles={clientProgramProfiles} managedFiles={state.managedFiles} properties={lihtcProperties} workflowItems={workflowItems} currentUser={currentUser} emailServiceEndpoint={state.emailServiceEndpoint} />}
              {activeModal === 'complianceAdmin' && isSupervisorMode && <ComplianceDashboard documents={lihtcDocuments} properties={lihtcProperties} files={managedFiles} users={users} currentUser={currentUser} clientProfiles={clientProgramProfiles} onUpdateClientProfiles={(profiles) => updateState('clientProgramProfiles', profiles)} onGenerateTic={handleGenerateTicFromProfile} onUpdateDocument={(doc) => updateState('lihtcDocuments', lihtcDocuments.map(d => d.id === doc.id ? doc : d))} onOpenFile={setPdfToView} onAction={handleAction} onEditTic={handleEditTic} onViewTic={(doc) => handleViewTic(doc, true)} onClose={() => setActiveModal(null)} customChecklistItems={state.customComplianceChecklistItems || []} onUpdateCustomChecklistItems={handleUpdateCustomChecklistItems} />}
              {activeModal === 'lihtcForms' && <LihtcFormsModal onClose={() => setActiveModal(null)} currentUser={currentUser} lihtcTemplates={clientFormTemplates.filter(t => t.id.startsWith('lihtc'))} />}
              {activeModal === 'ticReport' && <TicReport onClose={() => setActiveModal(null)} documents={lihtcDocuments} properties={lihtcProperties} files={managedFiles} users={users} onViewTic={(doc) => handleViewTic(doc, false)} clientProfiles={clientProgramProfiles} />}
              {activeModal === 'lihtcResources' && <LihtcResources onClose={() => setActiveModal(null)} embedUrl={lihtcResourcesEmbedUrl} />}
              {activeModal === 'corpContact' && <CorpContactModal onClose={() => setActiveModal(null)} />}
              {activeModal === 'clientForms' && (
                <div className="fixed inset-0 z-[5000] bg-black/60 flex items-center justify-center p-4">
                  <ClientFormsManager
                    onClose={() => setActiveModal(null)}
                    templates={clientFormTemplates}
                    submissions={state.formSubmissions || []}
                    onUpdateTemplates={(t) => updateState('clientFormTemplates', t)}
                    onAddSubmission={(s) => updateState('formSubmissions', [...(state.formSubmissions || []), s])}
                    onUpdateSubmission={(s) => updateState('formSubmissions', (state.formSubmissions || []).map(sub => sub.id === s.id ? s : sub))}
                    onSendForm={(templateId, clientEmail, clientName, customSubject, customBody) => {
                      setComposeEmailData({
                        to: clientEmail,
                        subject: customSubject || 'Client Form Request',
                        body: customBody || `Dear ${clientName},\n\nPlease complete your requested form using the link below:\n\nhttps://weverify.works/upload-verification?recipient=helpdesk@myampcg.online\n\nThank you.`
                      });
                      setActiveModal('composeEmail');
                    }}
                    onOpenAgencyProof={() => setActiveModal('agencyProof')}
                    onOpenLandlordPortal={() => setActiveModal('landlordPortal')}
                  />
                </div>
              )}
              {activeModal === 'agencyProof' && (
                <AgencyProofPresentationModal
                  onClose={() => setActiveModal(null)}
                  currentUser={currentUser}
                  onAddWorkflowItem={(item) => updateState('workflowItems', [item, ...workflowItems])}
                  onAddManagedFile={(file) => updateState('managedFiles', [file, ...managedFiles])}
                  onOpenClientForms={() => setActiveModal('clientForms')}
                  onSendFormTemplate={(templateId, clientEmail, clientName) => {
                    setComposeEmailData({
                      to: clientEmail,
                      subject: 'Action Required: Proof of Agency & Vendor Verification Upload',
                      body: `Dear ${clientName},\n\nPlease review our Proof of Agency presentation and submit your required items (W-9, COI, Owner Rep Authorization) using our secure upload portal below:\n\nhttps://weverify.works/upload-verification?recipient=helpdesk@myampcg.online\n\nAll submitted documents will be attached and dispatched directly to helpdesk@myampcg.online.\n\nThank you,\n${currentUser.name}`
                    });
                    setActiveModal('composeEmail');
                  }}
                />
              )}
              {activeModal === 'landlordPortal' && (
                <LandlordPortalModal
                  onClose={() => setActiveModal(null)}
                  currentUser={currentUser}
                  state={state}
                  onAddNotification={(notif) => addToast({ message: notif.text, type: notif.type === 'error' ? 'warning' : 'success' })}
                  onOpenHelpdesk={() => setActiveModal('helpdesk')}
                />
              )}
              {activeModal === 'dateOverride' && <DateOverrideModal targetName={'Test'} onClose={() => setActiveModal(null)} onConfirm={() => {}} />}
              {activeModal === 'sheetSummaryGenerator' && <SheetSummaryGenerator onClose={() => setActiveModal(null)} />}
              {activeModal === 'sheetsDataManager' && (
                isSheetsPinVerified ? (
                  <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto bg-slate-50 rounded-xl shadow-2xl">
                    <SheetsDataManager
                      state={state}
                      currentUser={currentUser}
                      onUpdateState={(k, v) => updateState(k, v)}
                      onImportAllPortalData={handleImportPortalDataFromSheets}
                      onLogAction={logAction}
                      onNotify={(message, type) => addToast({ message, type })}
                      onOpenFile={handleOpenPortalFileById}
                      onUpdateComplianceStatus={handleUpdateComplianceRowStatus}
                      onClose={() => {
                        setIsSheetsPinVerified(false);
                        setActiveModal(null);
                      }}
                    />
                  </div>
                ) : (
                  <CompliancePinModal
                    currentUser={currentUser || undefined}
                    onClose={() => setActiveModal(null)}
                    onSuccess={() => setIsSheetsPinVerified(true)}
                  />
                )
              )}
              {activeModal === 'inviteAgent' && <InviteAgentModal onClose={() => setActiveModal(null)} onInvite={async (details) => {
                  if (!state?.emailServiceEndpoint) return { success: false, message: 'Email service not configured.' };
                  const newUserId = Math.max(0, ...(state?.users?.map(u => u.id) || [])) + 1;
                  const newUser: User = {
                      id: newUserId,
                      empId: `A${Math.floor(1000 + Math.random() * 9000)}`,
                      name: details.name,
                      username: details.email.split('@')[0],
                      email: details.email,
                      password: 'password',
                      role: 'agent',
                      employmentStatus: 'Active',
                      employmentType: 'Commission Based Employee',
                      position: 'Agent',
                      hasOnboarded: false,
                      w9Completed: false
                  };
                  updateState('users', [...state.users, newUser]);
                  const subject = 'Welcome to AMPCG Agent Portal';
                  const body = `Hello ${details.name},\n\nYou have been invited to join the AMPCG Agent Portal.\n\nYour username is: ${newUser.username}\nYour temporary password is: password\n\nPlease login and complete your onboarding profile.\n\nBest regards,\nAMPCG Admin`;
                  const emailResult = await emailService.sendEmail(state.emailServiceEndpoint, {
                    to: details.email,
                    subject,
                    body,
                    replyTo: 'helpdesk@myampcg.online',
                    bcc: state.emailBccAddress || 'helpdesk@myampcg.online',
                  });
                  if (emailResult.success) {
                      logAction('User Management', `Invited new agent: ${details.name} (${details.email})`);
                      return { success: true, message: 'Invitation sent successfully!' };
                  } else {
                      return { success: false, message: `Failed to send email: ${emailResult.message}` };
                  }
              }} />}
            </div>
          )}
          
          {/* ... toast and persistent components ... */}
          {pdfToView && (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[5500]">
                <PdfViewer 
                    file={pdfToView}
                    onClose={() => setPdfToView(null)}
                    onSave={handleSavePdf}
                    activeStamp={activeStamp}
                    setActiveStamp={setActiveStamp}
                />
            </div>
          )}
          
          {screenToast && (
            <div className="fixed top-6 right-6 z-[9999] max-w-lg w-full animate-fade-in-fast shadow-2xl">
              <NotificationComponent
                type={screenToast.type}
                title={screenToast.title}
                message={screenToast.message}
                onClose={() => setScreenToast(null)}
              />
            </div>
          )}

          <div className="fixed top-4 right-4 z-[1002] space-y-2 w-full max-w-sm">
            {toasts.map(toast => (
              <ToastNotification key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
            ))}
          </div>

          {showDailyScripture && <DailyScripture />}
          {!activeModal && callState !== 'idle' && (
            <PhoneDialer 
                onClose={() => setCallState('idle')} 
                callState={callState} 
                activeCall={activeCall} 
                onInitiateCall={(num) => onInitiateCall(num)}
                onHangUp={onHangUp}
            />
          )}
          {showRadioPlayer && <RadioPlayer onClose={() => setShowRadioPlayer(false)} />}
          {showStampToolbox && <StampToolbox onSelectStamp={setActiveStamp} onClose={() => setShowStampToolbox(false)} />}
          {isSupervisorMode && (
            <PersistentNotes 
              currentUser={currentUser}
              notes={state.notes}
              onNotesChange={(newNotes) => updateState('notes', newNotes)}
            />
          )}

          {showNotificationsPanel && (
            <NotificationsPanel
              notifications={notifications}
              onMarkAsRead={(id) => updateState('notifications', notifications.map(n => n.id === id ? { ...n, read: true } : n))}
              onMarkAllAsRead={() => updateState('notifications', notifications.map(n => ({ ...n, read: true })))}
              onClearAll={() => updateState('notifications', [])}
              onAction={(act) => {
                setShowNotificationsPanel(false);
                handleAction(act);
              }}
              onClose={() => setShowNotificationsPanel(false)}
            />
          )}
        </>
      )}

      {inactivityCountdownSec !== null && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-[9998] flex items-center justify-center p-4">
          <div className="bg-white border-t-8 border-amber-500 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  15-Minute Inactivity Warning
                </p>
                <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                  Session Logging Off Soon
                </h3>
              </div>
              <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-900 font-mono text-base font-black tabular-nums border border-amber-300">
                {Math.floor(inactivityCountdownSec / 60)}:{String(inactivityCountdownSec % 60).padStart(2, '0')}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              Your portal session has been inactive. For security compliance, you will be automatically logged off in{' '}
              <strong className="font-mono">{inactivityCountdownSec} seconds</strong>.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleLogout('You chose to log off during the inactivity warning.')}
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg"
              >
                Log Off Now
              </button>
              <button
                type="button"
                onClick={resetInactivityTimer}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                Stay Logged In
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const App = () => (
  <AppErrorBoundary>
    <AppInner />
  </AppErrorBoundary>
);

export default App;
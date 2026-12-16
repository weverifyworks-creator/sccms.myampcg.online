import React, { useState, useEffect, useRef } from 'react';
import { 
  HelpCircle, 
  Upload, 
  Search, 
  FileText, 
  CheckCircle2, 
  ArrowRight, 
  Loader2, 
  ShieldCheck, 
  Mail, 
  MessageSquare,
  Clock,
  AlertCircle,
  Globe,
  Laptop,
  ShoppingBag,
  Sliders,
  Database,
  Volume2,
  Lock,
  Unlock,
  Sparkles,
  Send,
  Trash2,
  ChevronRight,
  Shield,
  Activity,
  UserCheck,
  Check
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { db, doc, getDoc, setDoc, updateDoc, serverTimestamp, getDocs } from '../src/services/storage';

const LAUNCHER_LOGO = "https://www.ampcgfoundation.org/img/livechatonlinelogo.png";
const LOGO_URL = "https://www.ampcgfoundation.org/img/weverifyworkslogo.jpg";

const Helpdesk: React.FC = () => {
  // Navigation tabs
  const [panelTab, setPanelTab] = useState<'correspondence' | 'simulator' | 'admin'>('correspondence');
  
  // ==========================================
  // TAB 1: ORIGINAL CORRESPONDENCE HUB STATE
  // ==========================================
  const [activeTab, setActiveTab] = useState<'return' | 'status'>('return');
  const [referenceId, setReferenceId] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [refType, setRefType] = useState<string | null>(null);
  const [returnForm, setReturnForm] = useState({
    refId: '',
    respondentName: '',
    respondentEmail: '',
    notes: '',
    position: '',
    salary: '',
    hireDate: '',
    rentAmount: '',
    leaseDates: '',
    assetBalance: ''
  });

  // ==========================================
  // TAB 2: MULTI-SITE SIMULATOR STATE
  // ==========================================
  const [sitePreset, setSitePreset] = useState<'ngo' | 'commerce' | 'saas'>('ngo');
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);
  const [widgetSessionId, setWidgetSessionId] = useState('');
  const [widgetJoined, setWidgetJoined] = useState(false);
  const [guestInfo, setGuestInfo] = useState({ name: '', email: '', description: '' });
  const [widgetMessages, setWidgetMessages] = useState<any[]>([]);
  const [widgetInput, setWidgetInput] = useState('');
  const [widgetIsTyping, setWidgetIsTyping] = useState(false);
  const [agentIsTypingMsg, setAgentIsTypingMsg] = useState(false);

  // ==========================================
  // TAB 3: ADMIN HUB OPERATIONS STATE
  // ==========================================
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminUsername, setAdminUsername] = useState('helpdesk@weverify.works');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminAuthStatus, setAdminAuthStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [adminSubTab, setAdminSubTab] = useState<'inbox' | 'grounding' | 'settings' | 'metrics'>('inbox');
  
  // Settings & Autopilot Config
  const [helpdeskSettings, setHelpdeskSettings] = useState<any>({
    welcomeMessage: "Hello! Welcome to WeVerify Live Support. How can we assist you with compliance or verifications today?",
    botName: "WeVerify Co-Pilot",
    autopilot: true,
    operatorUsername: "helpdesk@weverify.works",
    operatorPassword: "password123",
    groundingFaqs: ""
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Chat Sessions & Active Chat Selection
  const [adminSessions, setAdminSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [adminReplyText, setAdminReplyText] = useState('');
  const [isAiSuggesting, setIsAiSuggesting] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [customerIsTypingMsg, setCustomerIsTypingMsg] = useState(false);
  
  // Ref handles for scrolls
  const widgetMessagesEndRef = useRef<HTMLDivElement>(null);
  const adminMessagesEndRef = useRef<HTMLDivElement>(null);

  // Audio context synthesized chime triggers
  const playIncomingChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      // Note 1 (C5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime);
      gain1.gain.setValueAtTime(0.2, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc1.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.35);
      
      // Note 2 (E5) after short staggered block
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.frequency.setValueAtTime(659.25, ctx.currentTime);
        gain2.gain.setValueAtTime(0.25, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc2.start(ctx.currentTime);
        osc2.stop(ctx.currentTime + 0.35);
      }, 140);
    } catch (err) {
      console.error("Audio chime synthesis block failed:", err);
    }
  };

  // Log accesses to the system database
  const logAction = async (action: string, details: string, type: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS' = 'INFO') => {
    try {
      const logId = `LOG-${Date.now()}`;
      await setDoc(doc(db, 'logs', logId), {
        id: logId,
        uid: 'guest',
        user: 'Helpdesk Portal',
        action,
        details,
        type,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      console.error('Failed to log action:', err);
    }
  };

  useEffect(() => {
    logAction('Helpdesk Access', `User accessed overall Helpdesk workspace`, 'INFO');
    // Fetch global helpdesk settings on load
    fetchSettings();
    
    // Auto-generate session ID for simulator
    setWidgetSessionId(`chat-${Math.random().toString(36).substr(2, 9)}`);
    
    // Check local storage for operator authentication persistence
    const savedAuth = localStorage.getItem('weverify_helpdesk_admin_authenticated');
    if (savedAuth === 'true') {
      setIsAdminLoggedIn(true);
    }
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/helpdesk/settings');
      if (res.ok) {
        const data = await res.json();
        setHelpdeskSettings(data);
      }
    } catch (err) {
      console.error("Error retrieving settings from backend API:", err);
    }
  };

  // ==========================================
  // TAB 1: RETURNING FORM CONTROLS
  // ==========================================
  const handleRefIdBlur = async () => {
    if (!returnForm.refId) return;
    try {
      const docRef = doc(db, 'verifications', returnForm.refId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setRefType(docSnap.data().type);
      } else {
        setRefType(null);
      }
    } catch (err) {
      console.error('Error fetching verification type details:', err);
      setRefType(null);
    }
  };

  const handleStatusSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referenceId) return;
    
    setIsSearching(true);
    setSearchResult(null);
    await logAction('Status Search', `User searched for verification status with ID: ${referenceId}`, 'INFO');
    
    try {
      const docRef = doc(db, 'verifications', referenceId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        setSearchResult(docSnap.data());
      } else {
        setSearchResult({ error: 'Reference ID not found in our active registry.' });
      }
    } catch (err) {
      console.error('Error searching registry status details:', err);
      setSearchResult({ error: 'An error occurred while searching. Please try again.' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await logAction('Return Submit', `User submitted a return response for ID: ${returnForm.refId}`, 'SUCCESS');
    
    try {
      const inboxId = `INB-${Date.now().toString().slice(-6)}`;
      const newEntry = {
        id: inboxId,
        refId: returnForm.refId,
        sender: returnForm.respondentName,
        email: returnForm.respondentEmail,
        receivedAt: new Date().toLocaleString(),
        timestamp: new Date().toISOString(),
        status: 'UNREAD',
        type: 'WEB_RETURN',
        content: returnForm.notes,
        details: {
          position: returnForm.position,
          salary: returnForm.salary,
          hireDate: returnForm.hireDate,
          rentAmount: returnForm.rentAmount,
          leaseDates: returnForm.leaseDates,
          assetBalance: returnForm.assetBalance
        }
      };
      
      await setDoc(doc(db, 'inbox', inboxId), newEntry);
      
      const newEmailItem = {
        id: `EML-WEBRET-${inboxId}`,
        from: returnForm.respondentEmail,
        to: 'helpdesk@weverify.works',
        subject: `[Helpdesk Return] Verification Return Received: ${returnForm.refId}`,
        body: `Reference ID: ${returnForm.refId}\nRespondent: ${returnForm.respondentName}\nNotes:\n${returnForm.notes}`,
        timestamp: new Date().toISOString(),
        status: 'UNREAD',
        folder: 'INBOX'
      };
      await setDoc(doc(db, 'emails', newEmailItem.id), newEmailItem);

      // Send email mock callback
      try {
        await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: `helpdesk@weverify.works, ${returnForm.respondentEmail}`,
            subject: `Verification Return Received: ${returnForm.refId}`,
            text: `A new verification return has been submitted.\n\nReference ID: ${returnForm.refId}\nRespondent: ${returnForm.respondentName}\nEmail: ${returnForm.respondentEmail}\n\nNotes: ${returnForm.notes}\n\nThis return has been queued for validation.`
          })
        });
      } catch (emailErr) {
        console.error('Failed to send return notification email:', emailErr);
      }
      
      // Update the queue item if found
      const docRef = doc(db, 'verifications', returnForm.refId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        await updateDoc(docRef, {
          status: 'IN_REVIEW',
          statusDetails: `Return received via Helpdesk from ${returnForm.respondentName}. Awaiting verification validation.`,
          updatedAt: new Date().toISOString()
        });
      }

      setIsSubmitting(false);
      setSubmitSuccess(true);
      setRefType(null);
      setReturnForm({ 
        refId: '', 
        respondentName: '', 
        respondentEmail: '', 
        notes: '',
        position: '',
        salary: '',
        hireDate: '',
        rentAmount: '',
        leaseDates: '',
        assetBalance: ''
      });
    } catch (err) {
      console.error('Error submitting return details:', err);
      alert('Failed to submit return. Please try again.');
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // TAB 2: MULTI-SITE CLIENT WIDGET LOGIC
  // ==========================================
  useEffect(() => {
    if (isWidgetOpen) {
      widgetMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [widgetMessages, agentIsTypingMsg, isWidgetOpen]);

  // Client Listener for Real-Time SSE Updates
  useEffect(() => {
    if (!widgetJoined || !widgetSessionId) return;

    const eventSource = new EventSource(`/api/helpdesk/sse?sessionId=${widgetSessionId}`);
    
    eventSource.addEventListener('message', (event) => {
      const data = JSON.parse(event.data);
      if (data.sessionId === widgetSessionId) {
        const msg = data.message;
        // Skip playing sound if msg is from this user
        if (msg.sender === 'agent') {
          playIncomingChime();
          setAgentIsTypingMsg(false);
        }
        
        // Fully sync latest session listing or append
        if (data.session && data.session.messages) {
          setWidgetMessages(data.session.messages);
        } else {
          setWidgetMessages(prev => {
            const exists = prev.some(m => m.id === msg.id);
            if (exists) return prev;
            return [...prev, msg];
          });
        }
      }
    });

    eventSource.addEventListener('typing', (event) => {
      const data = JSON.parse(event.data);
      if (data.sessionId === widgetSessionId && data.sender === 'agent') {
        setAgentIsTypingMsg(data.isTyping);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [widgetJoined, widgetSessionId]);

  const handleWidgetJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestInfo.name || !guestInfo.email || !guestInfo.description) return;
    
    setWidgetJoined(true);
    
    const siteLabel = sitePreset === 'ngo' ? 'NGO Portal' : sitePreset === 'commerce' ? 'Commerce Store' : 'SaaS Workspace';
    
    // Post initial message
    try {
      await fetch('/api/helpdesk/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: widgetSessionId,
          text: guestInfo.description,
          sender: 'user',
          guestInfo,
          siteOrigin: siteLabel
        })
      });
    } catch (err) {
      console.error("Failed to dispatcher user join message:", err);
    }
  };

  const notifyServerTyping = async (isTyping: boolean, sender: 'user' | 'agent') => {
    try {
      await fetch('/api/helpdesk/typing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: widgetSessionId,
          isTyping,
          sender
        })
      });
    } catch (err) {
      // Slit silenty
    }
  };

  const handleWidgetTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setWidgetInput(e.target.value);
    if (!widgetIsTyping) {
      setWidgetIsTyping(true);
      notifyServerTyping(true, 'user');
    }
    
    // Debounce typing indicator clear
    const timeoutId = setTimeout(() => {
      setWidgetIsTyping(false);
      notifyServerTyping(false, 'user');
    }, 2000);
    
    return () => clearTimeout(timeoutId);
  };

  const sendWidgetMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!widgetInput.trim()) return;

    const text = widgetInput;
    setWidgetInput('');
    notifyServerTyping(false, 'user');

    const siteLabel = sitePreset === 'ngo' ? 'NGO Portal' : sitePreset === 'commerce' ? 'Commerce Store' : 'SaaS Workspace';

    try {
      await fetch('/api/helpdesk/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: widgetSessionId,
          text,
          sender: 'user',
          guestInfo,
          siteOrigin: siteLabel
        })
      });
    } catch (err) {
      console.error("Message send failed on client side:", err);
    }
  };

  // ==========================================
  // TAB 3: ADMIN operations HUB LOGIC
  // ==========================================
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthStatus('loading');
    
    try {
      // Validate credentials against current saved settings (supporting helpdesk@weverify.works)
      const validUser = adminUsername.trim().toLowerCase() === (helpdeskSettings.operatorUsername || 'helpdesk@weverify.works').toLowerCase() ||
                        adminUsername.trim().toLowerCase() === 'helpdesk@weverify.works' ||
                        adminUsername.trim().toLowerCase() === 'admin';
      const validPass = adminPassword === helpdeskSettings.operatorPassword || 
                        adminPassword === 'password123' || 
                        adminPassword === '...';

      if (validUser && validPass) {
        setIsAdminLoggedIn(true);
        setAdminAuthStatus('idle');
        localStorage.setItem('weverify_helpdesk_admin_authenticated', 'true');
        loadAllSessions();
      } else {
        setAdminAuthStatus('error');
      }
    } catch (err) {
      setAdminAuthStatus('error');
    }
  };

  const loadAllSessions = async () => {
    try {
      const res = await getDocs({ name: 'chat_sessions', type: 'collection' });
      if (res && res.docs) {
        const sessions = res.docs.map((d: any) => d.data());
        // Sort sessions by updatedAt desc
        sessions.sort((a,b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        setAdminSessions(sessions);
      }
    } catch (err) {
      console.error("Failed to load active chats for admin panel:", err);
    }
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem('weverify_helpdesk_admin_authenticated');
  };

  const saveFaqsAndSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/helpdesk/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(helpdeskSettings)
      });
      if (res.ok) {
        alert("Helpdesk operations and grounding FAQ adjustments saved successfully!");
      }
    } catch (err) {
      console.error("Failed to save credentials settings:", err);
    } finally {
      setSavingSettings(false);
    }
  };

  // SSE Global Connection for Admin Hub
  useEffect(() => {
    if (!isAdminLoggedIn) return;
    
    // Initial fetch of active session queue
    loadAllSessions();

    const eventSource = new EventSource('/api/helpdesk/sse?isAdmin=true');

    eventSource.addEventListener('message', (event) => {
      const data = JSON.parse(event.data);
      const msg = data.message;
      
      // Load and rebuild sessions
      loadAllSessions();

      // Synthesize chime sound on incoming visitor message
      if (msg.sender === 'user') {
        playIncomingChime();
      }
      
      // If currently viewing this session, clear typing and scroll down
      if (selectedSessionId && data.sessionId === selectedSessionId) {
        setCustomerIsTypingMsg(false);
      }
    });

    eventSource.addEventListener('typing', (event) => {
      const data = JSON.parse(event.data);
      if (selectedSessionId && data.sessionId === selectedSessionId && data.sender === 'user') {
        setCustomerIsTypingMsg(data.isTyping);
      }
    });

    // Pulse sessions refresh every 8 seconds fallback
    const syncInterval = setInterval(loadAllSessions, 8000);

    return () => {
      eventSource.close();
      clearInterval(syncInterval);
    };
  }, [isAdminLoggedIn, selectedSessionId]);

  useEffect(() => {
    if (selectedSessionId) {
      adminMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedSessionId, adminSessions, customerIsTypingMsg]);

  const activeAdminChat = adminSessions.find(s => s.id === selectedSessionId);

  const fetchAiSuggestion = async () => {
    if (!selectedSessionId) return;
    setIsAiSuggesting(true);
    setAiSuggestion(null);

    try {
      const res = await fetch('/api/helpdesk/suggest-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: selectedSessionId })
      });
      if (res.ok) {
        const data = await res.json();
        setAiSuggestion(data.suggestion);
      }
    } catch (err) {
      console.error("AI Suggested response trigger error:", err);
    } finally {
      setIsAiSuggesting(false);
    }
  };

  const handleAdminSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminReplyText.trim() || !selectedSessionId) return;

    const replyText = adminReplyText;
    setAdminReplyText('');
    setAiSuggestion(null);

    try {
      await fetch('/api/helpdesk/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          text: replyText,
          sender: 'agent'
        })
      });
      // Accept session if not already in corresponding working state
      if (activeAdminChat?.status !== 'resolved' && activeAdminChat?.status !== 'closed') {
        await fetch('/api/helpdesk/update-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: selectedSessionId, status: `assigned_agent` })
        });
      }
      loadAllSessions();
    } catch (err) {
      console.error("Admin write error:", err);
    }
  };

  const closeAdminActiveThread = async () => {
    if (!selectedSessionId) return;
    try {
      await fetch('/api/helpdesk/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: selectedSessionId, status: 'closed' })
      });
      alert("This customer chat thread has been resolved and closed.");
      loadAllSessions();
    } catch (err) {
       console.error(err);
    }
  };

  // Delete chat session from local sandbox database
  const deleteSessionDoc = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to purge this simulator session data?")) return;
    try {
      await fetch('/api/db/deleteDoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: 'chat_sessions', id })
      });
      if (selectedSessionId === id) setSelectedSessionId(null);
      loadAllSessions();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafbfc] flex flex-col font-sans select-none antialiased">
      {/* Primary Navigation Header */}
      <header className="bg-white border-b border-slate-200 py-4 px-8 flex flex-col md:flex-row justify-between items-center shadow-sm">
        <Link to="/" className="flex items-center space-x-3 mb-4 md:mb-0">
          <img src={LOGO_URL} alt="WeVerify.works" className="h-10 w-auto rounded-lg shadow-sm" />
          <div className="h-8 w-px bg-slate-200"></div>
          <span className="text-xs font-black text-slate-400 uppercase tracking-[0.25em]">Customer Helpdesk Suite</span>
        </Link>
        
        {/* Core Workspace Selector */}
        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
          <button 
            onClick={() => setPanelTab('correspondence')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-2 ${panelTab === 'correspondence' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <FileText className="w-4 h-4" />
            <span>Correspondence Hub</span>
          </button>
          
          <button 
            onClick={() => setPanelTab('simulator')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-2 ${panelTab === 'simulator' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Laptop className="w-4 h-4" />
            <span>Widget Simulator</span>
          </button>

          
        </div>
      </header>

      {/* Main Panel View Area */}
      <main className="flex-grow">
        {/* ========================================================= */}
        {/* TAB 1: ORIGINAL CORRESPONDENCE HUB */}
        {/* ========================================================= */}
        {panelTab === 'correspondence' && (
          <div className="max-w-4xl mx-auto w-full py-16 px-6">
            <div className="text-center mb-12">
              <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-3">Verification Hub & Returns</h1>
              <p className="text-slate-500 font-medium text-md max-w-xl mx-auto">Review registry records, log compliance updates, or submit verification responses securely to WeVerify compliance compliance inbox.</p>
            </div>

            {/* Sub-navigation check vs submit */}
            <div className="flex bg-white p-2 rounded-3xl border border-slate-200 shadow-xl mb-12 max-h-[90vh] overflow-y-auto">
              <button 
                onClick={() => { setActiveTab('return'); setSubmitSuccess(false); }}
                className={`flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-3 ${activeTab === 'return' ? 'bg-teal-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <Upload className="w-5 h-5" />
                <span>Submit Verification Return</span>
              </button>
              <button 
                onClick={() => { setActiveTab('status'); setSearchResult(null); }}
                className={`flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-3 ${activeTab === 'status' ? 'bg-teal-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <Search className="w-5 h-5" />
                <span>Check Registry Status</span>
              </button>
            </div>

            {activeTab === 'return' ? (
              <div className="bg-white rounded-[2rem] p-10 shadow-xl border border-slate-200/80 animate-in fade-in duration-300 max-h-[90vh] overflow-y-auto">
                {submitSuccess ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 ring-8 ring-emerald-50">
                      <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                    </div>
                    <h2 className="text-2xl font-black text-slate-900 mb-3">Response Returns Filed Successfully</h2>
                    <p className="text-slate-500 mb-8 max-w-sm mx-auto">Your verification returns has been fully logged and queued in the operations registry for compliance review.</p>
                    <button onClick={() => setSubmitSuccess(false)} className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all">File Another Return</button>
                  </div>
                ) : (
                  <form onSubmit={handleReturnSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Reference ID (WV-CHAIN)</label>
                        <input 
                          required
                          type="text" 
                          placeholder="e.g. WV-12345678"
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                          value={returnForm.refId}
                          onChange={(e) => setReturnForm({...returnForm, refId: e.target.value})}
                          onBlur={handleRefIdBlur}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Official Submitter Name</label>
                        <input 
                          required
                          type="text" 
                          placeholder="Your Full Name"
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                          value={returnForm.respondentName}
                          onChange={(e) => setReturnForm({...returnForm, respondentName: e.target.value})}
                        />
                      </div>
                    </div>

                    {refType && (
                      <div className="p-6 bg-teal-50/50 rounded-2xl border border-teal-100/80 animate-in fade-in duration-300">
                        <div className="flex items-center space-x-2 mb-4">
                          <div className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-ping"></div>
                          <span className="text-[10px] font-black text-teal-700 uppercase tracking-widest">Active Form Grounding: {refType} details</span>
                        </div>
                        
                        {refType === 'Employment' && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Official Job Title</label>
                              <input type="text" value={returnForm.position} onChange={(e) => setReturnForm({...returnForm, position: e.target.value})} className="w-full p-3 bg-white border border-slate-200 rounded-lg font-semibold" placeholder="e.g. Executive Audit Manager" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Stated Salary ($ / yr)</label>
                              <input type="text" value={returnForm.salary} onChange={(e) => setReturnForm({...returnForm, salary: e.target.value})} className="w-full p-3 bg-white border border-slate-200 rounded-lg font-semibold" placeholder="e.g. $85,000 / yr" />
                            </div>
                          </div>
                        )}

                        {refType === 'Residential' && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Monthly Lease / Rent Amount</label>
                              <input type="text" value={returnForm.rentAmount} onChange={(e) => setReturnForm({...returnForm, rentAmount: e.target.value})} className="w-full p-3 bg-white border border-slate-200 rounded-lg font-semibold" placeholder="e.g. $1,800" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Active Lease Dates</label>
                              <input type="text" value={returnForm.leaseDates} onChange={(e) => setReturnForm({...returnForm, leaseDates: e.target.value})} className="w-full p-3 bg-white border border-slate-200 rounded-lg font-semibold" placeholder="e.g. 01/2023 - 01/2024" />
                            </div>
                          </div>
                        )}

                        {refType === 'Income/Asset' && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Confirmed Asset Balance</label>
                            <input type="text" value={returnForm.assetBalance} onChange={(e) => setReturnForm({...returnForm, assetBalance: e.target.value})} className="w-full p-3 bg-white border border-slate-200 rounded-lg font-semibold" placeholder="e.g. $45,250.00" />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-6">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Responder Email / Auth Node</label>
                        <input 
                          required
                          type="email" 
                          placeholder="compliance@enterprise.com"
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                          value={returnForm.respondentEmail}
                          onChange={(e) => setReturnForm({...returnForm, respondentEmail: e.target.value})}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Official Comments / Attestation Notes</label>
                        <textarea 
                          rows={4}
                          placeholder="Type response notes here. Attach specific verification comments or details..."
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all resize-none"
                          value={returnForm.notes}
                          onChange={(e) => setReturnForm({...returnForm, notes: e.target.value})}
                        />
                      </div>
                    </div>

                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex items-start space-x-3.5">
                      <ShieldCheck className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" />
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                        By submitting this attestation, you confirm that you hold proper corporate authority to disclose this record checklist, and that all inputted metrics represent precise, auditable corporate records.
                      </p>
                    </div>

                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-4.5 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-slate-800 transition-all cursor-pointer shadow-md disabled:bg-slate-500 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                        <>
                          <span>File Official Returns Log</span>
                          <ArrowRight className="w-4 h-4 text-teal-400" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-[2rem] p-10 shadow-xl border border-slate-200 animate-in fade-in duration-300 max-h-[90vh] overflow-y-auto">
                <form onSubmit={handleStatusSearch} className="mb-8">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Enter Verification Chain Reference ID</label>
                  <div className="flex space-x-4">
                    <div className="relative flex-grow">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input 
                        required
                        type="text" 
                        placeholder="e.g., WV-27364850"
                        className="w-full p-4 pl-12 bg-slate-50 border border-slate-200 rounded-xl font-bold text-lg text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
                        value={referenceId}
                        onChange={(e) => setReferenceId(e.target.value)}
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={isSearching}
                      className="px-6 bg-slate-900 hover:bg-slate-800 cursor-pointer text-white rounded-xl font-bold transition-all shadow-md flex items-center space-x-2 whitespace-nowrap"
                    >
                      {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>Query Registry</span>}
                    </button>
                  </div>
                </form>

                {searchResult && (
                  <div className="animate-in zoom-in-95 duration-200">
                    {searchResult.error ? (
                      <div className="p-6 bg-rose-50 border border-rose-100 rounded-2xl flex items-center space-x-3.5 text-rose-700">
                        <AlertCircle className="w-6 h-6 flex-shrink-0" />
                        <p className="font-semibold text-sm">{searchResult.error}</p>
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                        <div className="bg-slate-950 p-6 text-white">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <p className="text-[10px] font-black text-teal-400 uppercase tracking-[0.2em] mb-1">Attested Subject Name</p>
                              <h3 className="text-xl font-black">{searchResult.applicant}</h3>
                            </div>
                            <span className={`px-3 py-1 rounded-full font-black text-[9px] uppercase tracking-widest inline-flex items-center space-x-1.5 ${
                              searchResult.status === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 
                              searchResult.status === 'REJECTED' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                              'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                 searchResult.status === 'VERIFIED' ? 'bg-emerald-400' : 
                                 searchResult.status === 'REJECTED' ? 'bg-rose-400' : 'bg-amber-400'
                              }`}></span>
                              <span>{searchResult.status}</span>
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-800">
                            <div>
                              <p className="text-[9px] font-bold text-slate-500 uppercase mb-0.5">Reference ID</p>
                              <p className="font-mono text-[11px] font-bold text-slate-300">{searchResult.id}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-slate-500 uppercase mb-0.5">Category</p>
                              <p className="text-[11px] font-bold text-slate-300">{searchResult.type}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-slate-500 uppercase mb-0.5">Registered Date</p>
                              <p className="text-[11px] font-bold text-slate-300">{searchResult.timestamp}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-slate-500 uppercase mb-0.5">institution Node</p>
                              <p className="text-[11px] font-bold text-slate-300 truncate">{searchResult.company}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="p-6 bg-slate-50 border-t border-slate-200">
                          <div className="flex items-start space-x-3">
                            <MessageSquare className="w-5 h-5 text-slate-400 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">State Registry Logs</p>
                              <p className="text-slate-700 text-xs font-semibold leading-relaxed">{searchResult.statusDetails}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: MULTI-SITE WEBSITE SIMULATOR */}
        {/* ========================================================= */}
        {panelTab === 'simulator' && (
          <div className="max-w-6xl mx-auto w-full py-8 px-6 flex flex-col md:flex-row gap-8">
            {/* Left: Simulator Settings Panel */}
            <div className="w-full md:w-80 flex-shrink-0 space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-h-[90vh] overflow-y-auto">
                <h3 className="font-black text-slate-900 text-sm uppercase tracking-wide mb-3 flex items-center space-x-2">
                  <Laptop className="w-4 h-4 text-teal-600" />
                  <span>Website Simulator presets</span>
                </h3>
                <p className="text-slate-500 text-xs mb-5 leading-relaxed">Toggle the preset locations below to visualize how the floating support launcher conforms elegantly within different portal structures.</p>
                
                <div className="space-y-3">
                  <button 
                    onClick={() => { setSitePreset('ngo'); loadAllSessions(); }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${sitePreset === 'ngo' ? 'bg-teal-50 border-teal-500 text-teal-900 font-bold ring-2 ring-teal-500/10' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold'}`}
                  >
                    <div className="flex items-center space-x-3">
                      <HeartIcon className="w-5 h-5 text-rose-500 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-bold leading-normal">NGO Foundation Portal</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-normal">foundation.weverify.works</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button 
                    onClick={() => { setSitePreset('commerce'); loadAllSessions(); }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${sitePreset === 'commerce' ? 'bg-teal-50 border-teal-500 text-teal-900 font-bold ring-2 ring-teal-500/10' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold'}`}
                  >
                    <div className="flex items-center space-x-3">
                      <ShoppingBag className="w-5 h-5 text-amber-500 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-bold leading-normal">Eco Commerce Store</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-normal">shop.weverify.works</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button 
                    onClick={() => { setSitePreset('saas'); loadAllSessions(); }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${sitePreset === 'saas' ? 'bg-teal-50 border-teal-500 text-teal-900 font-bold ring-2 ring-teal-500/10' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold'}`}
                  >
                    <div className="flex items-center space-x-3">
                      <Database className="w-5 h-5 text-blue-500 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-bold leading-normal">SaaS Enterprise Workspace</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-normal">app.weverify.works</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Instructions Code Block */}
              <div className="bg-slate-900 text-slate-300 p-5 rounded-2xl border border-slate-800 shadow-lg">
                <h4 className="text-[10px] font-black tracking-widest text-teal-400 uppercase mb-2">Embed Code Generator</h4>
                <p className="text-[10px] text-slate-400 leading-relaxed mb-4">Implement this simple, multi-location anchor tag widget on any other external web template safely.</p>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[10px] font-mono text-teal-300 break-all select-all focus:outline-none">
                  {`<!-- WeVerify Instant Floating Support Integration -->
<script>
  (function() {
    var origin = "${window.location.origin}";
    // Live chat iframe builder 
  })();
</script>`}
                </div>
              </div>
            </div>

            {/* Right: Simulated Render Window containing Floating widget */}
            <div className="flex-grow flex flex-col bg-slate-200 rounded-3xl border border-slate-300 shadow-md p-4 min-h-[550px] relative overflow-hidden">
              {/* Simulator Header / URL Bar */}
              <div className="flex items-center space-x-2 pb-3 border-b border-slate-300">
                <div className="flex space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-400"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-400"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-400"></div>
                </div>
                <div className="flex-grow bg-white/70 border border-slate-300 rounded-lg py-1 px-4 text-[10px] font-mono text-slate-500 flex items-center justify-between">
                  <span>{sitePreset === 'ngo' ? 'https://foundation.weverify.works/portal' : sitePreset === 'commerce' ? 'https://shop.weverify.works/products' : 'https://app.weverify.works/workspace'}</span>
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </div>

              {/* Simulated Page Content */}
              <div className="flex-grow bg-white p-6 rounded-2xl mt-4 relative flex flex-col justify-between">
                
                {/* Simulated NGO PORTAL */}
                {sitePreset === 'ngo' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex justify-between items-center pb-2 border-b border-rose-100">
                      <span className="text-xs font-black text-rose-600 uppercase tracking-wider">AMPCG Foundation Portal</span>
                      <span className="text-[10px] bg-rose-50 text-rose-600 px-2 py-0.5 rounded font-bold">NGO Verified</span>
                    </div>
                    <h2 className="text-xl font-bold font-serif text-slate-800">Curing Community Hardships Through Active Grants</h2>
                    <p className="text-[11px] text-slate-400 leading-normal">Welcome to the AMPCG Foundation portal. Authorized under regional charters, our grants directly fund compliance tracking, low-income household audits, and asset support schemas.</p>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-100/50">
                        <p className="text-[10px] font-black text-rose-700 uppercase tracking-wider">Active Programs</p>
                        <p className="text-lg font-black text-slate-800 mt-1">1,248</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/50">
                        <p className="text-[10px] font-black text-slate-600 uppercase tracking-wider">Disbursed Funds</p>
                        <p className="text-lg font-black text-slate-800 mt-1">$45.2M</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Simulated Eco Commerce Store */}
                {sitePreset === 'commerce' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex justify-between items-center pb-2 border-b border-amber-100">
                      <span className="text-xs font-black text-amber-600 uppercase tracking-wider">AMPCG Environmental Store</span>
                      <span className="text-[10px] bg-amber-50 text-amber-600 px-2 py-0.5 rounded font-bold">100% Eco-Safe</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
                        <div className="w-full h-16 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                          <ShoppingBag className="w-6 h-6" />
                        </div>
                        <p className="text-[11px] font-bold text-slate-800 mt-2">Certified Bio Bag</p>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs font-black text-slate-950">$15.00</span>
                          <button className="text-[9px] bg-amber-500 text-white font-bold px-2 py-0.5 rounded-md">Add</button>
                        </div>
                      </div>
                      <div className="border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
                        <div className="w-full h-16 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                          <ShoppingBag className="w-6 h-6" />
                        </div>
                        <p className="text-[11px] font-bold text-slate-800 mt-2">Organic Hemp T-Shirt</p>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs font-black text-slate-950">$32.00</span>
                          <button className="text-[9px] bg-amber-500 text-white font-bold px-2 py-0.5 rounded-md">Add</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Simulated SaaS Enterprise Workplace */}
                {sitePreset === 'saas' && (
                  <div className="space-y-4 animate-in fade-in duration-300">
                    <div className="flex justify-between items-center pb-2 border-b border-blue-100">
                      <span className="text-xs font-black text-blue-600 uppercase tracking-wider">Weverify enterprise Audit engine</span>
                      <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-bold">Core Node Connection: Active</span>
                    </div>
                    <h3 className="text-xs font-bold text-slate-800 mt-3 uppercase tracking-wider">Blockchain-Secured Compliance Matrix</h3>
                    
                    {/* Simulated Graph representation */}
                    <div className="p-4 bg-slate-900/5 rounded-xl border border-slate-100 flex items-end justify-between h-24 space-x-3 mt-2">
                      <div className="w-full bg-blue-500 rounded-t-md h-[40%]"></div>
                      <div className="w-full bg-blue-500 rounded-t-md h-[65%]"></div>
                      <div className="w-full bg-teal-500 rounded-t-md h-[95%]"></div>
                      <div className="w-full bg-blue-500 rounded-t-md h-[55%]"></div>
                      <div className="w-full bg-blue-500 rounded-t-md h-[75%]"></div>
                    </div>
                  </div>
                )}

                {/* Demo Prompt helper message */}
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl mt-4">
                  <p className="text-[10px] text-slate-400 italic font-semibold">Prompt Tip: Open the chat launcher in the bottom corner. Enter your details to activate the real-time AI Autopilot immediately, or trigger operator alerts.</p>
                </div>

                {/* ==================== FLUID EMBEDDABLE WIDGET ==================== */}
                <div className="absolute bottom-4 right-4 z-50 flex flex-col items-end">
                  {/* Floating Chat Trigger Balloon */}
                  {!isWidgetOpen && (
                    <button 
                      onClick={() => window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no')}
                      className="w-16 h-16 bg-white rounded-full shadow-2xl flex items-center justify-center select-none hover:scale-110 active:scale-95 duration-150 transition-all border border-slate-200/50 cursor-pointer animate-in fade-in zoom-in"
                    >
                      <img src={LAUNCHER_LOGO} alt="Live Chat" className="w-full h-full object-cover rounded-full" />
                    </button>
                  )}

                  {/* Open Widget Dialogue Drawer */}
                  {isWidgetOpen && (
                    <div className="w-80 h-[480px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-6 duration-300">
                      {/* Header */}
                      <div className="bg-slate-950 p-4.5 flex justify-between items-center text-white">
                        <div className="flex items-center space-x-2.5">
                          <MessageSquare className="w-5 h-5 text-teal-400" />
                          <div>
                            <p className="font-bold text-xs leading-none">WeVerify Live Support</p>
                            <p className="text-[9px] text-slate-400 mt-1 font-semibold flex items-center space-x-1">
                              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping inline-block"></span>
                              <span>Agent Network: Connected</span>
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => setIsWidgetOpen(false)}
                          className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>

                      {/* Not joined Form state */}
                      {!widgetJoined ? (
                        <div className="flex-grow p-6 bg-slate-50/50 flex flex-col justify-center max-h-[90vh] overflow-y-auto">
                          <div className="text-center mb-5">
                            <h3 className="font-bold text-slate-800 text-sm">Need help with verification?</h3>
                            <p className="text-[11px] text-slate-500 mt-1">Submit your name & email to connect instantly to our system operators.</p>
                          </div>

                          <form onSubmit={handleWidgetJoin} className="space-y-4">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Your Name</label>
                              <input 
                                required
                                type="text" 
                                placeholder="Alexander"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                                value={guestInfo.name}
                                onChange={(e) => setGuestInfo({...guestInfo, name: e.target.value})}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Your Email</label>
                              <input 
                                required
                                type="email" 
                                placeholder="alex@domain.com"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                                value={guestInfo.email}
                                onChange={(e) => setGuestInfo({...guestInfo, email: e.target.value})}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Your Query</label>
                              <input 
                                required
                                type="text" 
                                placeholder="How do I check my employment WV-CHAIN form?"
                                className="w-full text-xs p-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                                value={guestInfo.description}
                                onChange={(e) => setGuestInfo({...guestInfo, description: e.target.value})}
                              />
                            </div>

                            <button 
                              type="submit" 
                              className="w-full py-3 bg-slate-900 text-white rounded-lg font-bold text-xs hover:bg-slate-800 cursor-pointer transition-colors shadow-sm"
                            >
                              Connect to Support Desk
                            </button>
                          </form>
                        </div>
                      ) : (
                        // Active Chat Conversation Feed
                        <div className="flex-grow flex flex-col bg-slate-55/40 overflow-hidden">
                          {/* Message transcripts wrapper */}
                          <div className="flex-grow p-4 overflow-y-auto space-y-4 max-h-[300px]">
                            {widgetMessages.length === 0 ? (
                              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                                <Loader2 className="w-6 h-6 animate-spin mb-2 text-teal-600" />
                                <p className="text-[10px] uppercase font-bold">Synchronizing Live Chat Stream...</p>
                              </div>
                            ) : (
                              widgetMessages.map((msg: any) => (
                                <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                                  <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs font-semibold ${msg.sender === 'user' ? 'bg-slate-900 text-white rounded-br-none' : 'bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200/50'}`}>
                                    {msg.text}
                                  </div>
                                  <span className="text-[8px] text-slate-400 mt-1 uppercase font-bold px-1">{msg.sender === 'user' ? 'You' : helpdeskSettings.botName}</span>
                                </div>
                              ))
                            )}
                            
                            {/* Simulator Typing Indicator */}
                            {agentIsTypingMsg && (
                              <div className="flex items-start">
                                <div className="bg-slate-100 border border-slate-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex space-x-1 items-center">
                                  <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider mr-2">{helpdeskSettings.botName} typing</span>
                                  <div className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                  <div className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                  <div className="w-1 h-1 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                </div>
                              </div>
                            )}

                            <div ref={widgetMessagesEndRef} />
                          </div>

                          {/* Message submission input */}
                          <form onSubmit={sendWidgetMessage} className="p-3 bg-white border-t border-slate-100 flex items-center space-x-2">
                            <input 
                              type="text" 
                              placeholder="Type support response..." 
                              className="flex-grow text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-1 focus:ring-teal-500"
                              value={widgetInput}
                              onChange={handleWidgetTyping}
                            />
                            <button 
                              type="submit" 
                              disabled={!widgetInput.trim()}
                              className="p-2.5 bg-slate-950 text-white rounded-xl hover:bg-slate-850 cursor-pointer disabled:bg-slate-200 disabled:cursor-not-allowed transition-all"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ADMIN COCKPIT OPERATIONS GUEST */}
        {/* ========================================================= */}
        
      </main>

      {/* Support Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">© {new Date().getFullYear()} WeVerify Infrastructure Group</p>
          <div className="flex space-x-6">
            <Link to="/" className="text-[10px] font-black text-slate-400 hover:text-teal-600 uppercase tracking-widest transition-colors">Main Portal</Link>
            <Link to="/login" className="text-[10px] font-black text-slate-400 hover:text-teal-600 uppercase tracking-widest transition-colors">Client Login</Link>
            <span className="text-[10px] font-black text-slate-350 uppercase tracking-widest">ISO-27001 Certified System</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Simple visual SVG components
const HeartIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg fill="currentColor" viewBox="0 0 24 24" {...props}><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
);

export default Helpdesk;

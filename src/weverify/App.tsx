import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Shield, LogIn, UserPlus, HelpCircle, Mail, ExternalLink, Menu, X, Zap, ClipboardList, LayoutDashboard, Phone } from 'lucide-react';
import LandingPage from './pages/LandingPage';
import IntroPage from './pages/IntroPage';
import VerificationDashboard from './pages/VerificationDashboard';
import ForensicAudit from './pages/ForensicAudit';
import IdentityVerification from './pages/IdentityVerification';
import VerificationFormGenerator from './pages/VerificationFormGenerator';
import VerificationQueue from './pages/VerificationQueue';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import Registration from './pages/Registration';
import LoginPage from './pages/LoginPage';
import EmailVerification from './pages/EmailVerification';
import Helpdesk from './pages/Helpdesk';
import LiveAssistant from './components/LiveAssistant';
import { GlobalSupportWidget } from '../../components/GlobalSupportWidget';
import Certifications from '../../pages/Certifications';
import { Dashboard } from '../../pages/Dashboard';
import { ClientList } from '../../pages/ClientList';
import { ClientDetail } from '../../pages/ClientDetail';
import IntakeForm from '../../pages/IntakeForm';
import { AuthProvider, useAuth } from './src/components/AuthProvider';
import { auth, signOut, db, collection, onSnapshot, doc } from './src/services/storage';

const LOGO_URL = "https://www.ampcgfoundation.org/img/weverifyworkslogo.jpg";
const SECONDARY_LOGO_URL = "https://www.ampcgfoundation.org/img/WeVerifyAMPProVerify.gif";

const ProtectedRoute = ({ children }: { children?: React.ReactNode }) => {
  const { user, isAdmin, loading } = useAuth();
  
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Zap className="w-12 h-12 text-teal-600 animate-pulse" /></div>;
  
  return (user && isAdmin) ? <>{children}</> : <Navigate to="/admin/login" replace />;
};

const UserProtectedRoute = ({ children }: { children?: React.ReactNode }) => {
  const { user, loading } = useAuth();
  const isEditRoute = window.location.hash.includes('edit=');
  
  if (loading && !isEditRoute) return <div className="min-h-screen flex items-center justify-center"><Zap className="w-12 h-12 text-teal-600 animate-pulse" /></div>;
  
  return (user || isEditRoute) ? <>{children}</> : <Navigate to="/login" replace />;
};

export interface WeVerifyAppProps {
  onAdminLoginClick?: () => void;
  onRegistrationClick?: () => void;
  isIntegrated?: boolean;
}

const AppContent: React.FC<WeVerifyAppProps> = ({ onAdminLoginClick, onRegistrationClick, isIntegrated }) => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const { user, isAdmin, loading } = useAuth();
  const [isAgentOnline, setIsAgentOnline] = useState(false);
  const [bannerSettings, setBannerSettings] = useState({ isActive: false, message: '' });

  useEffect(() => {
    const unsubscribeAgents = onSnapshot(collection(db, 'agents'), (snapshot) => {
      const agents = snapshot.docs.map((d: any) => d.data());
      setIsAgentOnline(agents.some((a: any) => a.status === 'ACTIVE'));
    });

    const unsubscribeBanner = onSnapshot(doc(db, 'system', 'banner_settings'), (docSnap) => {
      if (docSnap.exists()) {
        setBannerSettings(docSnap.data() as { isActive: boolean, message: string });
      }
    });

    return () => {
      unsubscribeAgents();
      unsubscribeBanner();
    };
  }, []);

  useEffect(() => {
    const handleOpenAdminLogin = () => {
      if (onAdminLoginClick) {
        onAdminLoginClick();
      }
    };

    const handleOpenPortalRegister = () => {
      if (onRegistrationClick) {
        onRegistrationClick();
      }
    };

    window.addEventListener('wv-open-portal-login', handleOpenAdminLogin);
    window.addEventListener('wv-open-portal-register', handleOpenPortalRegister);
    return () => {
      window.removeEventListener('wv-open-portal-login', handleOpenAdminLogin);
      window.removeEventListener('wv-open-portal-register', handleOpenPortalRegister);
    };
  }, [onAdminLoginClick, onRegistrationClick]);

  const handleAdminLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('wv_admin_auth');
    localStorage.removeItem('wv_admin_email');
    navigate('/admin/login');
  };

  const handleUserLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('wv_auth');
    localStorage.removeItem('wv_user_email');
    localStorage.removeItem('wv_tokens');
    navigate('/login');
  };

  const location = useLocation();
  const isServicesPage = location.pathname === '/home';

  const handleScrollToPlans = (e: React.MouseEvent) => {
    if (location.pathname === '/home') {
      e.preventDefault();
      document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' });
      setIsMenuOpen(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col relative ${location.pathname === '/live-chat-widget' ? 'bg-transparent' : 'bg-white'}`}>
      
      {/* Announcement Banner */}
      {bannerSettings.isActive && (bannerSettings.message || location.pathname.startsWith('/admin')) && location.pathname !== '/live-chat-widget' && (
        <div className="w-full bg-slate-900 text-white px-4 py-3 text-center text-sm font-medium z-[70] sticky top-0">
          {bannerSettings.message || 'System Notification (No message configured)'}
        </div>
      )}

      {/* Navigation */}
      {!isIntegrated && location.pathname !== '/live-chat-widget' && (
      <nav className={`sticky z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 print:hidden shadow-sm relative overflow-hidden ${bannerSettings.isActive ? 'top-[44px]' : 'top-0'}`}>
          {/* Background Image Overlay */}
          <div 
            className="absolute inset-0 z-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: 'url("https://www.ampcgfoundation.org/img/WeVerifyAMPProVerify.gif")',
              backgroundSize: 'auto 100%',
              backgroundRepeat: 'repeat-x',
              backgroundPosition: 'center left'
            }}
          />

          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="flex justify-between h-40 items-center py-2">
              <Link to="/" className="flex items-center group relative">
                {logoError ? (
                  <div className="flex items-center space-x-2">
                    <Shield className="w-24 h-24 text-teal-600" />
                    <span className="text-4xl font-black tracking-tighter text-slate-900">WeVerify<span className="text-teal-600">.works</span></span>
                  </div>
                ) : (
                  <div className="relative">
                    <img 
                      src={LOGO_URL} 
                      alt="WeVerify.works"
                      onError={() => setLogoError(true)}
                      className="h-40 w-auto object-contain transition-transform group-hover:scale-105"
                    />
                    {isAgentOnline && (
                      <div className="absolute bottom-2 right-2 flex items-center space-x-1 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full shadow-sm border border-emerald-100">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">Agent Online</span>
                      </div>
                    )}
                  </div>
                )}
              </Link>
              
              {/* Desktop Nav */}
              <div className="hidden md:flex items-center space-x-8">
                <a href="tel:8323040123" className="flex items-center space-x-3 bg-teal-50 px-4 py-2 rounded-full border border-teal-100 hover:bg-teal-100 transition-colors">
                  <Phone className="w-5 h-5 text-teal-600 animate-pulse" />
                  <span className="text-teal-900 font-black text-lg tracking-wider">832.304.0123</span>
                </a>
                <a href="https://weverify.works" className="text-slate-900 hover:text-teal-600 font-black text-xs transition-colors uppercase tracking-[0.2em]">
                  Home
                </a>
                <Link to="/home#plans" onClick={handleScrollToPlans} className="text-slate-900 hover:text-teal-600 font-black text-xs transition-colors uppercase tracking-[0.2em]">
                  Plans & Pricing
                </Link>
                <Link to="/certifications" className="text-slate-900 hover:text-teal-600 font-black text-xs transition-colors uppercase tracking-[0.2em]">
                  Certifications
                </Link>
                <Link to="/clients" className="text-slate-900 hover:text-teal-600 font-black text-xs transition-colors uppercase tracking-[0.2em]">
                  Clients
                </Link>
                {isAdmin ? (
                  <>
                    <Link to="/admin/dashboard" className="flex items-center space-x-2 text-slate-900 hover:text-teal-600 font-black text-xs transition-colors uppercase tracking-[0.2em]">
                      <LayoutDashboard className="w-4 h-4 text-teal-500" />
                      <span>Team CMS</span>
                    </Link>
                    <button onClick={handleAdminLogout} className="text-slate-400 hover:text-red-600 font-black text-xs uppercase tracking-[0.2em] transition-colors">Logout</button>
                  </>
                ) : user ? (
                  <>
                    <Link to="/dashboard" className="flex items-center space-x-2 text-slate-900 hover:text-teal-600 font-black text-xs transition-colors uppercase tracking-[0.2em]">
                      <LayoutDashboard className="w-4 h-4 text-teal-500" />
                      <span>Verification Dashboard</span>
                    </Link>
                    <Link to="/generate" className="flex items-center space-x-2 text-slate-500 hover:text-teal-600 font-bold text-xs transition-colors uppercase tracking-[0.2em]">
                      <Zap className="w-4 h-4" />
                      <span>Start Verification</span>
                    </Link>
                    <Link to="/queue" className="flex items-center space-x-2 text-slate-500 hover:text-teal-600 font-bold text-xs transition-colors uppercase tracking-[0.2em]">
                      <ClipboardList className="w-4 h-4" />
                      <span>My Registry</span>
                    </Link>
                    <button onClick={handleUserLogout} className="text-slate-400 hover:text-red-600 font-black text-xs uppercase tracking-[0.2em] transition-colors">Logout</button>
                  </>
                ) : (
                  <div className="flex items-center space-x-4">
                    <Link to="/login" className="px-6 py-3 border border-slate-200 text-slate-900 rounded-full font-black text-[11px] transition-colors uppercase tracking-[0.2em] hover:bg-slate-50">
                      Login
                    </Link>
                    {onRegistrationClick ? (
                      <button onClick={onRegistrationClick} className="px-6 py-3 bg-slate-900 text-white rounded-full font-black text-[11px] transition-colors uppercase tracking-[0.2em] hover:bg-slate-800">
                        Get Started
                      </button>
                    ) : (
                      <Link to="/register" className="px-6 py-3 bg-slate-900 text-white rounded-full font-black text-[11px] transition-colors uppercase tracking-[0.2em] hover:bg-slate-800">
                        Get Started
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-slate-600">
                  {isMenuOpen ? <X /> : <Menu />}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Nav */}
          {isMenuOpen && (
            <div className="md:hidden bg-white border-b border-slate-200 px-4 py-8 space-y-6 animate-in slide-in-from-top duration-300">
              <a href="https://weverify.works" onClick={() => setIsMenuOpen(false)} className="block text-slate-900 font-black text-xl uppercase tracking-wider">Home</a>
              <Link to="/home#plans" onClick={handleScrollToPlans} className="block text-slate-900 font-black text-xl uppercase tracking-wider">Plans & Pricing</Link>
              {isAdmin ? (
                <>
                  <Link to="/admin/dashboard" onClick={() => setIsMenuOpen(false)} className="block text-slate-900 font-black text-xl uppercase tracking-wider">Team CMS</Link>
                  <button onClick={() => { handleAdminLogout(); setIsMenuOpen(false); }} className="block text-red-600 font-black text-xl uppercase tracking-wider text-left">Logout</button>
                </>
              ) : user ? (
                <>
                  <Link to="/dashboard" onClick={() => setIsMenuOpen(false)} className="block text-slate-900 font-black text-xl uppercase tracking-wider">Verification Dashboard</Link>
                  <Link to="/generate" onClick={() => setIsMenuOpen(false)} className="block text-slate-900 font-black text-xl uppercase tracking-wider">Start Verification</Link>
                  <Link to="/queue" onClick={() => setIsMenuOpen(false)} className="block text-slate-900 font-black text-xl uppercase tracking-wider">My Registry</Link>
                  <button onClick={() => { handleUserLogout(); setIsMenuOpen(false); }} className="block text-red-600 font-black text-xl uppercase tracking-wider text-left">Logout</button>
                </>
              ) : (
                <div className="space-y-4">
                  <Link to="/login" onClick={() => setIsMenuOpen(false)} className="block px-6 py-4 border border-slate-200 text-slate-900 rounded-2xl font-black text-sm uppercase tracking-wider text-center">Login</Link>
                  {onRegistrationClick ? (
                    <button onClick={() => { setIsMenuOpen(false); onRegistrationClick(); }} className="block px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-wider text-center w-full">Get Started</button>
                  ) : (
                    <Link to="/register" onClick={() => setIsMenuOpen(false)} className="block px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-wider text-center">Get Started</Link>
                  )}
                </div>
              )}
            </div>
          )}
        </nav>
        )}

        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<IntroPage onRegistrationClick={onRegistrationClick} />} />
            <Route path="/home" element={<LandingPage onRegistrationClick={onRegistrationClick} />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<Registration />} />
            <Route path="/verify-email" element={<EmailVerification />} />
            <Route path="/dashboard" element={<UserProtectedRoute><VerificationDashboard /></UserProtectedRoute>} />
            <Route path="/forensic-audit" element={<UserProtectedRoute><ForensicAudit /></UserProtectedRoute>} />
            <Route path="/helpdesk" element={<Helpdesk />} />
            
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            
            <Route path="/compliance" element={<div className="max-w-7xl mx-auto px-4 py-8"><Dashboard /></div>} />
            <Route path="/compliance-dashboard" element={<div className="max-w-7xl mx-auto px-4 py-8"><Dashboard /></div>} />
            <Route path="/portal" element={<div className="max-w-7xl mx-auto px-4 py-8"><Dashboard /></div>} />
            <Route path="/certifications" element={<Certifications />} />
            <Route path="/clients" element={<ClientList />} />
            <Route path="/clients/:id" element={<ClientDetail />} />
            <Route path="/client/:id" element={<ClientDetail />} />
            <Route path="/intake" element={<IntakeForm />} />

            <Route path="/identity" element={<IdentityVerification />} />
            <Route path="/generate" element={<UserProtectedRoute><VerificationFormGenerator /></UserProtectedRoute>} />
            <Route path="/queue" element={<UserProtectedRoute><VerificationQueue /></UserProtectedRoute>} />
            <Route path="/live-chat-widget" element={<div className="bg-transparent min-h-screen"><GlobalSupportWidget /></div>} />
            
            {/* Redirect any other routes to home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {location.pathname !== '/live-chat-widget' && <LiveAssistant />}

        {/* Footer */}
        {location.pathname !== '/live-chat-widget' && (
        <footer className="bg-slate-50 text-slate-500 py-24 px-6 border-t border-slate-200 print:hidden">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16">
            <div className="col-span-1 md:col-span-2">
              <div className="mb-8">
                <Link to="/">
                   <img 
                      src={LOGO_URL} 
                      alt="WeVerify.works" 
                      className="h-32 w-auto object-contain" 
                    />
                </Link>
              </div>
              <p className="max-w-md text-base leading-relaxed text-slate-600 font-medium">
                Complete, hands-free verification management. From entity research to final registry anchoring, we handle the entire lifecycle of trust.
              </p>
              <div className="mt-10 flex space-x-10">
                <img src={SECONDARY_LOGO_URL} alt="Parent Org" className="h-10 w-auto opacity-40 grayscale" />
              </div>
            </div>

            <div>
              <h4 className="text-slate-900 font-black mb-6 text-[10px] uppercase tracking-[0.4em]">Official Correspondence</h4>
              <ul className="space-y-4 text-xs font-bold text-slate-500">
                <li className="flex flex-col">
                  <span className="text-slate-400 uppercase text-[9px] mb-1">Verification Returns</span>
                  <a href="mailto:helpdesk@weverify.works" className="text-teal-600 hover:underline flex items-center space-x-2">
                    <Mail className="w-3 h-3" />
                    <span>helpdesk@weverify.works</span>
                  </a>
                </li>
                <li className="flex flex-col">
                   <span className="text-slate-400 uppercase text-[9px] mb-1">Accounts & Helpdesk</span>
                   <a href="https://helpdesk.weverify.works" target="_blank" className="text-slate-900 hover:text-teal-600 flex items-center space-x-2 transition-colors mb-2">
                     <HelpCircle className="w-3 h-3" />
                     <span>helpdesk.weverify.works</span>
                   </a>
                </li>
                <li className="flex flex-col">
                   <span className="text-slate-400 uppercase text-[9px] mb-1">Phone Support</span>
                   <a href="tel:8323040123" className="text-slate-900 hover:text-teal-600 flex items-center space-x-2 transition-colors">
                     <Phone className="w-3 h-3 text-teal-600" />
                     <span className="font-bold text-xs">832.304.0123</span>
                   </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center text-[10px] text-slate-400 uppercase tracking-[0.2em] font-black">
            <p>© {new Date().getFullYear()} WEVERIFY GROUP. DATA PROTECTION REGISTERED.</p>
            <div className="mt-6 md:mt-0 flex space-x-8">
               <span className="flex items-center space-x-2"><Shield className="w-3.5 h-3.5 text-teal-600/40"/> <span>ISO 27001 Certified</span></span>
               <span className="flex items-center space-x-2"><Shield className="w-3.5 h-3.5 text-teal-600/40"/> <span>FCRA Compliant</span></span>
            </div>
          </div>
        </footer>
        )}
        {!location.pathname.startsWith('/admin') && location.pathname !== '/live-chat-widget' && !isIntegrated && <GlobalSupportWidget />}
        
        {/* Admin Portal Link */}
        {location.pathname !== '/admin/login' && !location.pathname.startsWith('/admin/dashboard') && location.pathname !== '/live-chat-widget' && (
          <div className="fixed bottom-6 left-6 z-50 pointer-events-auto">
            <button 
              onClick={() => {
                if (onAdminLoginClick) {
                  onAdminLoginClick();
                } else {
                  navigate('/admin/login');
                }
              }}
              className="bg-slate-900 text-white px-6 py-3 rounded-full shadow-2xl flex items-center space-x-2 hover:bg-slate-800 transition-colors border border-slate-700 group"
            >
              <Shield className="w-4 h-4 text-teal-400 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-black uppercase tracking-widest">Admin Login</span>
            </button>
          </div>
        )}
      </div>
  );
};

const App: React.FC<WeVerifyAppProps> = ({ onAdminLoginClick, onRegistrationClick, isIntegrated }) => {
  return (
    <AuthProvider>
      <AppContent onAdminLoginClick={onAdminLoginClick} onRegistrationClick={onRegistrationClick} isIntegrated={isIntegrated} />
    </AuthProvider>
  );
};

export default App;

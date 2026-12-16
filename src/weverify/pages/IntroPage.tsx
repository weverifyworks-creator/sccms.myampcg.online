import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plane, LogIn, Building2, ShieldCheck, Database, UserPlus, Quote, Volume2, Loader2, HelpCircle, Mail, LayoutDashboard, TrendingUp, BarChart3 } from 'lucide-react';
import { generateImage, generateSpeech } from '../services/gemini';

const MAIN_LOGO_URL = "http://www.ampcgfoundation.org/img/wvwvotelogoi.jpg";
const TESTIMONIAL_TEXT = "I have rental properties and needed to insure I was getting qualified tenants ... weverify.works made it so easy and I didn't have to do anything! there Fast Professional and I'd recommend them to anyone!";

const FALLBACK_BG = "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1200&auto=format&fit=crop";
const FALLBACK_PORTRAIT = "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&h=400&auto=format&fit=crop";

interface IntroPageProps {
  onRegistrationClick?: () => void;
}

const IntroPage: React.FC<IntroPageProps> = ({ onRegistrationClick }) => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);
  const [bgImageUrl, setBgImageUrl] = useState<string>(FALLBACK_BG);
  const [testimonialImgUrl, setTestimonialImgUrl] = useState<string>(FALLBACK_PORTRAIT);
  const [activeVertical, setActiveVertical] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(localStorage.getItem('wv_admin_auth') === 'true');
  const [isUserAuthenticated, setIsUserAuthenticated] = useState(localStorage.getItem('wv_auth') === 'true');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const verticals = [
    "Employment & Income",
    "Residence & Stability",
    "Income & Asset",
    "General Information"
  ];

  useEffect(() => {
    setIsVisible(true);
    
    const handleAuthChange = () => {
      setIsAdminAuthenticated(localStorage.getItem('wv_admin_auth') === 'true');
      setIsUserAuthenticated(localStorage.getItem('wv_auth') === 'true');
    };
    window.addEventListener('storage', handleAuthChange);

    // Using static images for decorative elements to save API quota
    setBgImageUrl(MAIN_LOGO_URL);
    setTestimonialImgUrl(FALLBACK_PORTRAIT);

    const interval = setInterval(() => {
      setActiveVertical(prev => (prev + 1) % verticals.length);
    }, 4000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, []);

  const handleSpeak = async () => {
    if (isSpeaking) {
      if (sourceRef.current) sourceRef.current.stop();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    const audioBuffer = await generateSpeech(TESTIMONIAL_TEXT);
    
    if (audioBuffer) {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => setIsSpeaking(false);
      source.start();
      sourceRef.current = source;
    } else {
      setIsSpeaking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center relative overflow-hidden text-slate-900 selection:bg-teal-500/20">
      {/* Background Layer */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-slate-50/90 to-slate-50"></div>
        {bgImageUrl && (
          <div className="absolute inset-0 opacity-5 mix-blend-multiply transition-opacity duration-1000 flex items-center justify-center p-10 md:p-32 pointer-events-none">
            <img src={bgImageUrl} alt="" className="w-full h-full object-contain scale-105" />
          </div>
        )}
        <div className="absolute inset-0 opacity-[0.1]" style={{ backgroundImage: 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
        <ShieldCheck className="w-16 h-16 text-teal-600/10 absolute animate-global-flight pointer-events-none" style={{ top: '15%', left: '-10%', animationDelay: '0s' }} />
        <Database className="w-12 h-12 text-teal-600/5 absolute animate-global-flight pointer-events-none" style={{ top: '65%', left: '-10%', animationDelay: '18s', animationDirection: 'reverse' }} />
        <Building2 className="w-20 h-20 text-teal-600/5 absolute animate-global-flight pointer-events-none" style={{ top: '40%', left: '-10%', animationDelay: '7s' }} />
      </div>

      <div className={`relative z-10 w-full max-w-7xl px-8 flex flex-col items-center transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        
        {/* Secondary Navigation Bar */}
        <div className="w-full bg-white/40 backdrop-blur-md border border-slate-200 rounded-2xl py-6 px-10 mb-16 flex flex-wrap justify-center gap-x-12 gap-y-4 animate-reveal shadow-xl shadow-slate-200/50 max-h-[90vh] overflow-y-auto" style={{ animationDelay: '0.1s' }}>
          <Link to="/" className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 hover:text-teal-600 transition-all flex items-center space-x-2 group">
            <div className="w-1.5 h-1.5 rounded-full bg-teal-500/20 group-hover:bg-teal-500 transition-colors"></div>
            <span>WeVerify</span>
          </Link>
          <Link to="/home" className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 hover:text-teal-600 transition-all flex items-center space-x-2 group">
            <div className="w-1.5 h-1.5 rounded-full bg-teal-500/20 group-hover:bg-teal-500 transition-colors"></div>
            <span>Services</span>
          </Link>
          <Link to="/home#plans" className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 hover:text-teal-600 transition-all flex items-center space-x-2 group">
            <div className="w-1.5 h-1.5 rounded-full bg-teal-500/20 group-hover:bg-teal-500 transition-colors"></div>
            <span>Plans & Pricing</span>
          </Link>
          {isUserAuthenticated && (
            <Link to="/queue" className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 hover:text-teal-600 transition-all flex items-center space-x-2 group">
              <div className="w-1.5 h-1.5 rounded-full bg-teal-500/20 group-hover:bg-teal-500 transition-colors"></div>
              <span>My Registry</span>
            </Link>
          )}
          <Link to="/helpdesk" className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 hover:text-teal-600 transition-all flex items-center space-x-2 group">
            <div className="w-1.5 h-1.5 rounded-full bg-teal-500/20 group-hover:bg-teal-500 transition-colors"></div>
            <span>Helpdesk</span>
          </Link>
        </div>

        {/* Video Section */}
        <div className="w-full max-w-4xl mx-auto mb-16 rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-900 animate-reveal" style={{ animationDelay: '0.2s' }}>
          <video 
            autoPlay 
            loop 
            muted 
            playsInline
            controls
            className="w-full h-auto object-cover"
          >
            <source src="https://www.ampcgfoundation.org/training/WEVERIFY.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>

        {/* Ad and Office Image Row */}
        <div className="w-full flex flex-col md:flex-row justify-center items-center gap-8 mb-16 animate-reveal" style={{ animationDelay: '0.3s' }}>
          {/* Logo Box (Ad) */}
          <div className="w-full max-w-md aspect-square md:aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-white flex items-center justify-center p-0 group">
            <img src={MAIN_LOGO_URL} alt="WeVerify" className="w-full h-full object-cover mix-blend-multiply transition-all group-hover:scale-[1.05]" />
          </div>
          
          {/* Office Image */}
          <div className="w-full max-w-md aspect-square md:aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-100 relative group">
            <img 
              src="https://www.ampcgfoundation.org/img/building.png" 
              alt="WeVerify Office" 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent flex items-end p-6">
              <div className="text-white">
                <h3 className="font-black text-xl tracking-tight">WeVerify.Works Headquarters</h3>
                <p className="text-sm text-white/80 font-medium">Professional Verification Services</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center w-full">
          
          {/* Left Column: Main Headline & Branding */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            <div className="mb-12 relative w-full">
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tighter leading-tight text-slate-900 mb-0 italic">
                <span className="block min-h-[1.2em] transition-all duration-500 animate-reveal text-slate-800" style={{ animationDelay: '0.4s' }}>
                  {verticals[activeVertical]}
                </span>
                <span className="block text-slate-900 animate-reveal font-black" style={{ animationDelay: '0.6s' }}>Verification Process</span>
              </h1>
              
              {/* Centered "on auto pilot" container */}
              <div className="mt-8 relative w-full text-center group animate-reveal" style={{ animationDelay: '0.8s' }}>
                <span className="text-2xl md:text-3xl lg:text-4xl text-teal-400 font-black italic tracking-tighter leading-[0.9] block">
                  on auto pilot.
                </span>
                
                {/* Animated Underline with Airplane Glider */}
                <div className="mt-4 h-[6px] bg-slate-200 rounded-full relative overflow-visible w-full">
                   <div className="absolute inset-0 bg-teal-400 animate-draw shadow-[0_0_25px_rgba(45,212,191,0.4)]" style={{ animationDelay: '1.2s' }}></div>
                   
                   <div className="vapor-trail" style={{ animationDelay: '1.4s' }}></div>
                   <div className="flight-glider-icon flex items-center justify-center" style={{ animationDelay: '1.4s' }}>
                      <Plane className="w-12 h-12 text-teal-500 rotate-90 fill-teal-500" />
                   </div>
                </div>
              </div>
            </div>

            {/* Introduction Summary */}
            <div className="mb-10 animate-reveal bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-slate-200 shadow-sm max-h-[90vh] overflow-y-auto" style={{ animationDelay: '1.6s' }}>
              <h3 className="text-sm font-black uppercase tracking-widest text-teal-600 mb-3">Who We Are & What We Do</h3>
              <p className="text-base text-slate-600 leading-relaxed font-medium">
                <strong className="text-slate-900 font-black">WeVerify.Works</strong> is dedicated to providing the best verification service professionally. We focus on being efficient and extremely user-friendly, ensuring we are thorough with clients' reports and expectations of full detail.
              </p>
            </div>

            {/* CTAs aligned to left for balance */}
            <div className="flex flex-col sm:flex-row items-center gap-6 w-full max-w-lg animate-reveal" style={{ animationDelay: '1.8s' }}>
              {isAdminAuthenticated ? (
                <Link 
                  to="/admin/dashboard" 
                  className="group relative w-full sm:w-auto px-10 py-6 bg-slate-900 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:scale-[1.03] active:scale-95 transition-all"
                >
                  <span className="mr-4 hud-mono text-2xl font-bold uppercase tracking-wider">Team CMS</span>
                  <LayoutDashboard className="w-6 h-6 text-teal-400" />
                </Link>
              ) : isUserAuthenticated ? (
                <Link 
                  to="/dashboard" 
                  className="group relative w-full sm:w-auto px-10 py-6 bg-slate-900 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:scale-[1.03] active:scale-95 transition-all"
                >
                  <span className="mr-4 hud-mono text-2xl font-bold uppercase tracking-wider">My Dashboard</span>
                  <LayoutDashboard className="w-6 h-6 text-teal-400" />
                </Link>
              ) : (
                <>
                  {onRegistrationClick ? (
                    <button 
                      onClick={onRegistrationClick} 
                      className="group relative w-full sm:w-auto px-10 py-6 bg-slate-900 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:scale-[1.03] active:scale-95 transition-all"
                    >
                      <span className="mr-4 hud-mono text-2xl font-bold uppercase tracking-wider">Get Started</span>
                      <UserPlus className="w-6 h-6 text-teal-400" />
                    </button>
                  ) : (
                    <Link 
                      to="/register" 
                      className="group relative w-full sm:w-auto px-10 py-6 bg-slate-900 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:scale-[1.03] active:scale-95 transition-all"
                    >
                      <span className="mr-4 hud-mono text-2xl font-bold uppercase tracking-wider">Get Started</span>
                      <UserPlus className="w-6 h-6 text-teal-400" />
                    </Link>
                  )}
                  <Link 
                      to="/login" 
                      className="group relative w-full sm:w-auto px-10 py-6 bg-white text-slate-900 border-2 border-slate-200 rounded-2xl shadow-xl flex items-center justify-center hover:scale-[1.03] active:scale-95 transition-all max-h-[90vh] overflow-y-auto"
                    >
                      <span className="mr-4 hud-mono text-2xl font-bold uppercase tracking-wider">Login</span>
                      <LogIn className="w-6 h-6 text-teal-600" />
                    </Link>
                </>
              )}
              
              <div className="flex items-center space-x-10">
                <Link to="/helpdesk" className="text-slate-400 hover:text-slate-900 font-bold text-sm tracking-[0.2em] uppercase transition-all hud-mono flex items-center space-x-2">
                  <HelpCircle className="w-4 h-4" />
                  <span>Helpdesk</span>
                </Link>
              </div>
            </div>

            {/* Business Performance Stats */}
            <div className="mt-16 w-full animate-reveal" style={{ animationDelay: '2s' }}>
              <div className="mb-6">
                <h3 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                  Improve Your <span className="text-teal-600">Total Business Performance</span>
                </h3>
                <p className="text-slate-500 text-sm font-medium mt-1">
                  By upgrading your verification processes, you unlock measurable growth across all departments.
                </p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-teal-100 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="p-2 bg-teal-50 rounded-lg">
                      <TrendingUp className="w-5 h-5 text-teal-600" />
                    </div>
                    <h4 className="font-black text-slate-900 text-xs uppercase tracking-widest">Efficiency</h4>
                  </div>
                  <p className="text-4xl font-black text-teal-500 mb-2 tracking-tighter">300%</p>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">Faster verification turnaround times, accelerating client onboarding.</p>
                </div>
                
                <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-blue-100 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <ShieldCheck className="w-5 h-5 text-blue-600" />
                    </div>
                    <h4 className="font-black text-slate-900 text-xs uppercase tracking-widest">Compliance</h4>
                  </div>
                  <p className="text-4xl font-black text-blue-500 mb-2 tracking-tighter">100%</p>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">Automated ISO & FCRA compliance, eliminating regulatory risks.</p>
                </div>

                <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-emerald-100 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="p-2 bg-emerald-50 rounded-lg">
                      <BarChart3 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h4 className="font-black text-slate-900 text-xs uppercase tracking-widest">Cost Savings</h4>
                  </div>
                  <p className="text-4xl font-black text-emerald-500 mb-2 tracking-tighter">40%</p>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">Reduction in operational overhead through automated workflows.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Client Testimonial Area */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end animate-reveal" style={{ animationDelay: '1s' }}>
            <div 
              onClick={handleSpeak}
              className={`relative p-10 bg-white/40 backdrop-blur-xl rounded-[2.5rem] border-2 border-dashed border-teal-500/30 max-w-md cursor-pointer transition-all hover:scale-[1.02] group shadow-2xl ${isSpeaking ? 'border-teal-400/60 ring-4 ring-teal-400/10' : ''}`}
            >
              <Quote className="absolute -top-6 -left-6 w-14 h-14 text-teal-500/20" />
              <p className="text-xl md:text-2xl font-medium text-slate-600 leading-relaxed italic mb-8 relative z-10">
                "{TESTIMONIAL_TEXT}"
              </p>
              
              <div className="flex items-center space-x-4 border-t border-slate-200 pt-6">
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-teal-500/20 bg-slate-100 flex items-center justify-center flex-shrink-0 shadow-inner">
                  {testimonialImgUrl ? (
                    <img src={testimonialImgUrl} alt="Sarah J." className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex items-center justify-center w-full h-full">
                       <Loader2 className="w-6 h-6 text-teal-300 animate-spin" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-lg font-black text-slate-900 leading-none">Sarah J.</p>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Property Manager</p>
                </div>
              </div>

              {/* Audio visualizer */}
              {isSpeaking && (
                <div className="absolute top-6 right-6 flex items-end space-x-1 h-6">
                  <div className="w-1.5 bg-teal-500 rounded-full animate-bounce h-full"></div>
                  <div className="w-1.5 bg-teal-500 rounded-full animate-bounce h-3/4 delay-75"></div>
                  <div className="w-1.5 bg-teal-500 rounded-full animate-bounce h-1/2 delay-150"></div>
                </div>
              )}
              
              {/* Voice Trigger (Microphone replacement) */}
              <div className={`absolute -bottom-6 -right-6 w-14 h-14 rounded-full flex items-center justify-center transition-all ${isSpeaking ? 'bg-teal-500 text-white scale-110' : 'bg-slate-900 text-teal-400 hover:bg-teal-500 hover:text-white'}`}>
                {isSpeaking ? <Loader2 className="w-7 h-7 animate-spin" /> : <Volume2 className="w-7 h-7" />}
              </div>
            </div>
            
            <p className="mt-12 text-right text-teal-950 font-black uppercase tracking-tight text-lg max-w-[450px]">
              For(Verification returns <Link to="/helpdesk" className="text-teal-600 underline">Click Here</Link>)
            </p>
          </div>

        </div>
      </div>
      
      {/* Corner HUD Data */}
      <div className="fixed bottom-10 left-10 hidden lg:block opacity-40 hud-mono text-[11px] text-teal-700 animate-reveal" style={{ animationDelay: '2s' }}>
        <p>AUDIT_NODES: ACTIVE</p>
        <p>CRYPTO_SIGN: SECURE</p>
        <p>GEO_LOC: ENCRYPTED</p>
      </div>

      <div className="fixed bottom-10 right-10 hidden lg:block opacity-40 hud-mono text-[11px] text-teal-700 animate-reveal text-right" style={{ animationDelay: '2.2s' }}>
        <p>TRUST_SCORE: 99.9%</p>
        <p>ISO_STND: 27001</p>
        <p>COMP_SYNC: STABLE</p>
      </div>
    </div>
  );
};

export default IntroPage;
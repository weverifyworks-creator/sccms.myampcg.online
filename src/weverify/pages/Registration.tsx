import React, { useState, useEffect } from 'react';
import { Database, ShieldCheck, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { auth, db, createUserWithEmailAndPassword, doc, setDoc, serverTimestamp, onSnapshot, getDoc } from '../src/services/storage';

const Registration: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    orgName: '',
    username: '',
    email: '',
    password: '',
    plan: 'TRIAL'
  });
  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [isCheckingIntake, setIsCheckingIntake] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'system', 'current_intake_batch'), (docSnap) => {
      if (docSnap.exists() && docSnap.data().status === 'OPEN') {
        setIsIntakeOpen(true);
      } else {
        setIsIntakeOpen(false);
      }
      setIsCheckingIntake(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const planParam = params.get('plan');
    if (planParam) {
      const planMap: Record<string, string> = {
        'personal': 'PERSONAL',
        'pro': 'PRO',
        'premium': 'PREMIUM'
      };
      if (planMap[planParam.toLowerCase()]) {
        setFormData(prev => ({ ...prev, plan: planMap[planParam.toLowerCase()] }));
      }
    }
  }, [location]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    // Generate a 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Determine initial tokens based on plan
    let initialTokens = 0;
    if (formData.plan === 'TRIAL') {
      initialTokens = 1;
    }

    try {
      // 1. Create user in Auth service
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;

      // 2. Store user data in storage
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: formData.email,
        username: formData.username,
        orgName: formData.orgName,
        plan: formData.plan,
        tokens: initialTokens,
        role: 'client',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isVerified: false
      });

      // 3. Store verification code in storage under both uid and email
      try {
        await setDoc(doc(db, 'verifications', user.uid), {
          code: verificationCode,
          email: formData.email.toLowerCase().trim(),
          createdAt: serverTimestamp()
        });
        await setDoc(doc(db, 'verifications', formData.email.toLowerCase().trim()), {
          code: verificationCode,
          email: formData.email.toLowerCase().trim(),
          createdAt: serverTimestamp()
        });
      } catch (storeErr) {
        console.warn('Could not store verification doc:', storeErr);
      }

      // 4. Save pending state to localStorage immediately so user session is never lost
      localStorage.setItem('wv_pending_user', JSON.stringify({
        ...formData,
        verificationCode,
        tokens: initialTokens
      }));

      // 5. Dispatch authentication code via dedicated /api/auth/send-code endpoint
      fetch("/api/auth/send-code", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          purpose: 'registration'
        })
      }).then(r => r.json()).then(data => {
        if (data.code) {
          try {
            const current = JSON.parse(localStorage.getItem('wv_pending_user') || '{}');
            localStorage.setItem('wv_pending_user', JSON.stringify({ ...current, verificationCode: data.code }));
          } catch (e) {}
        }
      }).catch(err => console.warn('Background auth code send warning:', err));

      // 6. Send HTML confirmation email via /api/email/send
      const message = `Your verification code is: ${verificationCode}\n\nPlease enter the above code to complete your account activation.\n\nContact Details:\nEmail: helpdesk@weverify.works\nHelpdesk: https://helpdesk.weverify.works\n\nCONFIDENTIALITY NOTICE: The content of this email is intended for the person or entity to which it is addressed only. This email may contain confidential information. If you are not the person to whom this message is addressed, be aware that any use, reproduction, or distribution of this message is strictly prohibited.`;
      const html = `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; max-width: 600px; margin: 0 auto;">
          <div style="text-align: center; margin-bottom: 20px;">
            <img src="https://www.ampcgfoundation.org/img/weverifyworkslogo.jpg" alt="WeVerify Logo" style="max-width: 150px;" />
          </div>
          <h2 style="color: #333;">Verify Your WeVerify.works Account</h2>
          <p style="font-size: 16px; color: #555;">Your verification code is:</p>
          <div style="background-color: #f0fdfa; border: 1px dashed #14b8a6; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; color: #0f766e; margin: 20px 0;">
            ${verificationCode}
          </div>
          <p style="font-size: 16px; color: #555;">Please enter the above code to complete your account activation.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
          <p style="font-size: 14px; color: #888;">Contact Details:<br />
          Email: <a href="mailto:helpdesk@weverify.works" style="color: #14b8a6;">helpdesk@weverify.works</a><br />
          Helpdesk: <a href="https://helpdesk.weverify.works" style="color: #14b8a6;">https://helpdesk.weverify.works</a></p>
          <div style="margin-top: 24px; padding-top: 16px; border-top: 1px dashed #eee; font-size: 11px; line-height: 1.4; color: #999;">
            <strong>CONFIDENTIALITY NOTICE:</strong> The content of this email is intended for the person or entity to which it is addressed only. This email may contain confidential information. If you are not the person to whom this message is addressed, be aware that any use, reproduction, or distribution of this message is strictly prohibited.
          </div>
        </div>
      `;

      fetch("/api/email/send", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: formData.email,
          subject: "Verify Your WeVerify.works Account",
          text: message,
          html: html
        })
      }).catch(e => console.warn('Email send async note:', e));

      // Send Invoice Email if a paid plan was selected (non-blocking)
      if (formData.plan !== 'TRIAL') {
        let planName = '';
        let planPrice = '';
        if (formData.plan === 'PERSONAL') { planName = 'Personal Plan (3 Tokens)'; planPrice = '$99.00'; }
        if (formData.plan === 'PRO') { planName = 'Business Pro Plan (25 Tokens) - Ask how to get a Free Quarterly Market Survey!'; planPrice = '$499.00'; }
        if (formData.plan === 'PREMIUM') { planName = 'Business Premium Plan (100 Tokens)'; planPrice = '$1499.00'; }

        const invoiceHtml = `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; max-width: 600px; margin: 0 auto;">
            <div style="text-align: center; margin-bottom: 20px;">
              <img src="https://www.ampcgfoundation.org/img/weverifyworkslogo.jpg" alt="WeVerify Logo" style="max-width: 150px;" />
            </div>
            <h2 style="color: #333;">Invoice for ${planName}</h2>
            <p style="font-size: 16px; color: #555;">Thank you for choosing WeVerify.works. Please find your invoice details below.</p>
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Plan:</strong> ${planName}</p>
              <p><strong>Amount Due:</strong> ${planPrice}</p>
            </div>
            <p style="font-size: 16px; color: #555;">To complete your payment and activate your tokens, please use the secure payment link below:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://www.paypal.com/ncp/payment/ZCF4ZXPU99JAA" style="background-color: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Pay Invoice Now</a>
            </div>
            <p style="font-size: 14px; color: #888;">If you have any questions, please contact our support team.</p>
          </div>
        `;

        fetch("/api/email/send", {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: formData.email,
            subject: `Invoice for WeVerify.works ${planName}`,
            text: `Invoice for ${planName}. Amount Due: ${planPrice}. Please pay using this link: https://www.paypal.com/ncp/payment/ZCF4ZXPU99JAA`,
            html: invoiceHtml
          })
        }).catch(e => console.warn('Invoice email async note:', e));
      }

      // Update Intake Batch Total
      try {
        const batchDoc = await getDoc(doc(db, 'system', 'current_intake_batch'));
        if (batchDoc.exists() && batchDoc.data().status === 'OPEN') {
          await setDoc(doc(db, 'system', 'current_intake_batch'), {
            totalApplications: (batchDoc.data().totalApplications || 0) + 1
          }, { merge: true });
        }
      } catch (err) {
        console.error("Failed to update intake batch count:", err);
      }
      
      navigate('/verify-email');
    } catch (err: any) {
      console.error("Registration failed", err);
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please login instead.');
      } else if (err.code === 'auth/weak-password') {
        setError('Passphrase is too weak. Please use at least 6 characters.');
      } else {
        setError('Registration failed. Please try again.');
      }
      setIsLoading(false);
    }
  };

  if (isCheckingIntake) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
      </div>
    );
  }

  if (!isIntakeOpen) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-10 text-center animate-in fade-in zoom-in-95 duration-500">
          <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-amber-100 shadow-lg"> 
             <AlertCircle className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-2">Intake Closed</h1>
          <p className="text-slate-500 font-medium text-sm mb-6">
            We are currently processing an active batch of applications. New client registrations are temporarily paused. 
            Please check back later when the next intake batch opens.
          </p>
          <Link to="/" className="inline-block px-6 py-3 bg-slate-900 text-white rounded-xl font-bold uppercase tracking-wider text-sm hover:bg-slate-800 transition-colors">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-10 animate-in fade-in zoom-in-95 duration-500 max-h-[90vh] overflow-y-auto">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-teal-100 shadow-lg">
             <Database className="w-8 h-8 text-teal-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Create Organization Account</h1>
          <p className="text-slate-500 font-medium text-sm">Join the institutional verification network.</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-2">Organization Entity</label>
            <input 
              required
              type="text" 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
              placeholder="Company or LLC Name"
              value={formData.orgName}
              onChange={(e) => setFormData({...formData, orgName: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-2">Username</label>
            <input 
              required
              type="text" 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
              placeholder="jdoe_admin"
              value={formData.username}
              onChange={(e) => setFormData({...formData, username: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-2">Contact Email</label>
            <input 
              required
              type="email" 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
              placeholder="contact@company.com"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-2">Service Plan</label>
            <select
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all appearance-none"
              value={formData.plan}
              onChange={(e) => setFormData({...formData, plan: e.target.value})}
            >
              <option value="TRIAL">Free Trial (1 Token)</option>
              <option value="PERSONAL">Personal Plan (3 Tokens)</option>
              <option value="PRO">Business Pro (25 Tokens) - Ask how to get a Free Quarterly Market Survey!</option>
              <option value="PREMIUM">Business Premium (100 Tokens)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-2">Secure Passphrase</label>
            <input 
              required
              type="password" 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition-all"
              placeholder="••••••••••••"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center space-x-2 mt-4"
          >
            {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
              <>
                <span>Create account</span>
                <ArrowRight className="w-5 h-5 text-teal-400" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <Link to="/login" className="text-xs font-bold text-slate-400 hover:text-teal-600 uppercase tracking-widest transition-colors">
            Already have an account? Login
          </Link>
        </div>

        <div className="mt-12 flex items-center justify-center space-x-2 text-[10px] text-slate-300 font-black uppercase tracking-widest">
           <ShieldCheck className="w-3 h-3 text-teal-600/30" />
           <span>ISO 27001 Encrypted Pipeline</span>
        </div>
      </div>
    </div>
  );
};

export default Registration;
import React, { useState } from 'react';
import { 
  X, 
  HelpCircle, 
  Send, 
  CheckCircle2, 
  ExternalLink, 
  Mail, 
  Phone, 
  Shield, 
  Building, 
  User, 
  FileText 
} from 'lucide-react';

interface RequestAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RequestAccessModal: React.FC<RequestAccessModalProps> = ({ isOpen, onClose }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [roleRequested, setRoleRequested] = useState('LIHTC Housing Specialist / Intake Agent');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      const ticketId = `REQ-${Date.now().toString().slice(-6)}`;
      setSubmittedTicket(ticketId);
      setIsSubmitting(false);
    }, 600);
  };

  const handleReset = () => {
    setSubmittedTicket(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setOrganization('');
    setReason('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[5000] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 animate-fade-in-fast my-8">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-900 text-white p-5 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Request Portal Access &amp; Helpdesk</h3>
              <p className="text-xs text-blue-200">www.AMPCG.Online Administrative &amp; Compliance Portal</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {submittedTicket ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-slate-900 mb-2">Access Request Submitted</h4>
              <p className="text-sm text-slate-600 mb-4 max-w-md mx-auto">
                Your credentials request has been logged under ticket reference:
              </p>
              <div className="inline-block px-4 py-2 bg-slate-100 rounded-xl text-slate-800 font-mono font-bold text-base mb-6 border border-slate-200">
                #{submittedTicket}
              </div>
              <p className="text-xs text-slate-500 mb-6 max-w-md mx-auto">
                A compliance supervisor will verify your organization credentials and send access instructions to <strong className="text-slate-700">{email}</strong>.
              </p>
              <button
                onClick={handleReset}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md transition-all"
              >
                Done &amp; Return to Login
              </button>
            </div>
          ) : (
            <>
              {/* Quick Contact & Live Helpdesk Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                <a
                  href="http://www.ampcgllp.com/helpdesk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 bg-blue-50 hover:bg-blue-100/80 border border-blue-200 rounded-xl text-xs font-semibold text-blue-900 transition-colors group"
                >
                  <ExternalLink className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="font-bold">AMPCG Web Helpdesk</div>
                    <div className="text-[11px] text-blue-700 font-normal">www.ampcgllp.com/helpdesk</div>
                  </div>
                </a>

                <a
                  href="https://helpdesk.weverify.works"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 bg-cyan-50 hover:bg-cyan-100/80 border border-cyan-200 rounded-xl text-xs font-semibold text-cyan-900 transition-colors group"
                >
                  <ExternalLink className="w-4 h-4 text-cyan-600 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="font-bold">WeVerify.Works Support</div>
                    <div className="text-[11px] text-cyan-700 font-normal">helpdesk.weverify.works</div>
                  </div>
                </a>
              </div>

              {/* Direct Support Details */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 mb-6">
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span>helpdesk@myampcg.online</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>(800) 813-1994</span>
                </div>
                <div className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                  <Shield className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Authorized Personnel Only</span>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4 text-left">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Full Legal Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Agent / Specialist Name"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Work Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="agent@ampcg.com or agency"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Contact Phone
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(xxx) xxx-xxxx"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Agency / Housing Property
                    </label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Community / Entity Name"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Requested System Role
                  </label>
                  <select
                    value={roleRequested}
                    onChange={(e) => setRoleRequested(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white text-slate-800"
                  >
                    <option value="LIHTC Housing Specialist / Intake Agent">LIHTC Housing Specialist / Intake Agent</option>
                    <option value="Compliance Officer / Auditor">Compliance Officer / Auditor</option>
                    <option value="Property Manager / Landlord Partner">Property Manager / Landlord Partner</option>
                    <option value="Remote Online Notary (RON) Agent">Remote Online Notary (RON) Agent</option>
                    <option value="Administrative Staff / Supervisor">Administrative Staff / Supervisor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Access Need / Helpdesk Inquiries
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <textarea
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Briefly state your program role or helpdesk question..."
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 disabled:bg-blue-400"
                  >
                    {isSubmitting ? (
                      <span>Submitting Request...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Access Request</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RequestAccessModal;

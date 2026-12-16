import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Users, FileText, CheckCircle2, AlertTriangle, TrendingUp, Clock, ShieldCheck } from 'lucide-react';
import { useClients } from '../store';
import { Client } from '../types';
import { ComplianceReadinessWidget } from '../components/ComplianceReadinessWidget';
import { PendingComplianceReviewsWidget } from '../components/PendingComplianceReviewsWidget';
import { DocumentReviewApprovalModal } from '../components/DocumentReviewApprovalModal';
import QuickLogWidget from '../weverify/components/QuickLogWidget';

export function Dashboard() {
  const clients = useClients();
  const [activeReviewDoc, setActiveReviewDoc] = useState<{ client: Client; docTitle: string; docType: string } | null>(null);

  const stats = [
    { name: 'Total Intakes', stat: clients.length.toString(), icon: Users, color: 'bg-blue-500' },
    { name: 'Pending Certification', stat: clients.filter(c => c.status === 'pending').length.toString(), icon: Clock, color: 'bg-amber-500' },
    { name: 'Approved', stat: clients.filter(c => c.status === 'approved').length.toString(), icon: CheckCircle2, color: 'bg-emerald-500' },
    { name: 'Needs Review', stat: clients.filter(c => c.status === 'needs_review').length.toString(), icon: AlertTriangle, color: 'bg-purple-500' },
  ];

  const recentClients = [...clients].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center">
            <LayoutDashboard className="w-6 h-6 mr-2 text-blue-600" />
            System Overview
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            AMPCG Administrative & Compliance Portal • HUD & SAM API Connected
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((item) => (
          <div key={item.name} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
            <div className={`p-3 rounded-lg ${item.color} bg-opacity-10 mr-4`}>
              <item.icon className={`w-6 h-6 text-${item.color.split('-')[1]}-600`} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{item.name}</p>
              <p className="text-2xl font-bold text-slate-900">{item.stat}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Real-Time Agent Quick Log Entry UI */}
      <QuickLogWidget currentAgentEmail="helpdesk@weverify.works" currentAgentName="Compliance Agent" />

      {/* Pending Compliance Reviews Widget for Supervisors */}
      <PendingComplianceReviewsWidget />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-200 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">Recent Applications</h2>
                <p className="text-xs text-slate-500 mt-0.5">Applicant verification and document readiness</p>
              </div>
              <Link to="/clients" className="text-sm text-blue-600 font-medium hover:text-blue-800">View All</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recentClients.map(client => (
                <div key={client.id} className="p-5 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border border-blue-200 shrink-0">
                      {client.firstName[0]}{client.lastName[0]}
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-slate-900">{client.firstName} {client.lastName}</p>
                      <p className="text-xs text-slate-500">ID: {client.id} • {new Date(client.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {/* Document Badges (Clickable for Supervisor Review) */}
                    <div className="flex items-center space-x-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setActiveReviewDoc({ 
                          client, 
                          docTitle: 'Tenant Income Certification (TIC)', 
                          docType: 'TIC' 
                        })}
                        title="Click to open Document Review & Approval modal"
                        className={`px-2 py-0.5 rounded font-mono font-medium hover:ring-2 hover:ring-blue-400 transition-all cursor-pointer ${
                          client.ticStatus === 'verified' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          client.ticStatus === 'submitted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          client.ticStatus === 'pending' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        TIC: {client.ticStatus}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveReviewDoc({ 
                          client, 
                          docTitle: 'IRS Form W-9 Verification', 
                          docType: 'W-9' 
                        })}
                        title="Click to open Document Review & Approval modal"
                        className={`px-2 py-0.5 rounded font-mono font-medium hover:ring-2 hover:ring-blue-400 transition-all cursor-pointer ${
                          client.w9Status === 'verified' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          client.w9Status === 'submitted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          client.w9Status === 'pending' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        W-9: {client.w9Status}
                      </button>
                    </div>

                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                      ${client.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 
                        client.status === 'pending' ? 'bg-amber-100 text-amber-800' : 
                        client.status === 'needs_review' ? 'bg-purple-100 text-purple-800' : 
                        'bg-red-100 text-red-800'}`}>
                      {client.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>Mandatory documents: HUD/LIHTC TIC & IRS Form W-9</span>
            <Link to="/clients" className="font-semibold text-blue-600 hover:text-blue-800">
              Manage Client Files →
            </Link>
          </div>
        </div>

        {/* System Status & Compliance Widgets */}
        <div className="space-y-6">
          {/* New Compliance Readiness Score Widget */}
          <ComplianceReadinessWidget />

          <div className="bg-slate-900 rounded-xl shadow-sm p-6 text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
               <svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
             </div>
             <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">Integration Status</h3>
             <div className="space-y-4 relative z-10">
               <div className="flex items-center justify-between">
                 <div className="flex items-center">
                   <div className="w-2 h-2 rounded-full bg-green-400 mr-2 animate-pulse"></div>
                   <span className="font-medium text-sm">HUD.gov APIs</span>
                 </div>
                 <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded">Operational</span>
               </div>
               <div className="flex items-center justify-between">
                 <div className="flex items-center">
                   <div className="w-2 h-2 rounded-full bg-green-400 mr-2 animate-pulse"></div>
                   <span className="font-medium text-sm">SAM.gov Data Services</span>
                 </div>
                 <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded">Operational</span>
               </div>
             </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
             <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center">
               <TrendingUp className="w-4 h-4 mr-2 text-blue-600" />
               Weekly Throughput
             </h3>
             <div className="space-y-3">
               <div>
                 <div className="flex justify-between text-xs mb-1">
                   <span className="text-slate-500">Intakes Processed</span>
                   <span className="font-medium text-slate-700">84%</span>
                 </div>
                 <div className="w-full bg-slate-100 rounded-full h-2">
                   <div className="bg-blue-600 h-2 rounded-full" style={{ width: '84%' }}></div>
                 </div>
               </div>
               <div>
                 <div className="flex justify-between text-xs mb-1">
                   <span className="text-slate-500">Certifications Cleared</span>
                   <span className="font-medium text-slate-700">62%</span>
                 </div>
                 <div className="w-full bg-slate-100 rounded-full h-2">
                   <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '62%' }}></div>
                 </div>
               </div>
             </div>
          </div>
        </div>
      </div>

      {/* Supervisor Document Review & Approval Modal */}
      {activeReviewDoc && (
        <DocumentReviewApprovalModal
          isOpen={true}
          onClose={() => setActiveReviewDoc(null)}
          client={activeReviewDoc.client}
          documentTitle={activeReviewDoc.docTitle}
          docType={activeReviewDoc.docType}
          initialNotes={activeReviewDoc.client.complianceSubmissionNotes || ''}
          onDecisionComplete={(decision, notes) => {
            console.log(`Supervisor review completed: ${decision} with notes: ${notes}`);
            setActiveReviewDoc(null);
          }}
        />
      )}
    </div>
  );
}


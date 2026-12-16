
import React from 'react';
import { ClientProgramProfile, LihtcDocument, LihtcProperty, User } from '../types';
import ApplicantWaitlistModule from './ApplicantWaitlistModule';

interface ComplianceHubProps {
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  users: User[];
  currentUser: User;
  clientProfiles?: ClientProgramProfile[];
  onUpdateClientProfiles?: (profiles: ClientProgramProfile[]) => void;
  onGenerateTic?: (profile: ClientProgramProfile) => void;
  onViewTic?: (doc: LihtcDocument) => void;
  onAction: (action: string) => void;
}

const ComplianceHub: React.FC<ComplianceHubProps> = ({ documents, properties, users, currentUser, clientProfiles = [], onUpdateClientProfiles, onGenerateTic, onViewTic, onAction }) => {
    const isSupervisor = currentUser?.role === 'admin';

    const submittedDocs = React.useMemo(
        () => documents.filter(d => d.submittedToCompliance !== false),
        [documents]
    );

    const pendingReviewDocs = React.useMemo(() => 
        submittedDocs
            .filter(d => d.status === 'Pending Review')
            .sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime())
            .slice(0, 5), // Show top 5 most recent
        [submittedDocs]
    );

    const userMap = React.useMemo(() => 
        users.reduce((acc, user) => {
            acc[user.id] = user.name;
            return acc;
        }, {} as Record<number, string>), 
    [users]);

    const propertyMap = React.useMemo(() =>
        properties.reduce((acc, prop) => {
            acc[prop.id] = prop.name;
            return acc;
        }, {} as Record<string, string>),
    [properties]);
    
    const complianceActions: {
        text: string;
        action: string;
        icon: string;
        className?: string;
        textClassName?: string;
        title?: string;
    }[] = [
        { text: 'New Compliance Submission', action: 'toggleLihtcUpload', icon: '➕' },
        { text: 'Generate T.I.C', action: 'toggleLihtcTicForm', icon: '📄' },
        { text: 'View Generated T.I.C.s', action: 'toggleTicReport', icon: '📑' },
        { text: 'View Compliance Reports', action: 'toggleLihtcReports', icon: '📊' },
        { text: 'Generate Annual Report', action: 'toggleLihtcAnnualReport', icon: '📈' },
        { text: 'Subsidy Compliance Resources', action: 'toggleLihtcResources', icon: '🔗' },
        { text: 'Send LIHTC Form', action: 'toggleLihtcFormsModal', icon: '📧' },
        { 
            text: 'SubsidySync Onboarding', 
            action: 'toggleSubsidySync', 
            icon: '🔄', 
            className: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md', 
            textClassName: 'text-white',
            title: 'A streamlined onboarding assistant for landlords and managers to ensure housing subsidy program compliance, generate welcome packets, and validate Tenant Income Certifications (TIC) using AI.' 
        },
        {
            text: 'Google Sheets Data Manager',
            action: 'toggleSheetsDataManager',
            icon: '📊',
            className: 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-md',
            textClassName: 'text-white',
            title: 'Connect Google Sheets to create, view, edit, and synchronize live portal datasets.'
        },
    ];
    
    if (isSupervisor) {
        complianceActions.push({ 
            text: 'Open Compliance Admin Dashboard', 
            action: 'toggleComplianceAdmin', 
            icon: '🗂', 
            className: 'bg-red-600 text-white hover:bg-red-700',
            textClassName: 'text-white'
        });
    }

    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-8">
            <h1 className="text-3xl font-bold text-gray-800">AMPCAP Compliance CMS Hub</h1>
            <p className="text-gray-600 -mt-6">(MyAMPCaps.com) HUD Certification & Compliance Management System.</p>

            {/* Actions */}
            <div className="bg-white p-6 rounded-lg shadow-md border">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Compliance Actions</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {complianceActions.map(btn => (
                        <button 
                            key={btn.action} 
                            onClick={() => onAction(btn.action)} 
                            className={`p-4 rounded-lg text-center transition-colors ${ (btn as any).className || 'bg-gray-100 hover:bg-gray-200'}`}
                            title={btn.title}
                        >
                            <div className="text-3xl mb-2">{btn.icon}</div>
                            <div className={`font-semibold text-sm ${(btn as any).textClassName || 'text-gray-700'}`}>{btn.text}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Tasking - At a Glance */}
             <div className="bg-white p-6 rounded-lg shadow-md border">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-gray-800">At-a-Glance Tasking: Pending Review</h2>
                    <button onClick={() => onAction('toggleLihtcReports')} className="text-sm font-semibold text-blue-600 hover:underline">View All &rarr;</button>
                </div>
                 {pendingReviewDocs.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="p-2 font-semibold text-gray-600">Property</th>
                                    <th className="p-2 font-semibold text-gray-600">Unit</th>
                                    <th className="p-2 font-semibold text-gray-600">Type</th>
                                    <th className="p-2 font-semibold text-gray-600">Submitted By</th>
                                    <th className="p-2 font-semibold text-gray-600">Date</th>
                                    {onViewTic && <th className="p-2 font-semibold text-gray-600 text-right">Action</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {pendingReviewDocs.map(doc => (
                                    <tr key={doc.id} className="hover:bg-gray-50">
                                        <td className="p-2 font-medium text-gray-800">{propertyMap[doc.propertyId] || 'N/A'}</td>
                                        <td className="p-2 text-gray-700">{doc.unitId || 'N/A'}</td>
                                        <td className="p-2 text-gray-700">{doc.documentType}</td>
                                        <td className="p-2 text-gray-700">{doc.submittedByUserId ? userMap[doc.submittedByUserId] : (doc.submittedByUserName || 'System')}</td>
                                        <td className="p-2 text-gray-500 font-mono tabular-nums">{new Date(doc.uploadDate).toLocaleDateString()}</td>
                                        {onViewTic && (
                                          <td className="p-2 text-right">
                                            <button
                                              type="button"
                                              onClick={() => onViewTic(doc)}
                                              className="py-1 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded transition-colors"
                                            >
                                              View
                                            </button>
                                          </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                 ) : (
                    <p className="text-center text-gray-500 py-4">No documents are currently pending review.</p>
                 )}
            </div>

            {/* Applicant / Waitlist Module under At-a-Glance Tasking */}
            <ApplicantWaitlistModule
                currentUser={currentUser}
                clientProfiles={clientProfiles}
                onUpdateClientProfiles={onUpdateClientProfiles}
                onGenerateTic={onGenerateTic}
                title="Applicant & Waitlist Queue"
                subtitle="Search incoming 0059 applications, begin agent review, or generate a 0059 TIC directly from any application."
                compact
            />
        </div>
    );
};

export default ComplianceHub;

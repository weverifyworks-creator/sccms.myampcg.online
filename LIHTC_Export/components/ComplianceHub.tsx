
import React from 'react';
import { LihtcDocument, LihtcProperty, User } from '../types';

interface ComplianceHubProps {
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  users: User[];
  currentUser: User;
  onAction: (action: string) => void;
}

const StatCard: React.FC<{ title: string; value: number | string; icon: string; color: string; }> = ({ title, value, icon, color }) => (
    <div className={`p-4 rounded-lg shadow-md text-white ${color}`}>
        <div className="flex justify-between items-center">
            <div>
                <p className="text-3xl font-bold">{value}</p>
                <p className="text-sm font-semibold">{title}</p>
            </div>
            <div className="text-4xl opacity-70">{icon}</div>
        </div>
    </div>
);

const ComplianceHub: React.FC<ComplianceHubProps> = ({ documents, properties, users, currentUser, onAction }) => {
    const isSupervisor = currentUser?.role === 'admin';

    const stats = React.useMemo(() => ({
        pendingReview: documents.filter(d => d.status === 'Pending Review').length,
        rejected: documents.filter(d => d.status === 'Denied').length,
        totalProperties: properties.length,
    }), [documents, properties]);

    const pendingReviewDocs = React.useMemo(() => 
        documents
            .filter(d => d.status === 'Pending Review')
            .sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime())
            .slice(0, 5), // Show top 5 most recent
        [documents]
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
            <h1 className="text-3xl font-bold text-gray-800">AMP LIHTC Compliance Hub</h1>
            <p className="text-gray-600 -mt-6">Manage Low-Income Housing Tax Credit compliance documents and reports.</p>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Pending Review" value={stats.pendingReview} icon="⏳" color="bg-yellow-500" />
                <StatCard title="Awaiting Correction" value={stats.rejected} icon="❌" color="bg-red-500" />
                <StatCard title="Managed Properties" value={stats.totalProperties} icon="🏢" color="bg-blue-500" />
            </div>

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
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {pendingReviewDocs.map(doc => (
                                    <tr key={doc.id}>
                                        <td className="p-2 font-medium text-gray-800">{propertyMap[doc.propertyId] || 'N/A'}</td>
                                        <td className="p-2 text-gray-700">{doc.unitId || 'N/A'}</td>
                                        <td className="p-2 text-gray-700">{doc.documentType}</td>
                                        <td className="p-2 text-gray-700">{doc.submittedByUserId ? userMap[doc.submittedByUserId] : 'System'}</td>
                                        <td className="p-2 text-gray-500">{new Date(doc.uploadDate).toLocaleDateString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                 ) : (
                    <p className="text-center text-gray-500 py-4">No documents are currently pending review.</p>
                 )}
            </div>
        </div>
    );
};

export default ComplianceHub;

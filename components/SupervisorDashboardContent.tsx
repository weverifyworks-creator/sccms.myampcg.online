import React, { useState } from 'react';
import { AppState, CloseoutRequest, CommissionRequest, Lead, WorkflowItem, HelpdeskTicket, User, TimeClockEntry, CalendarEvent, Task, SearchResultItem } from '../types';
import DashboardContent from './DashboardContent';
import GlobalSearch from './GlobalSearch';

interface StatCardProps {
  title: string;
  value: number;
  action?: string;
  onAction: (action: string, param?: any) => void;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, action, onAction, color }) => {
    const textColor = color.includes('yellow') ? 'text-black' : 'text-white';
    return (
        <button 
            onClick={() => action && onAction(action)} 
            disabled={!action}
            className={`p-4 rounded-lg shadow-md text-center ${color} ${textColor} ${action ? 'hover:opacity-90 cursor-pointer' : 'cursor-default'}`}
        >
            <p className="text-3xl font-bold">{value}</p>
            <p className="text-sm font-semibold">{title}</p>
        </button>
    );
};

const StatusBadge: React.FC<{ status: HelpdeskTicket['status'] }> = ({ status }) => {
    const styles = {
      Open: 'bg-blue-100 text-blue-800',
      'In Progress': 'bg-yellow-100 text-yellow-800',
      Resolved: 'bg-green-100 text-green-800',
      Closed: 'bg-gray-100 text-gray-800',
    };
    return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${styles[status]}`}>{status}</span>;
};
  
const PriorityBadge: React.FC<{ priority: HelpdeskTicket['priority'] }> = ({ priority }) => {
    const styles = {
      Low: 'text-green-600',
      Medium: 'text-yellow-800',
      High: 'text-orange-700',
      Urgent: 'text-red-600 font-bold',
    };
    return <span className={`font-semibold ${styles[priority]}`}>{priority}</span>;
};

interface SupervisorDashboardContentProps {
  closeoutRequests: CloseoutRequest[];
  commissionRequests: CommissionRequest[];
  leads: Lead[];
  workflowItems: WorkflowItem[];
  helpdeskTickets: HelpdeskTicket[];
  onAction: (action: string) => void;
  onOpenHelpdeskTicket: (ticketId: string) => void;
  
  // Props for agent view
  currentUser: User;
  userTimeClockEntries: TimeClockEntry[];
  handleClockIn: () => void;
  handleClockOut: () => void;
  events: CalendarEvent[];
  tasks: Task[];
  updateState: <K extends keyof AppState>(key: K, value: AppState[K]) => void;
  onRefreshWorkflow: () => Promise<void>;
  infoSpaceContent: string;
  handleOpenWorkflowItem: (itemId: string) => void;
  searchState?: AppState;
  isSupervisor?: boolean;
  onSearchResultClick?: (type: SearchResultItem['type'], item: any) => void;
}

const SupervisorDashboardContent: React.FC<SupervisorDashboardContentProps> = (props) => {
    const { 
      closeoutRequests, commissionRequests, leads, workflowItems, helpdeskTickets, onAction, onOpenHelpdeskTicket,
      currentUser, userTimeClockEntries, handleClockIn, handleClockOut, events, tasks, updateState, onRefreshWorkflow, infoSpaceContent, handleOpenWorkflowItem,
      searchState, isSupervisor = true, onSearchResultClick
    } = props;

    const [view, setView] = useState<'supervisor' | 'agent'>('supervisor');

    const pendingCloseouts = closeoutRequests.filter(r => r.status === 'Pending');
    const pendingCommissions = commissionRequests.filter(r => r.status === 'Pending');
    const newLeads = leads.filter(l => l.status === 'New');
    const openWorkflowItems = workflowItems.filter(w => w.status !== 'Completed');

    if (view === 'agent') {
        return (
            <>
                <div className="p-4 sm:p-6 lg:p-8 pb-0">
                    <div className="flex items-center gap-4">
                        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
                        <select 
                            value={view} 
                            onChange={e => setView(e.target.value as 'supervisor' | 'agent')}
                            className="p-2 border rounded-md bg-white font-semibold"
                        >
                            <option value="supervisor">Supervisor View</option>
                            <option value="agent">Agent View</option>
                        </select>
                    </div>
                </div>
                <DashboardContent 
                    workflowItems={workflowItems}
                    handleOpenWorkflowItem={handleOpenWorkflowItem}
                    currentUser={currentUser}
                    userTimeClockEntries={userTimeClockEntries}
                    handleClockIn={handleClockIn}
                    handleClockOut={handleClockOut}
                    handleAction={onAction}
                    events={events}
                    tasks={tasks}
                    updateState={updateState}
                    onRefreshWorkflow={onRefreshWorkflow}
                    infoSpaceContent={infoSpaceContent}
                    searchState={searchState}
                    isSupervisor={isSupervisor}
                    onSearchResultClick={onSearchResultClick}
                />
            </>
        );
    }

    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center gap-4">
                <h1 className="text-3xl font-bold text-gray-800">Supervisor Dashboard</h1>
                <select 
                    value={view} 
                    onChange={e => setView(e.target.value as 'supervisor' | 'agent')}
                    className="p-2 border rounded-md bg-white font-semibold"
                >
                    <option value="supervisor">Supervisor View</option>
                    <option value="agent">Agent View</option>
                </select>
            </div>

            {searchState && onSearchResultClick && (
                <div className="bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xl border border-slate-800 border-t-4 border-t-indigo-500">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                                <span>🔍</span>
                                <span>Supervisor System Search & Registry Lookup</span>
                            </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">Search Leads, Accounts, Documents & Workflow</span>
                    </div>
                    <GlobalSearch 
                        state={searchState} 
                        isSupervisor={isSupervisor} 
                        onResultClick={onSearchResultClick} 
                    />
                </div>
            )}
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Pending Closeouts" value={pendingCloseouts.length} action="toggleSupervisorPanel" onAction={onAction} color="bg-red-500" />
                <StatCard title="Pending Commissions" value={pendingCommissions.length} action="toggleSupervisorPanel" onAction={onAction} color="bg-yellow-500" />
                <StatCard title="New Leads" value={newLeads.length} action="toggleLeadProcessor" onAction={onAction} color="bg-blue-500" />
                <StatCard title="Open Workflow Items" value={openWorkflowItems.length} action="toggleWorkflowInbox" onAction={onAction} color="bg-purple-500" />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                <div className="bg-white rounded-xl p-6 shadow-lg">
                    <h2 className="font-bold text-xl text-gray-800 mb-4">Pending Weekly Closeout Reports</h2>
                    {pendingCloseouts.length > 0 ? (
                        <div className="space-y-3">
                            {pendingCloseouts.map(req => (
                                <div key={req.id} className="p-3 bg-gray-50 rounded-lg border flex justify-between items-center">
                                    <div>
                                        <p className="font-bold text-gray-800">{req.agentName}</p>
                                        <p className="text-sm text-gray-600">Submitted: {new Date(req.requestDate).toLocaleDateString()}</p>
                                    </div>
                                    <button onClick={() => onAction('toggleSupervisorPanel')} className="py-2 px-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 text-sm">
                                        Review
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-gray-600 text-center py-4">No pending closeout reports.</p>
                    )}
                </div>

                <div className="bg-white rounded-xl p-6 shadow-lg">
                    <h2 className="font-bold text-xl text-gray-800 mb-4">Helpdesk Ticket Overview</h2>
                    {helpdeskTickets.length > 0 ? (
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {helpdeskTickets.map(ticket => (
                                <div key={ticket.id} className="p-3 bg-gray-50 rounded-lg border">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-bold text-gray-800 truncate" title={ticket.subject}>{ticket.subject}</p>
                                            <p className="text-sm text-gray-600">By: {ticket.userName} on {new Date(ticket.submittedDate).toLocaleDateString()}</p>
                                        </div>
                                        <button onClick={() => onOpenHelpdeskTicket(ticket.id)} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 text-sm flex-shrink-0 ml-2">
                                            View
                                        </button>
                                    </div>
                                    <div className="mt-2 flex items-center gap-4 text-sm">
                                        <StatusBadge status={ticket.status} />
                                        <PriorityBadge priority={ticket.priority} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                         <p className="text-gray-600 text-center py-4">No helpdesk tickets have been submitted.</p>
                    )}
                </div>
            </div>
        </div>
      );
};

export default SupervisorDashboardContent;
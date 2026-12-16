import { useState, useEffect } from 'react';
import { 
  Users, Search, CheckCircle2, XCircle, Clock,
  Settings, ClipboardList, PhoneCall, CalendarDays, FileText
} from 'lucide-react';

interface ProspectLog {
  id: string;
  date: string;
  action: string;
  details: string;
  agentName: string;
  type: 'EMAIL' | 'CALL' | 'STATUS' | 'NOTE' | 'SYSTEM';
}

interface Prospect {
  id: string;
  accountNumber: string;
  name: string;
  email: string;
  company: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Negotiating' | 'Closed Won' | 'Closed Lost';
  value: number;
  lastContact: string;
  agentId: string;
  contactPhone?: string;
  logs?: ProspectLog[];
  isClient?: boolean;
}

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'PENDING' | 'COMPLETED';
  dueDate: string;
  agentId: string;
  prospectId?: string;
  createdAt: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  snoozedUntil?: string;
  type?: 'VERIFICATION' | 'PROSPECT' | 'CLIENT' | 'GENERAL';
}

interface Agent {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'AGENT' | 'MANAGER';
  status: 'ACTIVE' | 'INACTIVE';
  title: string;
  durationOnline: string;
  callsIn: number;
  callsOut: number;
  isQualifiedAccountManager?: boolean;
}

type AdminView = 'overview' | 'accounts' | 'invoicing' | 'prospects' | 'agentBank' | 'inbox' | 'queue' | 'adminFunctions' | 'tasks' | 'schedule';

export default function AdminDashboard() {
  const [activeView, setActiveView] = useState<AdminView>('overview');
  const [adminSubTab, setAdminSubTab] = useState<'users' | 'agents' | 'settings' | 'schedule'>('users');
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [isCallScriptOpen, setIsCallScriptOpen] = useState(false);
  
  const currentAdmin = { id: 'admin-1', name: 'Admin User' };

  useEffect(() => {
    // Load initial data
    const storedProspects = JSON.parse(localStorage.getItem('wv_prospects') || '[]');
    if (storedProspects.length === 0) {
      const initialProspects: Prospect[] = [
        { id: '1', accountNumber: 'ACC-1001', name: 'John Smith', email: 'john@techcorp.com', company: 'TechCorp Solutions', status: 'Qualified', value: 1200, lastContact: '2024-02-20', agentId: 'admin-1', contactPhone: '+1 (555) 123-4567', isClient: true },
        { id: '2', accountNumber: 'ACC-1002', name: 'Sarah Miller', email: 'sarah@globalverify.net', company: 'Global Verify', status: 'Negotiating', value: 5000, lastContact: '2024-02-25', agentId: 'admin-1', contactPhone: '+1 (555) 987-6543', isClient: false },
      ];
      setProspects(initialProspects);
      localStorage.setItem('wv_prospects', JSON.stringify(initialProspects));
    } else {
      setProspects(storedProspects);
    }

    const storedTasks = JSON.parse(localStorage.getItem('wv_tasks') || '[]');
    setTasks(storedTasks);

    const storedAgents = JSON.parse(localStorage.getItem('wv_agents') || '[]');
    if (storedAgents.length === 0) {
      const initialAgents: Agent[] = [
        { id: 'admin-1', name: 'Admin User', email: 'admin@weverify.works', role: 'ADMIN', status: 'ACTIVE', title: 'System Administrator', durationOnline: '4h 30m', callsIn: 12, callsOut: 45, isQualifiedAccountManager: true },
        { id: 'agent-1', name: 'Jane Doe', email: 'jane@weverify.works', role: 'AGENT', status: 'ACTIVE', title: 'Sales Representative', durationOnline: '2h 15m', callsIn: 5, callsOut: 20, isQualifiedAccountManager: false }
      ];
      setAgents(initialAgents);
      localStorage.setItem('wv_agents', JSON.stringify(initialAgents));
    } else {
      setAgents(storedAgents);
    }
  }, []);

  const logAction = (action: string, details: string, type: ProspectLog['type'] = 'SYSTEM', prospectId?: string) => {
    const newLog: ProspectLog = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      action,
      details,
      agentName: currentAdmin.name,
      type
    };

    if (prospectId) {
      const updatedProspects = prospects.map(p => {
        if (p.id === prospectId) {
          return { ...p, logs: [newLog, ...(p.logs || [])] };
        }
        return p;
      });
      setProspects(updatedProspects);
      localStorage.setItem('wv_prospects', JSON.stringify(updatedProspects));
    }
    console.log(`[${type}] ${action}: ${details} (by ${currentAdmin.name})`);
  };

  const handleCompleteTask = (taskId: string) => {
    const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, status: 'COMPLETED' as const } : t);
    setTasks(updatedTasks);
    localStorage.setItem('wv_tasks', JSON.stringify(updatedTasks));
    logAction('Task Completed', `Task ${taskId} marked as completed.`, 'SYSTEM');
  };

  const handleSnoozeTask = (taskId: string, hours: number) => {
    const updatedTasks = tasks.map(t => {
      if (t.id === taskId) {
        const snoozeDate = new Date();
        snoozeDate.setHours(snoozeDate.getHours() + hours);
        return { ...t, snoozedUntil: snoozeDate.toISOString() };
      }
      return t;
    });
    setTasks(updatedTasks);
    localStorage.setItem('wv_tasks', JSON.stringify(updatedTasks));
    logAction('Task Snoozed', `Task ${taskId} snoozed for ${hours} hours.`, 'SYSTEM');
  };

  const handleAircallDial = (phone: string, prospectId: string) => {
    const prospect = prospects.find(p => p.id === prospectId);
    if (!prospect) return;

    const recentCall = prospect.logs?.find(l => l.type === 'CALL' && new Date(l.date).getTime() > Date.now() - 24 * 60 * 60 * 1000);
    if (recentCall) {
      if (!window.confirm('This prospect was called within the last 24 hours. Are you sure you want to call again?')) {
        return;
      }
    }

    logAction('Call Initiated', `Dialing ${phone} via Aircall`, 'CALL', prospectId);
    window.location.href = `tel:${phone}`; // Simple fallback for dialer
  };

  const filteredProspects = prospects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.accountNumber && p.accountNumber.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const renderTaskSection = (title: string, sectionTasks: Task[], showColorCoding: boolean = true) => {
    const now = new Date();
    
    return (
      <div className="mb-8">
        <h3 className="text-lg font-bold text-slate-800 mb-4">{title}</h3>
        <div className="space-y-3">
          {sectionTasks.length === 0 ? (
            <p className="text-slate-500 italic">No tasks in this section.</p>
          ) : (
            sectionTasks.map(task => {
              const taskAgeHours = (now.getTime() - new Date(task.createdAt).getTime()) / (1000 * 60 * 60);
              let highlightClass = 'bg-white border-slate-200';
              let badge = null;

              if (showColorCoding && task.status === 'PENDING') {
                if (taskAgeHours > 24) {
                  highlightClass = 'bg-red-50 border-red-200';
                  badge = <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full">Needs Attention</span>;
                } else if (taskAgeHours > 12) {
                  highlightClass = 'bg-yellow-50 border-yellow-200';
                  badge = <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-bold rounded-full">Needs Review</span>;
                } else if (taskAgeHours <= 8) {
                  highlightClass = 'bg-green-50 border-green-200';
                  badge = <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">* New</span>;
                }
              }

              if (task.snoozedUntil && new Date(task.snoozedUntil) > now) {
                return null; // Hide snoozed tasks
              }

              return (
                <div key={task.id} className={`p-4 rounded-xl border shadow-sm flex items-center justify-between ${highlightClass}`}>
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-bold text-slate-900">{task.title}</h4>
                      {badge}
                      {task.priority === 'HIGH' && <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs font-bold rounded-full">High Priority</span>}
                    </div>
                    <p className="text-sm text-slate-600">{task.description}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-slate-500">
                      <span>Agent: {agents.find(a => a.id === task.agentId)?.name || 'Unassigned'}</span>
                      <span>Created: {new Date(task.createdAt).toLocaleString()}</span>
                      {task.prospectId && (
                        <button 
                          onClick={() => {
                            setSelectedProspect(prospects.find(p => p.id === task.prospectId) || null);
                            setActiveView('prospects');
                          }}
                          className="text-blue-600 hover:underline"
                        >
                          View Client
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {task.status === 'PENDING' && (
                      <>
                        <button onClick={() => handleCompleteTask(task.id)} className="p-2 text-green-600 hover:bg-green-100 rounded-lg" title="Complete">
                          <CheckCircle2 className="w-5 h-5" />
                        </button>
                        <button onClick={() => handleSnoozeTask(task.id, 4)} className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg" title="Snooze 4h">
                          <Clock className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-black tracking-tight text-white">WeVerify</h1>
          <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Admin Portal</p>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
          <button onClick={() => setActiveView('tasks')} className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-colors ${activeView === 'tasks' ? 'bg-blue-600' : 'hover:bg-slate-800'}`}>
            <ClipboardList className="w-5 h-5" />
            <span>Working Tasks</span>
          </button>
          <button onClick={() => setActiveView('prospects')} className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-colors ${activeView === 'prospects' ? 'bg-blue-600' : 'hover:bg-slate-800'}`}>
            <Users className="w-5 h-5" />
            <span>Prospects & Queue</span>
          </button>
          <button onClick={() => setActiveView('adminFunctions')} className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-colors ${activeView === 'adminFunctions' ? 'bg-blue-600' : 'hover:bg-slate-800'}`}>
            <Settings className="w-5 h-5" />
            <span>Admin Functions</span>
          </button>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800 capitalize">
            {activeView === 'tasks' ? 'Working Tasks & Queue' : activeView}
          </h2>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search accounts, names..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
                A
              </div>
              <span className="text-sm font-medium text-slate-700">{currentAdmin.name}</span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-6">
          {activeView === 'tasks' && (
            <div className="max-w-5xl mx-auto">
              {renderTaskSection(
                'Section 1: Verification Management Dashboard', 
                tasks.filter(t => t.type === 'VERIFICATION'),
                true
              )}
              
              {renderTaskSection(
                'Section 2: Prospect/Client Management', 
                tasks.filter(t => t.type !== 'VERIFICATION'),
                true
              )}
            </div>
          )}

          {activeView === 'prospects' && (
            <div className="max-w-6xl mx-auto">
              {selectedProspect ? (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <button onClick={() => setSelectedProspect(null)} className="text-blue-600 hover:underline mb-4 flex items-center">
                    &larr; Back to list
                  </button>
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">{selectedProspect.name}</h2>
                      <p className="text-slate-500">{selectedProspect.company} | {selectedProspect.accountNumber}</p>
                      <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold ${selectedProspect.isClient ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                        {selectedProspect.isClient ? 'Current Client' : 'Prospect'}
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      {selectedProspect.contactPhone && (
                        <button 
                          onClick={() => handleAircallDial(selectedProspect.contactPhone!, selectedProspect.id)}
                          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          <PhoneCall className="w-4 h-4" />
                          <span>Dial</span>
                        </button>
                      )}
                      <button 
                        onClick={() => setIsCallScriptOpen(true)}
                        className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Scripts</span>
                      </button>
                    </div>
                  </div>
                  
                  <div className="mt-8">
                    <h3 className="text-lg font-bold mb-4">Activity Log</h3>
                    <div className="space-y-4">
                      {selectedProspect.logs?.map(log => (
                        <div key={log.id} className="p-4 bg-slate-50 rounded-lg border border-slate-100 text-sm">
                          <div className="flex justify-between text-slate-500 mb-1">
                            <span className="font-bold text-slate-700">{log.action}</span>
                            <span>{new Date(log.date).toLocaleString()}</span>
                          </div>
                          <p className="text-slate-800">{log.details}</p>
                          <p className="text-xs text-slate-400 mt-2">By: {log.agentName}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-sm">
                        <th className="p-4 font-medium">Account #</th>
                        <th className="p-4 font-medium">Name</th>
                        <th className="p-4 font-medium">Company</th>
                        <th className="p-4 font-medium">Type</th>
                        <th className="p-4 font-medium">Status</th>
                        <th className="p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProspects.map(prospect => (
                        <tr key={prospect.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-4 text-sm font-mono text-slate-600">{prospect.accountNumber}</td>
                          <td className="p-4 font-medium text-slate-900">{prospect.name}</td>
                          <td className="p-4 text-slate-600">{prospect.company}</td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${prospect.isClient ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                              {prospect.isClient ? 'Client' : 'Prospect'}
                            </span>
                          </td>
                          <td className="p-4 text-sm text-slate-600">{prospect.status}</td>
                          <td className="p-4">
                            <button 
                              onClick={() => setSelectedProspect(prospect)}
                              className="text-blue-600 hover:underline text-sm font-medium"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeView === 'adminFunctions' && (
            <div className="max-w-6xl mx-auto">
              <div className="flex border-b border-slate-200 mb-6">
                <button 
                  onClick={() => setAdminSubTab('users')}
                  className={`px-6 py-3 font-medium text-sm border-b-2 ${adminSubTab === 'users' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  Users
                </button>
                <button 
                  onClick={() => setAdminSubTab('agents')}
                  className={`px-6 py-3 font-medium text-sm border-b-2 ${adminSubTab === 'agents' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  Agent Directory
                </button>
                <button 
                  onClick={() => setAdminSubTab('schedule')}
                  className={`px-6 py-3 font-medium text-sm border-b-2 ${adminSubTab === 'schedule' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  Company Schedule
                </button>
              </div>

              {adminSubTab === 'agents' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {agents.map(agent => (
                    <div key={agent.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-bold text-lg text-slate-900">{agent.name}</h3>
                          <p className="text-sm text-slate-500">{agent.title}</p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${agent.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                          {agent.status}
                        </span>
                      </div>
                      <div className="space-y-2 text-sm text-slate-600 mb-4">
                        <p>Role: <span className="font-medium">{agent.role}</span></p>
                        <p>Email: <span className="font-medium">{agent.email}</span></p>
                        {agent.isQualifiedAccountManager && (
                          <p className="text-blue-600 font-medium flex items-center"><CheckCircle2 className="w-4 h-4 mr-1"/> Qualified Account Manager</p>
                        )}
                      </div>
                      <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                        <div>
                          <p className="text-xs text-slate-400 uppercase">Online</p>
                          <p className="font-bold text-slate-800">{agent.durationOnline}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase">Calls In</p>
                          <p className="font-bold text-slate-800">{agent.callsIn}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase">Calls Out</p>
                          <p className="font-bold text-slate-800">{agent.callsOut}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {adminSubTab === 'schedule' && (
                <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center">
                  <CalendarDays className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Company Schedule</h3>
                  <p className="text-slate-500 max-w-md mx-auto">
                    This view will display a combined calendar showing availability and appointments for all agents. 
                    Agents will be notified of personal/assigned tasks and scheduled events.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Call Script Modal */}
      {isCallScriptOpen && selectedProspect && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white">
              <h3 className="text-xl font-bold text-slate-900">Call Scripts: {selectedProspect.name}</h3>
              <button onClick={() => setIsCallScriptOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h4 className="font-bold text-slate-800 mb-2">Initial Outreach</h4>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm text-slate-700 font-mono whitespace-pre-wrap">
                  {`Hi ${selectedProspect.name}, this is ${currentAdmin.name} from WeVerify. I'm calling because I noticed ${selectedProspect.company} might benefit from our streamlined verification process. Do you have a quick minute?`}
                </div>
              </div>
              <div>
                <h4 className="font-bold text-slate-800 mb-2">Follow-up</h4>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm text-slate-700 font-mono whitespace-pre-wrap">
                  {`Hi ${selectedProspect.name}, following up on the email I sent regarding WeVerify's services for ${selectedProspect.company}. Did you have a chance to review it?`}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button 
                onClick={() => {
                  logAction('Script Used', 'Agent opened and reviewed call scripts.', 'NOTE', selectedProspect.id);
                  setIsCallScriptOpen(false);
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

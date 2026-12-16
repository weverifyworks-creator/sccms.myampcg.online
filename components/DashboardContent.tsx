import React from 'react';
import { AppState, CalendarEvent, SearchResultItem, Task, TimeClockEntry, User, WorkflowItem } from '../types';
import UpcomingAppointments from './UpcomingAppointments';
import InfoSpaceDisplay from './InfoSpaceDisplay';
import TimeClockWidget from './TimeClockWidget';
import CalendarSection from './CalendarSection';
import WorkflowInbox from './WorkflowInbox';
import GlobalSearch from './GlobalSearch';

interface DashboardContentProps {
  workflowItems: WorkflowItem[];
  handleOpenWorkflowItem: (itemId: string) => void;
  currentUser: User;
  userTimeClockEntries: TimeClockEntry[];
  handleClockIn: () => void;
  handleClockOut: () => void;
  handleAction: (action: string) => void;
  events: CalendarEvent[];
  tasks: Task[];
  updateState: <K extends keyof AppState>(key: K, value: AppState[K]) => void;
  onRefreshWorkflow: () => Promise<void>;
  infoSpaceContent: string;
  searchState?: AppState;
  isSupervisor?: boolean;
  onSearchResultClick?: (type: SearchResultItem['type'], item: any) => void;
}

const DashboardContent: React.FC<DashboardContentProps> = ({
  workflowItems,
  handleOpenWorkflowItem,
  currentUser,
  userTimeClockEntries,
  handleClockIn,
  handleClockOut,
  handleAction,
  events,
  tasks,
  updateState,
  onRefreshWorkflow,
  infoSpaceContent,
  searchState,
  isSupervisor = false,
  onSearchResultClick,
}) => (
  <div className="p-4 sm:p-6 lg:p-8 space-y-8">
      {searchState && onSearchResultClick && (
        <div className="bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xl border border-slate-800 border-t-4 border-t-indigo-500">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                <span>🔍</span>
                <span>Dashboard Global Search & Registry Lookup</span>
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
      <UpcomingAppointments events={events} tasks={tasks} />
      <InfoSpaceDisplay content={infoSpaceContent} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-8">
              <div className="bg-white rounded-xl p-6 shadow-lg">
                  <h2 className="text-black font-bold text-xl block mb-4">Agent Functions / HR</h2>
                  <div className="space-y-4">
                      <TimeClockWidget
                          timeEntries={userTimeClockEntries}
                          onClockIn={handleClockIn}
                          onClockOut={handleClockOut}
                      />
                      <div className="border-t pt-4 space-y-2">
                          <button onClick={() => handleAction('toggleCommissionPayoutForm')} className="w-full text-center py-2 px-4 font-semibold rounded-lg transition-colors bg-green-500 text-white hover:bg-green-600">
                              My Pay & Commissions
                          </button>
                          <button onClick={() => handleAction('toggleProfileModal')} className="w-full text-center py-2 px-4 font-semibold rounded-lg transition-colors bg-gray-200 text-black hover:bg-gray-300">
                              View/Display Profile
                          </button>
                      </div>
                  </div>
              </div>
              <CalendarSection events={events} onEventsChange={(updated) => updateState('events', updated)} />
          </div>
          <div className="lg:col-span-2 h-full">
              <WorkflowInbox workflowItems={workflowItems} onUpdateWorkflowItems={() => {}} currentUser={currentUser} isDashboardWidget={true} onOpenItem={handleOpenWorkflowItem} onRefreshItems={onRefreshWorkflow} />
          </div>
      </div>
  </div>
);

export default DashboardContent;

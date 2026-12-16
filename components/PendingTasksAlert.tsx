import React from 'react';
import { Task } from '../types';

interface PendingTasksAlertProps {
  tasks: Task[];
  onClose: () => void;
  onGoToTasks: () => void;
  onAction?: (action: string) => void;
  isAdmin?: boolean;
}

const PendingTasksAlert: React.FC<PendingTasksAlertProps> = ({ tasks, onClose, onGoToTasks, onAction, isAdmin }) => {
  return (
    <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-xl border-t-[16px] border-rose-600 overflow-hidden animate-fade-in-fast flex flex-col relative max-h-[90vh] overflow-y-auto">
      <div className="p-10 flex-1 overflow-y-auto custom-scrollbar">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner border border-rose-200 animate-pulse">
            ⚠️
          </div>
          <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter mb-2">Advancement Blocked</h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em] px-4">
            System Synchronization is Past Due
          </p>
        </div>

        <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 mb-8 space-y-4">
          <p className="text-sm font-bold text-rose-800 leading-relaxed text-center italic">
            "The following required tasks must be marked as 'Completed' before the system environment can advance to the next business date."
          </p>
          
          <div className="space-y-2 mt-4">
            {tasks.map(task => (
              <div key={task.id} className="flex items-center gap-3 p-3 bg-white border border-rose-200 rounded-xl shadow-sm max-h-[90vh] overflow-y-auto">
                <span className="text-rose-500">📋</span>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-slate-800 uppercase text-[11px] truncate leading-none mb-1">{task.title}</p>
                  <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Target: {task.dueDate}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${task.priority === 'High' ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
                    {task.priority}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-amber-50 p-6 rounded-3xl border border-amber-200 mb-6 text-left">
          <h3 className="text-xs font-black text-amber-800 uppercase tracking-wider mb-2 flex items-center gap-2">
            ⚠️ REQUIRED ACTION TO RESOLVE ERROR:
          </h3>
          <ul className="text-xs text-amber-700 font-medium space-y-1.5 list-disc pl-5">
            <li>Click on the <strong className="font-extrabold">"Manage Directives"</strong> button below to open the Directive/Task Manager.</li>
            <li>Locate and complete the required high-priority tasks or daily performance updates listed above.</li>
            <li>Once marked as <strong className="font-extrabold">'Completed'</strong>, you can return and re-attempt the system date advancement successfully.</li>
          </ul>
        </div>

        <p className="text-slate-500 text-center text-sm font-medium px-8 leading-relaxed mb-4">
            Please resolve these outstanding directives to ensure operational continuity and accurate financial reporting.
        </p>
      </div>

      <footer className="p-8 bg-slate-50 border-t flex flex-col gap-3 flex-shrink-0">
        <button 
            onClick={onGoToTasks}
            className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-900/20 hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-3"
        >
            <span>📋</span> Manage Directives
        </button>
        {isAdmin && onAction && (
          <button 
              onClick={() => onAction('toggleDailyAdvancementModal')}
              className="w-full py-4 bg-rose-50 text-rose-700 border border-rose-200 font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-rose-100 transition-all flex items-center justify-center gap-2"
          >
              🛡️ Supervisor Override
          </button>
        )}
        <button 
            onClick={onClose}
            className="w-full py-4 bg-transparent text-slate-400 font-black rounded-2xl uppercase tracking-widest text-[9px] hover:text-slate-600 transition-colors"
        >
            Dismiss Alert
        </button>
      </footer>
    </div>
  );
};

export default PendingTasksAlert;

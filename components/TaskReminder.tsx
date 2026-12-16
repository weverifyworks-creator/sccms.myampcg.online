import React, { useState, useEffect } from 'react';
import { Task, User } from '../types';

interface TaskReminderProps {
  tasks: Task[];
  currentUser: User;
  onUpdateTask: (task: Task) => void;
}

const TaskReminder: React.FC<TaskReminderProps> = ({ tasks, currentUser, onUpdateTask }) => {
    const [visibleTask, setVisibleTask] = useState<Task | null>(null);

    useEffect(() => {
        const checkTasks = () => {
            if (visibleTask) return; // Don't show a new one if one is already visible

            const userTasks = tasks.filter(t => t.userId === currentUser.id && t.status !== 'Completed');
            const now = new Date();
            now.setHours(23, 59, 59, 999); // Due if due by end of today

            const dueTasks = userTasks
                .filter(t => new Date(t.dueDate) <= now)
                .sort((a, b) => {
                    // High priority first, then by due date
                    if (a.priority === 'High' && b.priority !== 'High') return -1;
                    if (a.priority !== 'High' && b.priority === 'High') return 1;
                    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
                });
            
            if (dueTasks.length > 0) {
                // This simple logic will always pick the first one. 
                // A more complex implementation could cycle through them.
                setVisibleTask(dueTasks[0]);
            }
        };

        const intervalId = setInterval(checkTasks, 60000); // Check every minute

        // Run an initial check after a short delay
        const initialCheckTimeout = setTimeout(checkTasks, 5000);

        return () => {
            clearInterval(intervalId);
            clearTimeout(initialCheckTimeout);
        }
    }, [tasks, currentUser, visibleTask]);

    if (!visibleTask) {
        return null;
    }

    const handleComplete = () => {
        onUpdateTask({ ...visibleTask, status: 'Completed' });
        setVisibleTask(null);
    };

    const handleDismiss = () => {
        setVisibleTask(null);
    };

    const isUrgent = visibleTask.priority === 'High';

    const reminderContent = (
        <>
            <div className="flex justify-between items-start">
                <h2 className={`text-2xl font-bold ${isUrgent ? 'text-red-700' : 'text-blue-700'}`}>Task Reminder</h2>
                <button onClick={handleDismiss} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </div>
            <div className="mt-4">
                <p className="text-sm text-gray-500">Due: {visibleTask.dueDate}</p>
                <p className="text-lg font-semibold text-gray-800 my-2">{visibleTask.title}</p>
                <p className="text-sm text-gray-600">{visibleTask.description}</p>
            </div>
            <div className="mt-6 flex justify-end gap-4">
                <button onClick={handleDismiss} className="py-2 px-4 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Dismiss</button>
                <button onClick={handleComplete} className="py-2 px-4 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700">Mark as Completed</button>
            </div>
        </>
    );

    if (isUrgent) {
        return (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[2000]">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border-t-8 border-red-600 p-6 animate-fade-in-fast">
                    {reminderContent}
                </div>
            </div>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 bg-white rounded-xl shadow-2xl w-full max-w-sm border-t-8 border-blue-600 p-6 z-[2000] animate-fade-in-fast">
            {reminderContent}
        </div>
    );
};

export default TaskReminder;

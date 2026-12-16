import React, { useState, useMemo } from 'react';
import { Task } from '../types';

interface TaskManagerProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'userId' | 'createdAt'>) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onClose: () => void;
}

const priorityStyles = {
    High: 'bg-red-100 text-red-800 border-red-500',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-500',
    Low: 'bg-green-100 text-green-800 border-green-500',
};

const TaskModal: React.FC<{
    task: Omit<Task, 'id' | 'userId' | 'createdAt'> | Task | null;
    onSave: (task: Omit<Task, 'id' | 'userId' | 'createdAt'> | Task) => void;
    onClose: () => void;
}> = ({ task, onSave, onClose }) => {
    const [formData, setFormData] = useState(task || {
        title: '',
        description: '',
        dueDate: '',
        priority: 'Medium' as 'Medium',
        status: 'To-Do' as 'To-Do',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1002]">
            <div className="bg-white rounded-lg shadow-2xl p-6 w-full max-w-lg relative" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold mb-4">{task && 'id' in task ? 'Edit Task' : 'Add New Task'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input name="title" value={formData.title} onChange={handleChange} placeholder="Task Title" className="w-full p-2 border rounded-lg" required />
                    <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Description (optional)" rows={4} className="w-full p-2 border rounded-lg resize-none" />
                    <div className="grid grid-cols-2 gap-4">
                        <input name="dueDate" type="date" value={formData.dueDate} onChange={handleChange} className="w-full p-2 border rounded-lg" required />
                        <select name="priority" value={formData.priority} onChange={handleChange} className="w-full p-2 border rounded-lg bg-white">
                            <option value="Low">Low Priority</option>
                            <option value="Medium">Medium Priority</option>
                            <option value="High">High Priority</option>
                        </select>
                    </div>
                    <div className="flex justify-end gap-4 mt-4">
                        <button type="button" onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">Save Task</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const TaskManager: React.FC<TaskManagerProps> = ({ tasks, onAddTask, onUpdateTask, onDeleteTask, onClose }) => {
  const [filter, setFilter] = useState<'All' | 'To-Do' | 'In Progress' | 'Completed'>('All');
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    if (filter === 'All') return sorted;
    return sorted.filter(task => task.status === filter);
  }, [tasks, filter]);

  const handleSaveTask = (taskData: Omit<Task, 'id' | 'userId' | 'createdAt'> | Task) => {
    if ('id' in taskData) {
        onUpdateTask(taskData);
    } else {
        onAddTask(taskData);
    }
  };
  
  const handleDeleteClick = (taskId: string) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      onDeleteTask(taskId);
    }
  };

  const handleStatusChange = (task: Task, newStatus: Task['status']) => {
    const shouldAnimateOut = newStatus === 'Completed' && task.status !== 'Completed' && filter !== 'All' && filter !== 'Completed';

    if (shouldAnimateOut) {
        setCompletingTaskId(task.id);
        setTimeout(() => {
            onUpdateTask({ ...task, status: newStatus });
            setCompletingTaskId(null); 
        }, 500); // Match animation duration
    } else {
        onUpdateTask({ ...task, status: newStatus });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-purple-600 max-h-[90vh] flex flex-col">
        <header className="p-4 border-b flex justify-between items-center bg-gray-50">
            <h1 className="text-2xl font-bold text-gray-800">Task Manager</h1>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </header>

        <div className="p-4 border-b flex justify-between items-center">
            <div className="flex gap-2">
                {(['All', 'To-Do', 'In Progress', 'Completed'] as const).map(f => (
                    <button key={f} onClick={() => setFilter(f)} className={`py-1 px-3 rounded-full text-sm font-semibold ${filter === f ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>
                        {f}
                    </button>
                ))}
            </div>
            <button onClick={() => { setEditingTask(null); setShowModal(true); }} className="py-2 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">+ Add Task</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredTasks.length > 0 ? filteredTasks.map(task => (
                <div key={task.id} className={`p-3 border-l-4 rounded-r-lg flex items-center justify-between ${priorityStyles[task.priority]} ${completingTaskId === task.id ? 'animate-fade-out-item' : ''}`}>
                    <div>
                        <p className={`font-bold transition-all ${task.status === 'Completed' ? 'line-through text-gray-500' : 'text-gray-800'}`}>{task.title}</p>
                        <p className="text-sm text-gray-600">{task.dueDate}</p>
                    </div>
                    <div className="flex items-center gap-2">
                         <select value={task.status} onChange={(e) => handleStatusChange(task, e.target.value as Task['status'])} className="bg-white border border-gray-300 rounded-md py-1 px-2 text-sm">
                            <option value="To-Do">To-Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                        </select>
                        <button onClick={() => { setEditingTask(task); setShowModal(true); }} className="text-gray-500 hover:text-blue-600 p-1">✏️</button>
                        <button onClick={() => handleDeleteClick(task.id)} className="text-gray-500 hover:text-red-600 p-1">🗑️</button>
                    </div>
                </div>
            )) : (
                <p className="text-center text-gray-500 pt-8">No tasks match the current filter.</p>
            )}
        </div>
        
        {showModal && <TaskModal task={editingTask} onClose={() => setShowModal(false)} onSave={handleSaveTask} />}
    </div>
  );
};

export default TaskManager;

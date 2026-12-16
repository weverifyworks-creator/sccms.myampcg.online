import React, { useState } from 'react';

interface WorkLogModalProps {
  onClose: () => void;
  onSubmit?: (task: string, time: string) => void;
}

const WorkLogModal: React.FC<WorkLogModalProps> = ({ onClose, onSubmit }) => {
  const [task, setTask] = useState('');
  const [time, setTime] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim() || !time.trim()) {
      alert("Please fill out both fields.");
      return;
    }
    if (typeof onSubmit === 'function') {
      onSubmit(task, time);
    }
    setIsSubmitted(true);
    setTimeout(() => {
        onClose();
    }, 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-lg border-t-8 border-purple-600 relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Log Task / Work</h2>
      {isSubmitted ? (
        <div className="text-center py-8">
          <p className="text-lg font-semibold text-green-700">Work Log Submitted Successfully!</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="task" className="block text-gray-700 font-medium mb-1">Task / Work Description</label>
            <textarea
              id="task"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none"
              rows={4}
              required
            />
          </div>
          <div>
            <label htmlFor="time" className="block text-gray-700 font-medium mb-1">Time Spent</label>
            <input
              id="time"
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="e.g., 1h 30m"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
          </div>
          <button type="submit" className="w-full py-3 px-6 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition-colors">
            Submit Log
          </button>
        </form>
      )}
    </div>
  );
};

export default WorkLogModal;

import React, { useState } from 'react';
import { User, QuickLogData } from '../types';

interface QuickLogModalProps {
  onClose: () => void;
  onSubmit?: (note: string) => { success: boolean; message: string } | void;
  currentUser?: User;
  onLog?: (entry: QuickLogData) => void;
}

const QuickLogModal: React.FC<QuickLogModalProps> = ({ onClose, onSubmit, currentUser, onLog }) => {
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState<'success' | 'error' | ''>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage('Submitting...');
    setStatusType('');

    try {
      if (typeof onLog === 'function') {
        const logEntry: QuickLogData = {
          timestamp: new Date().toISOString(),
          userName: currentUser?.name || 'Agent',
          userId: currentUser?.empId || String(currentUser?.id || 'AMP-001'),
          systemDate: new Date().toLocaleDateString(),
          currentView: 'Quick Log Entry',
          note: note.trim() || 'General activity check-in',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'AMP-Client',
          openTasksCount: 0,
          timeInView: 'N/A'
        };
        onLog(logEntry);
      }

      let success = true;
      let message = 'Quick log entry recorded successfully!';

      if (typeof onSubmit === 'function') {
        const result = onSubmit(note);
        if (result && typeof result === 'object') {
          if (typeof result.success === 'boolean') {
            success = result.success;
          }
          if (result.message) {
            message = result.message;
          }
        }
      }

      setIsSubmitting(false);
      setStatusMessage(message);
      setStatusType(success ? 'success' : 'error');

      if (success) {
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch (err: any) {
      console.error('Error submitting quick log:', err);
      setIsSubmitting(false);
      setStatusMessage(err?.message || 'Error submitting log entry.');
      setStatusType('error');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-lg border-t-8 border-gray-700 relative">
      <button onClick={onClose} disabled={isSubmitting} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Log Entry</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="quick-log-note" className="block text-gray-700 font-medium mb-1">Log Note (Optional)</label>
          <textarea
            id="quick-log-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none"
            rows={5}
            placeholder="Enter a brief note about the current activity..."
            disabled={isSubmitting}
          />
        </div>
        {statusMessage && (
            <div className={`text-center p-3 rounded-md font-semibold text-sm ${statusType === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {statusMessage}
            </div>
        )}
        <button type="submit" className="w-full py-3 px-6 bg-gray-800 text-white font-bold rounded-lg hover:bg-black transition-colors" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : 'Submit Log'}
        </button>
      </form>
    </div>
  );
};

export default QuickLogModal;
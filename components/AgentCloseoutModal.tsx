import React, { useState, useMemo } from 'react';
import { CLOSEOUT_CHECKLIST_ITEMS_TEXT } from '../constants';
import { CloseoutChecklistItem } from '../types';

interface AgentCloseoutModalProps {
  onClose: () => void;
  onSubmit?: (checklist: CloseoutChecklistItem[], notes: string, agentInitials: string) => void;
}

const AgentCloseoutModal: React.FC<AgentCloseoutModalProps> = ({ onClose, onSubmit }) => {
  const [checklist, setChecklist] = useState<CloseoutChecklistItem[]>(
    CLOSEOUT_CHECKLIST_ITEMS_TEXT.map((text, index) => ({
      id: index,
      text: text,
      isComplete: false,
    }))
  );
  const [notes, setNotes] = useState('');
  const [agentInitials, setAgentInitials] = useState('');

  const handleChecklistChange = (id: number) => {
    setChecklist(
      checklist.map(item =>
        item.id === id ? { ...item, isComplete: !item.isComplete } : item
      )
    );
  };

  const allItemsCompleted = useMemo(() => checklist.every(item => item.isComplete), [checklist]);
  const canSubmit = useMemo(() => allItemsCompleted && agentInitials.trim() !== '', [allItemsCompleted, agentInitials]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canSubmit && typeof onSubmit === 'function') {
      onSubmit(checklist, notes, agentInitials);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border-t-8 border-yellow-500 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Weekly Report Submission</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Weekly Checklist</h2>
          <p className="text-sm text-gray-500 mb-4">Please confirm all weekly tasks have been completed before submitting your report.</p>
          <div className="space-y-3">
            {checklist.map(item => (
              <label key={item.id} className="flex items-center p-3 bg-gray-50 rounded-lg border hover:bg-gray-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.isComplete}
                  onChange={() => handleChecklistChange(item.id)}
                  className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-3 text-gray-800">{item.text}</span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="agentNotes" className="text-lg font-semibold text-gray-700 mb-2 block">Notes / Comments</label>
          <textarea
            id="agentNotes"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Add any final notes for your supervisor..."
            rows={5}
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>
        <div>
          <label htmlFor="agentInitials" className="text-lg font-semibold text-red-600 mb-2 block">Enter Initials to Submit*</label>
          <input
            id="agentInitials"
            type="text"
            value={agentInitials}
            onChange={e => setAgentInitials(e.target.value)}
            placeholder="Your initials (e.g., A.B.)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <p className="text-xs text-gray-500 mt-1">Your initials serve as a digital signature for this submission.</p>
        </div>
      </form>
      <footer className="p-4 bg-gray-50 border-t flex-shrink-0">
        <button
          type="submit"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="w-full py-3 px-6 bg-yellow-600 text-white font-bold rounded-lg hover:bg-yellow-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {!allItemsCompleted ? 'Please Complete All Checklist Items' : !agentInitials.trim() ? 'Please Provide Your Initials' : 'Submit Weekly Report'}
        </button>
      </footer>
    </div>
  );
};

export default AgentCloseoutModal;
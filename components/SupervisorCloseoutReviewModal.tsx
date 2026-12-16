import React, { useState } from 'react';
import { CloseoutRequest } from '../types';

interface SupervisorCloseoutReviewModalProps {
  request: CloseoutRequest;
  onClose: () => void;
  onApprove: (supervisorNotes: string, supervisorInitials: string) => void;
}

export const SupervisorCloseoutReviewModal: React.FC<SupervisorCloseoutReviewModalProps> = ({ request, onClose, onApprove }) => {
  const [supervisorNotes, setSupervisorNotes] = useState('');
  const [supervisorInitials, setSupervisorInitials] = useState('');

  const handleApprove = () => {
    if (supervisorInitials.trim()) {
      onApprove(supervisorNotes, supervisorInitials);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl border-t-8 border-green-600 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <div>
            <h1 className="text-2xl font-bold text-gray-800">Review Weekly Report: {request.agentName}</h1>
            <p className="text-sm text-gray-500">Submitted: {new Date(request.requestDate).toLocaleString()}</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
        <section>
          <h2 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-4">Agent's Submission</h2>
          <div>
            <h3 className="text-lg font-medium text-gray-800 mb-2">Completed Checklist</h3>
            <ul className="space-y-2">
              {request.checklist.map(item => (
                <li key={item.id} className="flex items-center text-sm">
                  <span className="text-green-500 mr-2">✔</span>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6">
             <h3 className="text-lg font-medium text-gray-800 mb-2">Agent's Notes</h3>
             <div className="p-3 bg-gray-100 rounded-lg border text-sm text-gray-700 whitespace-pre-wrap min-h-[100px]">
                {request.agentNotes || <span className="italic text-gray-500">No notes provided.</span>}
             </div>
          </div>
          <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-800 mb-2">Agent's Confirmation</h3>
              <p className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-center">
                  <span className="text-gray-600">Report submitted and confirmed with initials: </span>
                  <span className="font-bold text-xl text-blue-800">{request.agentInitials}</span>
              </p>
          </div>
        </section>
        
        <section>
            <h2 className="text-xl font-semibold text-gray-700 border-b pb-2 mb-4">Supervisor's Review</h2>
            <div>
                <label htmlFor="supervisorNotes" className="text-lg font-medium text-gray-800 mb-2 block">Supervisor Notes</label>
                <textarea
                    id="supervisorNotes"
                    value={supervisorNotes}
                    onChange={e => setSupervisorNotes(e.target.value)}
                    placeholder="Add any notes for the agent..."
                    rows={8}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
            </div>
            <div className="mt-6">
                <label htmlFor="supervisorInitials" className="text-lg font-medium text-red-600 mb-2 block">Enter Your Initials to Approve*</label>
                <input
                    id="supervisorInitials"
                    type="text"
                    value={supervisorInitials}
                    onChange={e => setSupervisorInitials(e.target.value)}
                    placeholder="Your initials (e.g., S.M.)"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                />
            </div>
        </section>
      </div>
      <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4 flex-shrink-0">
        <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">
            Cancel
        </button>
        <button
          onClick={handleApprove}
          disabled={!supervisorInitials.trim()}
          className="py-2 px-6 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-gray-400"
        >
          Approve & Complete
        </button>
      </footer>
    </div>
  );
};

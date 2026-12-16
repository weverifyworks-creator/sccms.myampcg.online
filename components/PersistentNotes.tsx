import React, { useState } from 'react';
import { User } from '../types';

interface PersistentNotesProps {
  currentUser: User;
  notes: string;
  onNotesChange: (notes: string) => void;
}

const PersistentNotes: React.FC<PersistentNotesProps> = ({ currentUser, notes, onNotesChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [newNote, setNewNote] = useState('');

  const handleSaveNote = () => {
    if (!newNote.trim()) return;

    const timestamp = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(',', '');

    const stamp = `[${timestamp} - ${currentUser.empId}]`;
    const newEntry = `${stamp}\n${newNote.trim()}\n\n---\n\n`;

    onNotesChange(newEntry + notes);
    setNewNote('');
  };

  return (
    <>
      {/* Toggle Tab */}
      <div
        onClick={() => setIsExpanded(prev => !prev)}
        className="fixed top-1/2 -translate-y-1/2 right-0 bg-yellow-500 text-gray-800 w-8 h-24 rounded-l-lg flex items-center justify-center cursor-pointer z-[1002] hover:bg-yellow-600"
        style={{ right: isExpanded ? '400px' : '0', transition: 'right 0.3s ease-in-out' }}
        title="Toggle Notes"
      >
        <span className="transform -rotate-90 whitespace-nowrap text-sm font-bold tracking-wider">NOTES</span>
      </div>

      {/* Panel */}
      <aside
        className="fixed top-0 right-0 h-full bg-white border-l shadow-2xl z-[1001] flex flex-col transition-transform duration-300 ease-in-out"
        style={{ width: '400px', transform: isExpanded ? 'translateX(0)' : 'translateX(100%)' }}
      >
        <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-800">Session Log</h2>
        </header>

        {/* Note History */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-100">
          <pre className="whitespace-pre-wrap font-sans text-sm text-gray-700">
            {notes || <span className="text-gray-400 italic">No notes yet.</span>}
          </pre>
        </div>
        
        {/* New Note Input */}
        <div className="p-4 border-t bg-gray-50">
            <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Type a new note entry..."
                className="w-full p-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
            />
            <button
                onClick={handleSaveNote}
                disabled={!newNote.trim()}
                className="w-full mt-2 py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300"
            >
                Save Note Entry
            </button>
        </div>
      </aside>
    </>
  );
};

export default PersistentNotes;

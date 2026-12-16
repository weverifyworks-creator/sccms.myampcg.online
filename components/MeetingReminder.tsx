import React from 'react';

interface MeetingReminderProps {
  onDismiss: () => void;
}

const MeetingReminder: React.FC<MeetingReminderProps> = ({ onDismiss }) => {
  const meetingLink = 'https://meet.google.com/amp-cg-meeting';

  return (
    <div className="fixed top-16 left-0 right-0 bg-yellow-400 border-b-4 border-yellow-600 text-yellow-900 p-4 z-[60] flex items-center justify-center gap-4 shadow-lg animate-fade-in-fast">
      <div className="flex-shrink-0 text-3xl animate-pulse">🗓️</div>
      <div className="text-center font-semibold">
        <p className="font-bold text-lg">MEETING REMINDER</p>
        <p>The mandatory weekly team meeting starts at 10:00 AM CST.</p>
      </div>
      <a
        href={meetingLink}
        target="_blank"
        rel="noopener noreferrer"
        className="ml-4 py-2 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow"
      >
        Join Now
      </a>
      <button 
        onClick={onDismiss} 
        className="absolute top-1/2 -translate-y-1/2 right-2 text-yellow-800 hover:text-black font-bold text-2xl p-2"
        aria-label="Dismiss reminder"
      >
        &times;
      </button>
    </div>
  );
};

export default MeetingReminder;

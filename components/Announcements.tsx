
import React, { useState, useRef, useEffect } from 'react';
import { Announcement } from '../types';

interface AnnouncementsProps {
  announcements: Announcement[];
  onOpenLink: (url: string) => void;
}

const Announcements: React.FC<AnnouncementsProps> = ({ announcements, onOpenLink }) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const nodeRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMinimized(prev => !prev);
  };
  
  return (
    <div
      ref={nodeRef}
      className="fixed top-20 right-4 w-96 bg-white bg-opacity-90 backdrop-blur-md border border-gray-200 rounded-lg shadow-xl z-[1000] flex flex-col"
    >
      <div 
        className="flex justify-between items-center p-3 border-b"
      >
        <div className="font-mono text-left">
          <p className="text-2xl font-bold text-gray-800">{currentTime.toLocaleTimeString('en-US')}</p>
          <p className="text-xs text-gray-600">{currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' })}</p>
        </div>
        <div className="flex items-center">
            <h2 className="text-lg font-bold text-gray-800 select-none mr-3">Announcements</h2>
            <button 
              onClick={toggleMinimize}
              className="cursor-pointer text-gray-600 hover:text-gray-900 text-2xl font-mono leading-none p-1 rounded-full w-8 h-8 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-400"
              aria-label={isMinimized ? "Maximize" : "Minimize"}
              title={isMinimized ? "Maximize" : "Minimize"}
            >
              {isMinimized ? '□' : '−'}
            </button>
        </div>
      </div>
      {!isMinimized && (
        <div className="overflow-y-auto space-y-3 p-4 pt-3 pr-2 max-h-[calc(100vh-11rem-65px)]">
          {announcements.map(announcement => (
            <div key={announcement.id} className={`p-3 rounded-md border-l-4 ${announcement.type === 'urgent' ? 'bg-red-50 border-red-500' : 'bg-gray-50 border-blue-400'}`}>
              <h3 className={`font-semibold text-sm ${announcement.type === 'urgent' ? 'text-red-800' : 'text-gray-800'}`}>{announcement.title}</h3>
              <p className={`text-xs mt-1 whitespace-pre-wrap ${announcement.type === 'urgent' ? 'text-red-700' : 'text-gray-600'}`}>{announcement.content}</p>
              {announcement.link && (
                <button
                    onClick={() => onOpenLink(announcement.link!)}
                    className={`mt-2 w-full py-1.5 px-2 text-xs font-bold text-white rounded-md transition-colors ${
                        announcement.type === 'urgent' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                >
                    {announcement.linkText || 'Open Link'}
                </button>
              )}
              <p className="text-xs text-gray-600 text-right mt-2">{new Date(announcement.timestamp).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Announcements;

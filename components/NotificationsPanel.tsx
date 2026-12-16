import React from 'react';
import { Notification } from '../types';

interface NotificationsPanelProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClearAll: () => void;
  onAction: (action: string) => void;
  onClose: () => void;
}

const timeSince = (date: string): string => {
  const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " years ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " months ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " days ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " hours ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " minutes ago";
  return "Just now";
};

const getIconForType = (type: Notification['type']) => {
  switch (type) {
    case 'info': return 'ℹ️';
    case 'success': return '✅';
    case 'warning': return '⚠️';
    default: return '🔔';
  }
};

const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ notifications, onMarkAsRead, onMarkAllAsRead, onClearAll, onAction, onClose }) => {
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="fixed top-16 right-4 w-96 bg-white rounded-lg shadow-2xl border z-[1000] flex flex-col max-h-[60vh] animate-fade-in-fast">
      <header className="p-3 border-b flex justify-between items-center bg-gray-50">
        <h2 className="text-lg font-bold text-gray-800">Notifications</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <div className="flex-1 overflow-y-auto">
        {notifications.length > 0 ? (
          notifications.map(notification => (
            <div
              key={notification.id}
              onClick={() => onMarkAsRead(notification.id)}
              className={`p-3 border-b flex items-start gap-3 cursor-pointer ${notification.read ? 'hover:bg-gray-50' : 'bg-blue-50 hover:bg-blue-100'}`}
            >
              <div className="w-5 text-center pt-1">{getIconForType(notification.type)}</div>
              <div className="flex-1">
                <p className="text-sm text-gray-700">{notification.text}</p>
                {notification.link && (
                    <button 
                        onClick={(e) => { e.stopPropagation(); onAction(notification.link!.action); }}
                        className="text-xs font-semibold text-blue-600 hover:underline mt-1"
                    >
                        {notification.link.text} &rarr;
                    </button>
                )}
                <p className="text-xs text-gray-500 mt-1">{timeSince(notification.timestamp)}</p>
              </div>
              {!notification.read && <div className="w-2.5 h-2.5 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" title="Unread"></div>}
            </div>
          ))
        ) : (
          <p className="text-center text-gray-500 p-8">You have no notifications.</p>
        )}
      </div>

      {notifications.length > 0 && (
        <footer className="p-2 border-t bg-gray-50 flex justify-between text-sm">
          <button onClick={onMarkAllAsRead} disabled={unreadCount === 0} className="font-semibold text-blue-600 hover:underline disabled:text-gray-400 disabled:no-underline">
            Mark all as read
          </button>
          <button onClick={onClearAll} className="font-semibold text-red-600 hover:underline">
            Clear all
          </button>
        </footer>
      )}
    </div>
  );
};

export default NotificationsPanel;

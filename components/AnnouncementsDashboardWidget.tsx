import React, { useState } from 'react';
import { Announcement } from '../types';

interface AnnouncementsDashboardWidgetProps {
  announcements: Announcement[];
}

const AnnouncementsDashboardWidget: React.FC<AnnouncementsDashboardWidgetProps> = ({ announcements }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);

    const recentAnnouncements = announcements.slice(0, 5);

    return (
        <div className="bg-white rounded-xl shadow-lg">
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="w-full flex justify-between items-center p-4 text-left"
            >
                <h2 className="text-blue-600 font-bold text-xl">
                    Latest Announcements
                </h2>
                <span className="text-2xl font-bold transform transition-transform">
                    {isCollapsed ? '▼' : '▲'}
                </span>
            </button>
            {!isCollapsed && (
                <div className="px-4 pb-4 space-y-3 border-t">
                    {recentAnnouncements.map(announcement => (
                        <div key={announcement.id} className={`p-3 rounded-md border-l-4 ${announcement.type === 'urgent' ? 'bg-red-50 border-red-500' : 'bg-gray-50 border-blue-400'}`}>
                            <h3 className={`font-semibold text-sm ${announcement.type === 'urgent' ? 'text-red-800' : 'text-gray-800'}`}>{announcement.title}</h3>
                            <p className={`text-xs mt-1 whitespace-pre-wrap ${announcement.type === 'urgent' ? 'text-red-700' : 'text-gray-600'}`}>{announcement.content}</p>
                            {announcement.link && (
                                <a href={announcement.link} target="_blank" rel="noopener noreferrer" className={`mt-2 inline-block py-1 px-2 text-xs font-bold text-white rounded-md transition-colors ${
                                    announcement.type === 'urgent' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
                                }`}>
                                    {announcement.linkText || 'Open Link'}
                                </a>
                            )}
                            <p className="text-xs text-gray-400 text-right mt-2">{new Date(announcement.timestamp).toLocaleString()}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AnnouncementsDashboardWidget;

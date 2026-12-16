import React from 'react';
import { CalendarEvent, Task } from '../types';

interface UpcomingAppointmentsProps {
    events: CalendarEvent[];
    tasks: Task[];
}

const UpcomingAppointments: React.FC<UpcomingAppointmentsProps> = ({ events, tasks }) => {
    
    const upcomingEvents = events
        .map(event => ({
            id: event.id,
            title: event.title,
            dateTime: new Date(`${event.date}T${event.time}:00`),
            type: 'Event' as const,
        }));

    const upcomingTasks = tasks
        .filter(task => task.status !== 'Completed')
        .map(task => ({
            id: task.id,
            title: task.title,
            dateTime: new Date(`${task.dueDate}T23:59:59`), // End of day for tasks
            type: 'Task' as const,
        }));
    
    const allUpcomingItems = [...upcomingEvents, ...upcomingTasks]
        .filter(item => item.dateTime >= new Date())
        .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());


    const formatEventDate = (date: Date) => {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        }
        if (date.toDateString() === tomorrow.toDateString()) {
            return 'Tomorrow';
        }
        return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    };
    
    const formatEventTime = (date: Date, type: 'Event' | 'Task') => {
        if (type === 'Task') return 'All-day';
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="bg-white rounded-xl p-6 shadow-lg transition-transform transform hover:scale-105 hover:shadow-2xl relative overflow-hidden h-full flex flex-col">
            <h2 className="text-blue-600 font-bold text-xl block mb-4">
                Upcoming Schedule
            </h2>
            <div className="flex-1 overflow-y-auto pr-2">
                {allUpcomingItems.length > 0 ? (
                    <div className="space-y-3">
                        {allUpcomingItems.map(item => (
                            <div key={item.id} className={`p-3 border-l-4 rounded-r-lg flex gap-3 ${item.type === 'Event' ? 'bg-blue-50 border-blue-500' : 'bg-purple-50 border-purple-500'}`}>
                                <div className="flex-shrink-0 text-lg">
                                    {item.type === 'Event' ? '🗓️' : '📋'}
                                </div>
                                <div>
                                    <p className="font-bold text-gray-800">{item.title}</p>
                                    <div className="flex justify-between items-center text-sm text-gray-600 mt-1">
                                        <span>{formatEventDate(item.dateTime)}</span>
                                        <span className="font-semibold">{formatEventTime(item.dateTime, item.type)}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <p className="text-gray-600 text-center">No upcoming appointments or tasks.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default UpcomingAppointments;
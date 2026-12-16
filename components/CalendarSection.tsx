

import React, { useState, useEffect, useMemo } from 'react';
import { CalendarEvent } from '../types';

// Helper to get settings from localStorage
const getStoredSettings = () => {
    try {
        const stored = localStorage.getItem('calendarSettings');
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (error) {
        console.error("Failed to parse stored settings:", error);
    }
    return { startTime: '08:00', endTime: '18:00', interval: 30 };
};

// Moved Modal component outside of CalendarSection to prevent re-creation on every render.
// This is a common cause of React hook errors and performance issues.
const Modal: React.FC<{onClose: () => void, children: React.ReactNode}> = ({ onClose, children }) => (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1002]" onClick={onClose}>
        <div onClick={(e) => e.stopPropagation()} className="relative bg-white rounded-lg shadow-2xl p-6 w-full max-w-lg">
            <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-2xl font-bold z-10">&times;</button>
            {children}
        </div>
    </div>
);

interface CalendarSectionProps {
    events: CalendarEvent[];
    onEventsChange: (events: CalendarEvent[]) => void;
    onClose?: () => void;
}

const CalendarSection: React.FC<CalendarSectionProps> = ({ events, onEventsChange, onClose }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [settings, setSettings] = useState(getStoredSettings);
    
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [showDayView, setShowDayView] = useState(false);
    const [showEventModal, setShowEventModal] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [showReminder, setShowReminder] = useState(false);

    const [eventModalTime, setEventModalTime] = useState('');
    const [eventTitle, setEventTitle] = useState('');
    const [reminderEvent, setReminderEvent] = useState<CalendarEvent | null>(null);

    const [tempSettings, setTempSettings] = useState(settings);

    // Save settings to localStorage whenever they change
    useEffect(() => {
        localStorage.setItem('calendarSettings', JSON.stringify(settings));
    }, [settings]);

    // Reminder logic
    useEffect(() => {
        const checkReminders = () => {
            if (showReminder) return; // Don't check for new reminders if one is already showing
            const now = new Date();
            const fifteenMinutesFromNow = new Date(now.getTime() + 15 * 60 * 1000);
            
            for (const event of events) {
                const eventDateTime = new Date(`${event.date}T${event.time}:00`);
                if (eventDateTime > now && eventDateTime <= fifteenMinutesFromNow) {
                    const reminderShown = sessionStorage.getItem(`reminder_${event.id}`);
                    if (!reminderShown) {
                        setReminderEvent(event);
                        setShowReminder(true);
                        sessionStorage.setItem(`reminder_${event.id}`, 'true');
                        break; 
                    }
                }
            }
        };

        const intervalId = setInterval(checkReminders, 60000); // Check every minute
        checkReminders(); // Initial check
        return () => clearInterval(intervalId);
    }, [events, showReminder]);

    const eventsByDate = useMemo(() => {
        return events.reduce((acc, event) => {
            (acc[event.date] = acc[event.date] || []).push(event);
            return acc;
        }, {} as Record<string, CalendarEvent[]>);
    }, [events]);

    const timeSlots = useMemo(() => {
        const slots = [];
        const { startTime, endTime, interval } = settings;
        let currentTime = new Date(`1970-01-01T${startTime}:00`);
        const endDateTime = new Date(`1970-01-01T${endTime}:00`);

        while (currentTime < endDateTime) {
            slots.push(currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }));
            currentTime.setMinutes(currentTime.getMinutes() + interval);
        }
        return slots;
    }, [settings]);

    const handleDayClick = (day: Date) => {
        setSelectedDate(day);
        setShowDayView(true);
    };

    const handleAddEvent = (e: React.FormEvent) => {
        e.preventDefault();
        if (!eventTitle.trim() || !selectedDate) return;

        const newEvent: CalendarEvent = {
            id: new Date().toISOString(),
            date: selectedDate.toISOString().split('T')[0],
            time: eventModalTime,
            title: eventTitle
        };
        onEventsChange([...events, newEvent].sort((a,b) => a.time.localeCompare(b.time)));
        setShowEventModal(false);
        setEventTitle('');
    };
    
    const handleDeleteEvent = (eventId: string) => {
        if (window.confirm('Are you sure you want to delete this event?')) {
            onEventsChange(events.filter(event => event.id !== eventId));
        }
    };
    
    const handleSaveSettings = () => {
        setSettings(tempSettings);
        setShowSettings(false);
    };

    const nextMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    const prevMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    
    const renderHeader = () => (
      <div className="flex justify-between items-center mb-4">
        <button onClick={prevMonth} className="p-2 rounded-full hover:bg-gray-100 font-bold text-lg">&lt;</button>
        <h2 className="text-xl font-bold">
          {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h2>
        <button onClick={nextMonth} className="p-2 rounded-full hover:bg-gray-100 font-bold text-lg">&gt;</button>
      </div>
    );

    const renderDays = () => {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return (
        <div className="grid grid-cols-7 gap-1 text-center font-semibold text-black text-sm">
          {days.map(day => <div key={day}>{day}</div>)}
        </div>
      );
    };

    const renderCells = () => {
        const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        const startDate = new Date(monthStart);
        startDate.setDate(startDate.getDate() - monthStart.getDay());
        const endDate = new Date(monthEnd);
        if (monthEnd.getDay() !== 6) {
          endDate.setDate(endDate.getDate() + (6 - monthEnd.getDay()));
        }

        const rows = [];
        let day = new Date(startDate);

        while (day <= endDate) {
            const cells = [];
            for (let i = 0; i < 7; i++) {
                const dayFormatted = day.getDate();
                const dateString = day.toISOString().split('T')[0];
                const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                const isToday = day.toDateString() === new Date().toDateString();
                const hasEvents = eventsByDate[dateString] && eventsByDate[dateString].length > 0;
                const cloneDay = new Date(day);

                cells.push(
                    <div
                        key={day.toISOString()}
                        className={`p-2 text-center rounded-lg cursor-pointer transition-colors relative ${isCurrentMonth ? 'text-black' : 'text-gray-300'} ${isToday ? 'bg-blue-600 text-white font-bold' : 'hover:bg-blue-100'}`}
                        onClick={() => handleDayClick(cloneDay)}
                    >
                        {dayFormatted}
                        {hasEvents && <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-red-500 rounded-full"></div>}
                    </div>
                );
                day.setDate(day.getDate() + 1);
            }
            rows.push(<div key={day.toISOString()} className="grid grid-cols-7 gap-1 mt-1">{cells}</div>);
        }
        return rows;
    };
    
    return (
      <div className="bg-white rounded-xl p-6 shadow-lg transition-transform transform hover:scale-105 hover:shadow-2xl relative overflow-hidden">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-black font-bold text-xl block">
              Calendar/Scheduling
            </h2>
            <div className="flex items-center gap-1">
              <button onClick={() => setShowSettings(true)} className="text-gray-500 hover:text-black p-2 rounded-full hover:bg-gray-100" aria-label="Calendar Settings">
                  ⚙️
              </button>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close window"
                  title="Close window"
                  className="text-gray-500 hover:text-black px-2 py-1 rounded-full hover:bg-gray-100 text-xl font-bold leading-none"
                >
                  &times;
                </button>
              )}
            </div>
        </div>
        {renderHeader()}
        {renderDays()}
        {renderCells()}
        
        {showDayView && selectedDate && (
             <Modal onClose={() => setShowDayView(false)}>
                <h2 className="text-2xl font-bold text-center mb-4">{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                    {timeSlots.map(time => {
                        const dateStr = selectedDate.toISOString().split('T')[0];
                        const event = events.find(e => e.date === dateStr && e.time === time);
                        const displayTime = new Date(`1970-01-01T${time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                        return (
                             <div key={time} className="flex items-center justify-between p-2 rounded-lg border">
                                <span className="font-semibold text-black">{displayTime}</span>
                                {event ? (
                                    <div className="flex-1 ml-4 p-2 bg-blue-100 rounded-md flex justify-between items-center">
                                        <span className="text-blue-800">{event.title}</span>
                                        <button onClick={() => handleDeleteEvent(event.id)} className="text-red-500 hover:text-red-700 font-bold ml-2">×</button>
                                    </div>
                                ) : (
                                    <button onClick={() => { setEventModalTime(time); setShowEventModal(true); }} className="flex-1 ml-4 text-left p-2 text-gray-700 hover:bg-gray-100 rounded-md transition-colors">
                                        + Add Event
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>
             </Modal>
        )}

        {showEventModal && (
            <Modal onClose={() => setShowEventModal(false)}>
                <h2 className="text-2xl font-bold mb-4">Add Event</h2>
                <p className="mb-4 text-black">On {selectedDate?.toLocaleDateString()} at {new Date(`1970-01-01T${eventModalTime}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
                <form onSubmit={handleAddEvent}>
                    <input type="text" value={eventTitle} onChange={e => setEventTitle(e.target.value)} placeholder="Event Title" className="w-full p-2 border rounded-lg mb-4" required autoFocus />
                    <button type="submit" className="w-full py-2 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Save Event</button>
                </form>
            </Modal>
        )}

        {showSettings && (
             <Modal onClose={() => setShowSettings(false)}>
                 <h2 className="text-2xl font-bold mb-4">Calendar Settings</h2>
                 <div className="space-y-4">
                     <div>
                        <label className="block font-medium text-black">Start Time</label>
                        <input type="time" value={tempSettings.startTime} onChange={e => setTempSettings({...tempSettings, startTime: e.target.value})} className="w-full p-2 border rounded-lg" />
                     </div>
                      <div>
                        <label className="block font-medium text-black">End Time</label>
                        <input type="time" value={tempSettings.endTime} onChange={e => setTempSettings({...tempSettings, endTime: e.target.value})} className="w-full p-2 border rounded-lg" />
                     </div>
                      <div>
                        <label className="block font-medium text-black">Slot Interval (minutes)</label>
                        <select value={tempSettings.interval} onChange={e => setTempSettings({...tempSettings, interval: parseInt(e.target.value)})} className="w-full p-2 border rounded-lg bg-white">
                            <option value={15}>15 minutes</option>
                            <option value={30}>30 minutes</option>
                            <option value={45}>45 minutes</option>
                            <option value={60}>60 minutes</option>
                        </select>
                     </div>
                 </div>
                 <button onClick={handleSaveSettings} className="w-full mt-6 py-2 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Save Settings</button>
             </Modal>
        )}
        
        {showReminder && reminderEvent && (
            <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[2000]">
                <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full text-center transform scale-110 border-4 border-yellow-400">
                    <h2 className="text-3xl font-bold text-red-600 mb-4 animate-pulse">APPOINTMENT REMINDER</h2>
                    <p className="text-xl text-black mb-2">You have an appointment in 15 minutes:</p>
                    <p className="text-2xl font-bold text-blue-700 mb-4">{reminderEvent.title}</p>
                    <p className="text-lg text-black">at {new Date(`${reminderEvent.date}T${reminderEvent.time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
                    <button onClick={() => setShowReminder(false)} className="mt-6 py-3 px-8 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 text-lg">Acknowledge</button>
                </div>
            </div>
        )}

      </div>
    );
};

export default CalendarSection;
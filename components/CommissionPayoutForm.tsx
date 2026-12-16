import React, { useState, useMemo } from 'react';
import { COMMISSIONABLE_ITEMS } from '../constants';
import { CommissionRequest, User, TimeClockEntry } from '../types';

interface CommissionPayoutFormProps {
  onClose: () => void;
  onSubmit?: (item: string, amount: number, clientName: string, serviceDate: string) => void;
  currentUser: User;
  commissionRequests: CommissionRequest[];
  timeEntries: TimeClockEntry[];
}

const statusStyles: { [key in CommissionRequest['status']]: { border: string; bg: string; text: string; } } = {
    Pending: { border: 'border-yellow-500', bg: 'bg-yellow-400', text: 'text-yellow-800' },
    Approved: { border: 'border-green-500', bg: 'bg-green-400', text: 'text-green-800' },
    Rejected: { border: 'border-red-500', bg: 'bg-red-400', text: 'text-red-800' },
    Paid: { border: 'border-gray-500', bg: 'bg-gray-400', text: 'text-gray-800' },
};

const SummaryView: React.FC<{
    userRequests: CommissionRequest[];
    totalHoursWorkedThisWeek: string;
    formSubmitted: boolean;
    handleSubmit: (e: React.FormEvent) => void;
    clientName: string;
    setClientName: (name: string) => void;
    serviceDate: string;
    setServiceDate: (date: string) => void;
    selectedItem: string;
    handleItemChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    payoutAmount: number;
}> = ({ userRequests, totalHoursWorkedThisWeek, formSubmitted, handleSubmit, clientName, setClientName, serviceDate, setServiceDate, selectedItem, handleItemChange, payoutAmount }) => {
    const approvedPayoutTotal = useMemo(() => userRequests.filter(r => r.status === 'Approved').reduce((sum, r) => sum + r.amount, 0), [userRequests]);
    const pendingPayoutTotal = useMemo(() => userRequests.filter(r => r.status === 'Pending').reduce((sum, r) => sum + r.amount, 0), [userRequests]);
    
    return (
        <div className="flex flex-col gap-6">
            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg text-center">
                <h3 className="text-md font-semibold text-purple-700">Total Hours Logged This Week</h3>
                <p className="text-3xl font-bold text-purple-600 mt-1">{totalHoursWorkedThisWeek}</p>
                <p className="text-xs text-gray-500 mt-1">From Time Clock entries.</p>
            </div>

            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <h2 className="text-xl font-bold text-gray-800 mb-4 text-center">My Commission Summary</h2>
                <div className="flex justify-around text-center">
                    <div className="w-1/2 pr-4 border-r">
                        <h3 className="text-md font-semibold text-yellow-700">Pending</h3>
                        <p className="text-2xl font-bold text-yellow-600 mt-1">${pendingPayoutTotal.toFixed(2)}</p>
                    </div>
                    <div className="w-1/2 pl-4">
                        <h3 className="text-md font-semibold text-green-700">Approved</h3>
                        <p className="text-2xl font-bold text-green-600 mt-1">${approvedPayoutTotal.toFixed(2)}</p>
                    </div>
                </div>
            </div>

            <div>
                <h2 className="text-xl font-bold text-gray-800 mb-4 border-t pt-6">New Payout Request</h2>
                {formSubmitted ? (
                    <div className="text-center p-4 bg-green-100 text-green-800 rounded-lg">
                        <p className="font-bold">Request Submitted!</p>
                        <p className="text-sm">It has been sent for approval.</p>
                    </div>
                ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input id="clientName" type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Client Name" required />
                    <input id="serviceDate" type="date" value={serviceDate} onChange={(e) => setServiceDate(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                    <select id="commissionItem" value={selectedItem} onChange={handleItemChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white">
                        {COMMISSIONABLE_ITEMS.map(item => ( <option key={item.name} value={item.name}>{item.name}</option>))}
                    </select>
                    <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-100 text-lg font-bold">Payout: ${payoutAmount.toFixed(2)}</div>
                    <button type="submit" className="w-full px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700">Submit Request</button>
                </form>
                )}
            </div>
        </div>
    );
};

const DayDetailView: React.FC<{date: Date; requests: CommissionRequest[]}> = ({ date, requests }) => (
    <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4">Entries for {date.toLocaleDateString('en-us', {month: 'long', day: 'numeric'})}</h2>
        <div className="space-y-3">
        {requests.length > 0 ? requests.map(req => (
            <div key={req.id} className={`p-3 rounded-md border-l-4 ${statusStyles[req.status].border} bg-gray-50`}>
                <div className="flex justify-between">
                    <p className="font-bold">{req.clientName}</p>
                    <p className="font-bold">${req.amount.toFixed(2)}</p>
                </div>
                <p className="text-sm text-gray-600 truncate">{req.item}</p>
                 <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${statusStyles[req.status].bg} ${statusStyles[req.status].text}`}>{req.status}</span>
            </div>
        )) : <p className="text-gray-500 italic">No entries for this day.</p>}
        </div>
    </div>
);


const CommissionPayoutForm: React.FC<CommissionPayoutFormProps> = ({ onClose, onSubmit, currentUser, commissionRequests, timeEntries }) => {
  const [selectedItem, setSelectedItem] = useState(COMMISSIONABLE_ITEMS[0].name);
  const [payoutAmount, setPayoutAmount] = useState(COMMISSIONABLE_ITEMS[0].payout);
  const [clientName, setClientName] = useState('');
  const [serviceDate, setServiceDate] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const { weekStart, weekEnd, weekDays } = useMemo(() => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
        const day = new Date(start);
        day.setDate(day.getDate() + i);
        days.push(day);
    }
    
    return { weekStart: start, weekEnd: end, weekDays: days };
  }, [currentDate]);

  const totalHoursWorkedThisWeek = useMemo(() => {
    let totalMilliseconds = 0;
    timeEntries.forEach(entry => {
        const entryTime = new Date(entry.date).getTime();
        if (entry.timeOut && entryTime >= weekStart.getTime() && entryTime <= weekEnd.getTime()) {
            totalMilliseconds += new Date(entry.timeOut).getTime() - new Date(entry.timeIn).getTime();
        }
    });

    if (totalMilliseconds <= 0) return '0h 0m';
    const totalSeconds = Math.floor(totalMilliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }, [timeEntries, weekStart, weekEnd]);

  const userRequests = useMemo(() => commissionRequests.filter(r => r.userId === currentUser.id), [commissionRequests, currentUser.id]);

  const weekRequests = useMemo(() => {
    return userRequests.filter(req => {
        const reqDate = new Date(req.serviceDate);
        return reqDate >= weekStart && reqDate <= weekEnd;
    });
  }, [userRequests, weekStart, weekEnd]);

  const requestsByDay = useMemo(() => {
    return weekRequests.reduce((acc, req) => {
        const dateKey = req.serviceDate;
        if (!acc[dateKey]) {
            acc[dateKey] = [];
        }
        acc[dateKey].push(req);
        return acc;
    }, {} as Record<string, CommissionRequest[]>);
  }, [weekRequests]);

  const selectedDayRequests = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = selectedDate.toISOString().split('T')[0];
    return requestsByDay[dateKey] || [];
  }, [selectedDate, requestsByDay]);

  const handleItemChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = COMMISSIONABLE_ITEMS.find(item => item.name === e.target.value);
    if (selected) {
      setSelectedItem(selected.name);
      setPayoutAmount(selected.payout);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof onSubmit === 'function') {
      onSubmit(selectedItem, payoutAmount, clientName, serviceDate);
    }
    setFormSubmitted(true);
    setTimeout(() => {
        setClientName('');
        setServiceDate('');
        setFormSubmitted(false);
        // Optionally close after submission: onClose();
    }, 2500);
  };
  
  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl border-t-8 border-green-600 p-6 max-h-[90vh] flex flex-col">
      <header className="flex justify-between items-center mb-4 flex-shrink-0">
        <h1 className="text-3xl font-bold text-gray-800">My Pay & Commissions</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-3xl font-bold">&times;</button>
      </header>
      
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
        {/* Calendar Panel */}
        <div className="lg:col-span-2 flex flex-col bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-center mb-4">
                <button onClick={() => setCurrentDate(d => new Date(d.setDate(d.getDate() - 7)))} className="px-4 py-2 font-bold text-gray-600 hover:bg-gray-200 rounded-lg">&lt; Prev</button>
                <h2 className="text-xl font-bold text-center">
                    Week of {weekStart.toLocaleDateString('en-us', {month: 'short', day: 'numeric'})} - {weekEnd.toLocaleDateString('en-us', {month: 'short', day: 'numeric'})}
                </h2>
                <button onClick={() => setCurrentDate(d => new Date(d.setDate(d.getDate() + 7)))} className="px-4 py-2 font-bold text-gray-600 hover:bg-gray-200 rounded-lg">Next &gt;</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center font-semibold text-gray-500 text-sm pb-2 border-b">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <div key={day}>{day}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1 flex-1">
                {weekDays.map(day => {
                    const dateKey = day.toISOString().split('T')[0];
                    const dayRequests = requestsByDay[dateKey] || [];
                    const isToday = new Date().toDateString() === day.toDateString();
                    const isSelected = selectedDate?.toDateString() === day.toDateString();

                    return (
                        <button 
                            key={dateKey} 
                            onClick={() => setSelectedDate(day)}
                            className={`p-2 border rounded-md flex flex-col items-start h-full relative ${isToday ? 'bg-blue-100 border-blue-400' : 'bg-white'} ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
                        >
                            <span className={`font-bold ${isToday ? 'text-blue-700' : 'text-gray-800'}`}>{day.getDate()}</span>
                            <div className="mt-1 space-y-1 w-full overflow-hidden">
                                {dayRequests.map(req => (
                                    <div key={req.id} className={`w-full p-1 rounded text-xs truncate text-left ${statusStyles[req.status].bg} ${statusStyles[req.status].text}`} title={`${req.clientName}: $${req.amount.toFixed(2)}`}>
                                        ${req.amount.toFixed(2)}
                                    </div>
                                ))}
                            </div>
                        </button>
                    )
                })}
            </div>
        </div>

        {/* Details Panel */}
        <div className="flex flex-col overflow-y-auto pr-2">
            <button onClick={() => setSelectedDate(null)} className="mb-4 text-sm text-blue-600 hover:underline text-left">&larr; Back to Summary & New Request</button>
            {selectedDate ? <DayDetailView date={selectedDate} requests={selectedDayRequests} /> : <SummaryView 
                userRequests={userRequests}
                totalHoursWorkedThisWeek={totalHoursWorkedThisWeek}
                formSubmitted={formSubmitted}
                handleSubmit={handleSubmit}
                clientName={clientName}
                setClientName={setClientName}
                serviceDate={serviceDate}
                setServiceDate={setServiceDate}
                selectedItem={selectedItem}
                handleItemChange={handleItemChange}
                payoutAmount={payoutAmount}
            />}
        </div>
      </div>
    </div>
  );
};

export default CommissionPayoutForm;

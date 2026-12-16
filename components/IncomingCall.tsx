import React from 'react';
import { ActiveCall } from '../types';

interface IncomingCallProps {
  call: ActiveCall;
  onAnswer: () => void;
  onDecline: () => void;
}

const IncomingCall: React.FC<IncomingCallProps> = ({ call, onAnswer, onDecline }) => {
  return (
    <div className="fixed bottom-6 right-6 bg-white rounded-lg shadow-2xl z-[1005] w-80 border-t-4 border-green-500 animate-fade-in-fast">
      <div className="p-4">
        <p className="text-sm font-semibold text-gray-500">Incoming Call...</p>
        <p className="text-xl font-bold text-gray-800 truncate">{call.name || call.number}</p>
        {call.name && <p className="text-gray-600">{call.number}</p>}
      </div>
      <div className="grid grid-cols-2">
        <button onClick={onDecline} className="w-full p-3 bg-red-500 text-white font-bold hover:bg-red-600 rounded-bl-lg">Decline</button>
        <button onClick={onAnswer} className="w-full p-3 bg-green-500 text-white font-bold hover:bg-green-600 rounded-br-lg">Answer</button>
      </div>
    </div>
  );
};

export default IncomingCall;

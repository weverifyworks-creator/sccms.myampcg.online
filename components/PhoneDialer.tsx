import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CallState, ActiveCall } from '../types';

interface PhoneDialerProps {
  onClose: () => void;
  callState: CallState;
  activeCall: ActiveCall | null;
  onInitiateCall: (number: string) => void;
  onHangUp: () => void;
}

const PhoneDialer: React.FC<PhoneDialerProps> = ({ onClose, callState, activeCall, onInitiateCall, onHangUp }) => {
  const [dialNumber, setDialNumber] = useState('');
  const [duration, setDuration] = useState(0);
  
  // Draggable state
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const nodeRef = useRef<HTMLDivElement>(null);
  
  // Pre-fill number if a call is initiated externally
  useEffect(() => {
    if (activeCall?.number && callState !== 'idle') {
      setDialNumber(activeCall.number);
    }
  }, [activeCall, callState]);
  
  // Call timer logic
  useEffect(() => {
    let timer: number;
    if (callState === 'connected' && activeCall?.startTime) {
      timer = window.setInterval(() => {
        setDuration(Math.floor((Date.now() - activeCall.startTime!) / 1000));
      }, 1000);
    } else {
      setDuration(0);
    }
    return () => clearInterval(timer);
  }, [callState, activeCall]);
  
  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleKeyPress = (key: string) => {
    if (callState === 'idle') {
      setDialNumber(prev => prev + key);
    }
  };

  const handleBackspace = () => {
    if (callState === 'idle') {
      setDialNumber(prev => prev.slice(0, -1));
    }
  };

  const handleCallClick = () => {
    if (dialNumber) {
      onInitiateCall(dialNumber);
    }
  };

  // Draggable logic
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    isDraggingRef.current = true;
    dragStartOffset.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    document.body.style.userSelect = 'none';
  }, [position]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDraggingRef.current) {
      setPosition({ x: e.clientX - dragStartOffset.current.x, y: e.clientY - dragStartOffset.current.y });
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    document.body.style.userSelect = '';
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const numpadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  
  const renderStatus = () => {
    switch (callState) {
      case 'dialing': return 'Dialing...';
      case 'ringing': return 'Ringing...';
      case 'connected': return formatDuration(duration);
      default: return 'Ready to Call';
    }
  };

  return (
    <div
      ref={nodeRef}
      className="fixed top-1/2 left-1/2 bg-gray-800 rounded-xl shadow-2xl w-80 border-t-4 border-gray-600 z-[1002] flex flex-col"
      style={{ transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))` }}
    >
      <header onMouseDown={handleMouseDown} className="p-2 cursor-move flex justify-between items-center">
        <h2 className="text-white font-bold text-sm ml-2">Phone Dialer</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
      </header>
      
      <div className="p-4">
        {/* Display */}
        <div className="bg-gray-900 text-white p-4 rounded-lg mb-4 text-center">
          <p className="text-2xl font-mono h-8 break-all">{callState === 'idle' ? dialNumber || ' ' : activeCall?.name || activeCall?.number}</p>
          <p className="text-sm text-green-400 h-5">{renderStatus()}</p>
        </div>

        {/* Numpad */}
        {callState === 'idle' && (
          <div className="grid grid-cols-3 gap-2">
            {numpadKeys.map(key => (
              <button key={key} onClick={() => handleKeyPress(key)} className="p-4 bg-gray-700 text-white rounded-lg hover:bg-gray-600 text-2xl font-semibold">
                {key}
              </button>
            ))}
            <div/>
            <button onClick={handleBackspace} className="p-4 bg-gray-700 text-white rounded-lg hover:bg-gray-600 text-2xl font-semibold">⌫</button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-4 grid grid-cols-1 gap-2">
          {callState === 'idle' ? (
            <button onClick={handleCallClick} disabled={!dialNumber} className="py-4 bg-green-500 text-white rounded-lg hover:bg-green-600 text-2xl font-bold disabled:bg-green-800">
              Call
            </button>
          ) : (
            <button onClick={onHangUp} className="py-4 bg-red-500 text-white rounded-lg hover:bg-red-600 text-2xl font-bold">
              Hang Up
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhoneDialer;

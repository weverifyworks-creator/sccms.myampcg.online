import React, { useEffect, useRef, useState } from 'react';
import { Phone, X, Minimize2, Maximize2, GripHorizontal } from 'lucide-react';
import Draggable from 'react-draggable';

interface AircallWidgetProps {
  phoneNumber?: string | null;
  isOpen: boolean;
  dialTrigger?: number;
  onClose: () => void;
}

export const AircallWidget: React.FC<AircallWidgetProps> = ({ phoneNumber, isOpen, dialTrigger = 0, onClose }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const nodeRef = useRef<HTMLDivElement>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (phoneNumber && isOpen && isLoaded && iframeRef.current) {
      setIsMinimized(false);
      
      const timer = setTimeout(() => {
        if (!iframeRef.current) return;
        
        // Send dial command to Aircall CTI
        // Aircall supports multiple postMessage formats depending on the integration version
        
        // Standard Aircall CTI format
        iframeRef.current.contentWindow?.postMessage({
          eventName: 'dial_number',
          data: { phone_number: phoneNumber }
        }, 'https://phone.aircall.io');
        
        // Legacy format fallback
        iframeRef.current.contentWindow?.postMessage({
          name: 'dial_number',
          value: phoneNumber
        }, 'https://phone.aircall.io');

        // Alternative format
        iframeRef.current.contentWindow?.postMessage({
          eventName: 'dial_number',
          value: phoneNumber
        }, 'https://phone.aircall.io');
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [phoneNumber, isOpen, isLoaded, dialTrigger]);

  return (
    <Draggable nodeRef={nodeRef} handle=".aircall-drag-handle" bounds="body">
      <div 
        ref={nodeRef}
        className={`fixed bottom-8 right-8 z-[200] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col transition-[opacity,width,height] duration-300 ${isMinimized ? 'w-64 h-14' : 'w-[376px] h-[666px]'} ${(!isOpen && !isMinimized) ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        <div 
          className="bg-[#00B388] p-3 flex justify-between items-center text-white cursor-pointer hover:bg-[#00a07a] transition-colors aircall-drag-handle" 
          onClick={() => setIsMinimized(!isMinimized)}
        >
          <div className="flex items-center space-x-2">
            <GripHorizontal className="w-4 h-4 opacity-50 cursor-grab active:cursor-grabbing" />
            <Phone className="w-4 h-4" />
            <span className="font-bold text-sm tracking-wide">Aircall</span>
          </div>
          <div className="flex items-center space-x-1">
            <button 
              className="hover:bg-black/20 p-1.5 rounded transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                setIsMinimized(!isMinimized);
              }}
            >
              {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }} 
              className="hover:bg-black/20 p-1.5 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className={`flex-grow bg-slate-50 ${isMinimized ? 'hidden' : 'block'}`}>
          <iframe
            ref={iframeRef}
            src="https://phone.aircall.io"
            allow="microphone; autoplay; clipboard-read; clipboard-write; hid"
            className="w-full h-full border-none"
            title="Aircall Phone"
            onLoad={() => setIsLoaded(true)}
          />
        </div>
      </div>
    </Draggable>
  );
};

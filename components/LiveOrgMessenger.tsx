import React, { useState, useRef, useEffect, useCallback } from 'react';

interface Message {
  id: number;
  sender: 'You' | string;
  text: string;
  timestamp: string;
}

// Add an initial system message
const initialMessages: Message[] = [{
  id: 0,
  sender: 'System',
  text: 'You are now connected to the live organization messenger.',
  timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
}];

interface LiveOrgMessengerProps {
  onClose: () => void;
  onNewMessage: (message: Message) => void;
}

const LiveOrgMessenger: React.FC<LiveOrgMessengerProps> = ({ onClose, onNewMessage }) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Draggable and Minimizable state and logic
  const [isMinimized, setIsMinimized] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const nodeRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);
  
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === '') return;

    const message: Message = {
      id: messages.length + 1,
      sender: 'You',
      text: newMessage,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages([...messages, message]);
    setNewMessage('');
  };

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) {
      return;
    }
    isDraggingRef.current = true;
    dragStartOffset.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    document.body.style.userSelect = 'none';
  }, [position.x, position.y]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDraggingRef.current) {
      setPosition({
        x: e.clientX - dragStartOffset.current.x,
        y: e.clientY - dragStartOffset.current.y,
      });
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

  const toggleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMinimized(prev => !prev);
  };

  return (
    <div
      ref={nodeRef}
      className="fixed top-1/2 left-1/2 w-full max-w-lg bg-white rounded-xl shadow-2xl z-[1001] flex flex-col border-t-8 border-orange-500"
      style={{ transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))`, height: isMinimized ? 'auto' : '70vh' }}
    >
      <header
        className="flex justify-between items-center p-4 border-b cursor-move bg-gray-50 rounded-t-lg"
        onMouseDown={handleMouseDown}
      >
        <h2 className="text-xl font-bold text-gray-800">Live Organization Messenger</h2>
        <div className="flex items-center gap-2">
            <button
              onClick={toggleMinimize}
              className="cursor-pointer text-gray-600 hover:text-gray-900 text-2xl font-mono leading-none p-1 rounded-full w-8 h-8 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-orange-400"
              aria-label={isMinimized ? "Maximize" : "Minimize"}
            >
              {isMinimized ? '□' : '−'}
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
        </div>
      </header>

      {!isMinimized && (
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex items-end gap-2 ${msg.sender === 'You' ? 'justify-end' : 'justify-start'}`}>
                {msg.sender !== 'You' && <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center font-bold text-sm text-gray-600 select-none">{msg.sender.charAt(0)}</div>}
                <div className={`max-w-xs md:max-w-md p-3 rounded-2xl ${msg.sender === 'You' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                  {msg.sender !== 'You' && <p className="font-bold text-sm mb-1 text-orange-700">{msg.sender}</p>}
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  <p className={`text-xs mt-1 ${msg.sender === 'You' ? 'text-blue-200' : 'text-gray-500'} text-right`}>{msg.timestamp}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSendMessage} className="p-4 border-t bg-gray-50 flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <button type="submit" className="py-3 px-6 rounded-lg font-bold text-white bg-orange-600 hover:bg-orange-700 transition-colors">
              Send
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default LiveOrgMessenger;

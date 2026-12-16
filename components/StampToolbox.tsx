import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Stamp as StampType } from '../types';
import Stamp from './Stamp';

interface StampToolboxProps {
    onSelectStamp: (type: StampType['type']) => void;
    onClose: () => void;
}

const CASH_APP_QR_CODE_BASE64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAOEAAADhCAMAAAAJbSJIAAAAkFBMVEX///8BAQEAAAD8/PwCAgL6+vrx8fH09PTd3d3o6OjW1tZ5eXnIyMjNzc1bW1uBgYGCgoLf399kZGRPT09XV1dISEiioqKrq6uHh4eUlJTLy8u6urqysrJmZmZxcXGEhIQzMzN/f39BQUEvLy8cHBzV1dWDg4NnZ2e+vr5AQEBra2tISEhGRkY3Nzf29vYWFhZvb28qKipeWfEVAAAIpklEQVR4nO2di3aiOhCFW0GNLqKCiAggKCiCguD//3QLC4sLwqYk7Z75zDkzk+cs25ZtW1ass1127Yh7X+X/6Yh7X+X/6Yh737/fI/i77pL2zT+L6rpHG/2G5U2Tdu0D80E5T22f2sC8D815an9pA/M+NOfpPaUNzPuQvCePCQDM+5C8J48JANmQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J48JgEyQvCePCQDJkLwnj4kAyZC8J4--- END OF FILE components/ManageUserProfileModal.tsx ---';

const StampToolbox: React.FC<StampToolboxProps> = ({ onSelectStamp, onClose }) => {
    const [position, setPosition] = useState({ x: window.innerWidth - 300, y: 100 });
    const isDraggingRef = useRef(false);
    const dragStartOffset = useRef({ x: 0, y: 0 });
    const nodeRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest('button')) return;
        isDraggingRef.current = true;
        dragStartOffset.current = { x: e.clientX - position.x, y: e.clientY - position.y };
        document.body.style.userSelect = 'none';
        e.preventDefault();
    }, [position.x, position.y]);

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
    
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const stampTypes: StampType['type'][] = ['Received', 'Accepted', 'Denied', 'File', 'Paid', 'Payment Due'];

    return (
        <div 
            ref={nodeRef}
            className="fixed bg-white/80 backdrop-blur-md rounded-lg shadow-2xl z-[1001] border-t-4 border-gray-700"
            style={{ top: position.y, left: position.x, width: '280px' }}
        >
            <header 
                className="p-2 border-b flex justify-between items-center cursor-move bg-gray-100"
                onMouseDown={handleMouseDown}
            >
                <h2 className="text-lg font-bold text-gray-800">Stamp Toolbox</h2>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>
            <div className="p-4 grid grid-cols-2 gap-4">
                {stampTypes.map(type => (
                    <button 
                        key={type} 
                        onClick={() => { onSelectStamp(type); onClose(); }} 
                        className="flex flex-col items-center justify-center p-2 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                        <Stamp type={type} date={today} isPreview={true} />
                    </button>
                ))}
            </div>
             <div className="p-4 border-t">
                <p className="text-xs text-center text-gray-600 mb-2 font-semibold">Scan to pay with Cash App</p>
                <img src={CASH_APP_QR_CODE_BASE64} alt="Cash App QR Code" className="w-full h-auto rounded-md" />
            </div>
        </div>
    );
};

export default StampToolbox;

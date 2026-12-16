import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getTodaysScripture } from '../constants';

const DailyScripture: React.FC = () => {
  const scripture = getTodaysScripture();
  const [hasMoved, setHasMoved] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isCollapsed, setIsCollapsed] = useState(false);
  const isDraggingRef = useRef(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const nodeRef = useRef<HTMLDivElement>(null);

  // Keep default origin aligned dynamically to top right when window resizes
  useEffect(() => {
    const updateDefaultPos = () => {
      if (!hasMoved) {
        const width = isCollapsed ? 200 : 280;
        setPosition({
          x: Math.max(16, window.innerWidth - width - 24),
          y: 72,
        });
      }
    };
    updateDefaultPos();
    window.addEventListener('resize', updateDefaultPos);
    return () => window.removeEventListener('resize', updateDefaultPos);
  }, [hasMoved, isCollapsed]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // Prevent dragging when clicking on buttons
    if ((e.target as HTMLElement).closest('button')) {
      return;
    }
    
    let currentX = position.x;
    let currentY = position.y;

    if (!hasMoved && nodeRef.current) {
      const rect = nodeRef.current.getBoundingClientRect();
      currentX = rect.left;
      currentY = rect.top;
      setPosition({ x: currentX, y: currentY });
      setHasMoved(true);
    }

    isDraggingRef.current = true;
    dragStartOffset.current = {
      x: e.clientX - currentX,
      y: e.clientY - currentY,
    };
    document.body.style.userSelect = 'none';
  }, [position, hasMoved]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDraggingRef.current) {
      const width = isCollapsed ? 200 : 280;
      const maxX = window.innerWidth - width - 10;
      const maxY = window.innerHeight - 60;
      
      setPosition({
        x: Math.min(Math.max(10, e.clientX - dragStartOffset.current.x), maxX),
        y: Math.min(Math.max(10, e.clientY - dragStartOffset.current.y), maxY),
      });
    }
  }, [isCollapsed]);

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

  const toggleCollapse = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsCollapsed(prev => !prev);
  };

  const resetToOrigin = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasMoved(false);
    const width = isCollapsed ? 200 : 280;
    setPosition({
      x: Math.max(16, window.innerWidth - width - 24),
      y: 72,
    });
  };

  return (
    <div
      ref={nodeRef}
      onMouseDown={handleMouseDown}
      className="fixed bg-white/90 backdrop-blur-md rounded-xl shadow-xl border border-indigo-100 text-gray-800 z-[1001] text-center cursor-move select-none transition-all duration-200 hover:shadow-2xl"
      style={{
        top: `${position.y}px`,
        left: `${position.x}px`,
        width: isCollapsed ? '200px' : '280px',
      }}
    >
      <div className="flex justify-between items-center p-2 border-b border-gray-100/80 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 rounded-t-xl">
        <div className="flex items-center gap-1.5 ml-1">
          <span className="text-sm">✨</span>
          <h2 className="text-indigo-700 font-bold text-xs sm:text-sm tracking-wide">
            Daily Inspiration
          </h2>
        </div>
        <div className="flex items-center gap-1">
          {hasMoved && (
            <button
              onClick={resetToOrigin}
              className="p-1 text-xs rounded-md text-gray-500 hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
              title="Reset to origin in portal"
            >
              📍
            </button>
          )}
          <button
            onClick={toggleCollapse}
            className="p-1 text-xs rounded-md text-gray-500 hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
            title={isCollapsed ? "Expand" : "Collapse"}
          >
            {isCollapsed ? '➕' : '➖'}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <blockquote className="px-3.5 py-3 flex-grow flex flex-col justify-center bg-white/60 rounded-b-xl">
          <p className="text-gray-700 italic text-xs leading-relaxed font-serif">
            “{scripture.text}”
          </p>
          <footer className="mt-2 text-indigo-900 font-semibold text-[11px]">
            — {scripture.reference}
          </footer>
        </blockquote>
      )}
    </div>
  );
};

export default DailyScripture;
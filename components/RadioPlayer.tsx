import React, { useState, useRef, useEffect, useCallback } from 'react';

interface RadioPlayerProps {
  onClose: () => void;
}

const stations = [
    { name: 'Lofi Beats', url: 'https://stream.zeno.fm/v66f1d9e1ceuv' },
    { name: 'Smooth Jazz', url: 'https://stream.zeno.fm/s93a093e1ceuv' },
    { name: 'Classical', url: 'https://stream.zeno.fm/53c9093e1ceuv' },
];

const RadioPlayer: React.FC<RadioPlayerProps> = ({ onClose }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [currentStationIndex, setCurrentStationIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isMinimized, setIsMinimized] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const nodeRef = useRef<HTMLDivElement>(null);

  // Effect for handling source changes
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.src = stations[currentStationIndex].url;
      audio.load(); // Load the new source
      if (isPlaying) {
        audio.play().catch(e => {
          console.error("Audio play failed after station change:", e);
          setIsPlaying(false); // Revert state if play fails
        });
      }
    }
  }, [currentStationIndex]);

  // Effect for handling play/pause state
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      if (isPlaying) {
        audio.play().catch(e => {
          console.error("Audio play failed:", e);
          setIsPlaying(false); // Revert state if play fails
        });
      } else {
        audio.pause();
      }
    }
  }, [isPlaying]);

  // Effect for handling volume
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = volume;
    }
  }, [volume]);
  
  const togglePlay = () => {
    setIsPlaying(prev => !prev);
  };

  const nextStation = () => {
    setCurrentStationIndex((prevIndex) => (prevIndex + 1) % stations.length);
  };
  
  const prevStation = () => {
    setCurrentStationIndex((prevIndex) => (prevIndex - 1 + stations.length) % stations.length);
  };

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

  return (
    <div
      ref={nodeRef}
      className="fixed top-1/2 left-1/2 bg-gray-800 text-white rounded-xl shadow-2xl w-80 border-t-4 border-gray-600 z-[1002] transition-all"
      style={{ transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))` }}
    >
      <audio ref={audioRef} crossOrigin="anonymous" />
      <header onMouseDown={handleMouseDown} className="p-2 cursor-move flex justify-between items-center">
        <h2 className="font-bold text-sm ml-2 text-white">🎵 Radio Player</h2>
        <div>
            <button onClick={() => setIsMinimized(p => !p)} className="p-1 text-gray-400 hover:text-white text-lg">{isMinimized ? '□' : '−'}</button>
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-white text-lg">&times;</button>
        </div>
      </header>
      
      {!isMinimized && (
        <div className="p-4 space-y-4">
            <div className="text-center bg-black p-4 rounded-lg">
                <p className="text-lg font-semibold truncate">{stations[currentStationIndex].name}</p>
                <p className="text-sm text-green-400">{isPlaying ? 'Now Playing' : 'Paused'}</p>
            </div>
            
            <div className="flex items-center justify-center gap-4">
                <button onClick={prevStation} className="p-3 bg-gray-700 rounded-full hover:bg-gray-600">«</button>
                <button onClick={togglePlay} className="p-5 bg-blue-600 rounded-full hover:bg-blue-500 text-2xl font-bold">
                    {isPlaying ? '❚❚' : '►'}
                </button>
                <button onClick={nextStation} className="p-3 bg-gray-700 rounded-full hover:bg-gray-600">»</button>
            </div>

            <div className="flex items-center gap-2">
                <span className="text-xs">🔈</span>
                <input 
                    type="range" 
                    min="0" 
                    max="1" 
                    step="0.01" 
                    value={volume}
                    onChange={e => setVolume(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-xs">🔊</span>
            </div>
        </div>
      )}
    </div>
  );
};

export default RadioPlayer;
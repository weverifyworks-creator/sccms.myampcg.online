import React, { useState } from 'react';

interface MediaPlayerProps {
  onClose: () => void;
}

const MediaPlayer: React.FC<MediaPlayerProps> = ({ onClose }) => {
  const videoId = '9M4jZuqdw04';
  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0&feature=shared`;

  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <div
      className="fixed bottom-4 right-4 bg-white rounded-lg shadow-2xl z-[1001] flex flex-col border-t-8 border-red-600 transition-all duration-300 ease-in-out"
      style={{
        width: isMinimized ? '350px' : 'clamp(400px, 40vw, 560px)',
      }}
    >
      <header
        className="flex justify-between items-center p-2 border-b bg-gray-50 flex-shrink-0"
      >
        <h2 className={`font-bold text-gray-800 truncate pl-2 ${isMinimized ? 'text-base' : 'text-lg'}`}>
          Training Video
        </h2>
        <div className="flex items-center">
          <button
            onClick={() => setIsMinimized(p => !p)}
            className="p-2 rounded-full text-gray-600 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-red-400"
            aria-label={isMinimized ? 'Maximize' : 'Minimize'}
          >
            {isMinimized ? '□' : '−'}
          </button>
          <button onClick={onClose} className="p-2 rounded-full text-gray-600 hover:bg-gray-200 text-xl font-bold focus:outline-none focus:ring-2 focus:ring-red-400">&times;</button>
        </div>
      </header>
        {!isMinimized && (
          <div className="flex-grow p-2">
            <div className="video-responsive">
                <iframe
                src={embedUrl}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                ></iframe>
            </div>
          </div>
        )}
    </div>
  );
};

export default MediaPlayer;
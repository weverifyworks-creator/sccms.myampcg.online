import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Loader2 } from 'lucide-react';

interface IframeModalProps {
  url: string;
  title: string;
  onClose: () => void;
  onLockPortal?: () => void;
}

const IframeModal: React.FC<IframeModalProps> = ({ url, title, onClose, onLockPortal }) => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 3000); // Show loading for 3 seconds to simulate connection
    return () => clearTimeout(timer);
  }, []);

  const handleOpenDedicated = () => {
    window.open(url, '_blank', 'noopener,noreferrer');
    if (onLockPortal) {
      onLockPortal();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1001] flex items-center justify-center p-4 animate-fade-in-fast">
      <div className="bg-slate-900 border border-white/10 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col overflow-hidden relative">
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-800/50 relative z-20">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            {title}
          </h2>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleOpenDedicated}
              className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2"
              title="Open in dedicated window and lock portal"
            >
              <ExternalLink size={16} />
              Open Dedicated Window
            </button>
            <button 
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        
        <div className="flex-1 bg-white relative">
          {isLoading && (
            <div className="absolute inset-0 bg-slate-900 z-10 flex flex-col items-center justify-center">
              <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Connecting to Server...</h3>
              <p className="text-slate-400 text-sm max-w-md text-center">
                Establishing secure connection to {title}. If the connection is refused, please use the "Open Dedicated Window" button above.
              </p>
            </div>
          )}
          <iframe 
            src={url} 
            className="absolute inset-0 w-full h-full border-0"
            title={title}
            allow="camera; microphone; geolocation"
            onLoad={() => setIsLoading(false)}
          />
        </div>
      </div>
    </div>
  );
};

export default IframeModal;

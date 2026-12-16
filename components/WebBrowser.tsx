import React, { useState, useRef } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  RotateCw, 
  Home, 
  Search, 
  ExternalLink, 
  X,
  Globe,
  Bookmark,
  ShieldCheck
} from 'lucide-react';

interface WebBrowserProps {
  initialUrl?: string;
  onClose?: () => void;
}

const WebBrowser: React.FC<WebBrowserProps> = ({ initialUrl = 'https://MyAMPCaps.com', onClose }) => {
  const [url, setUrl] = useState(initialUrl);
  const [inputUrl, setInputUrl] = useState(initialUrl);
  const [isLoading, setIsLoading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault();
    let targetUrl = inputUrl;
    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
      targetUrl = 'https://' + targetUrl;
    }
    setUrl(targetUrl);
    setInputUrl(targetUrl);
    setIsLoading(true);
  };

  const handleRefresh = () => {
    const currentUrl = url;
    setUrl('');
    setIsLoading(true);
    setTimeout(() => setUrl(currentUrl), 10);
  };

  const handleGoHome = () => {
    const homeUrl = 'https://MyAMPCaps.com';
    setUrl(homeUrl);
    setInputUrl(homeUrl);
    setIsLoading(true);
  };

  const bookmarks = [
    { name: 'MyAMPCaps Portal', url: 'https://MyAMPCaps.com' },
    { name: 'AMPCG Firm', url: 'https://www.ampcgllp.com' },
    { name: 'Google', url: 'https://www.google.com/search?igu=1' },
    { name: 'Wikipedia', url: 'https://en.wikipedia.org' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white overflow-hidden">
      {/* Browser Toolbar */}
      <div className="flex items-center gap-2 p-2 bg-slate-800 border-b border-white/10">
        <div className="flex items-center gap-1 px-2 border-r border-white/10 mr-2">
          <button 
            onClick={() => window.history.back()} 
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
            title="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <button 
            onClick={() => window.history.forward()} 
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
            title="Forward"
          >
            <ArrowRight size={18} />
          </button>
          <button 
            onClick={handleRefresh} 
            className={`p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors ${isLoading ? 'animate-spin text-indigo-400' : ''}`}
            title="Refresh"
          >
            <RotateCw size={18} />
          </button>
          <button 
            onClick={handleGoHome} 
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
            title="Home"
          >
            <Home size={18} />
          </button>
        </div>

        <form onSubmit={handleNavigate} className="flex-1 flex items-center bg-slate-900 border border-white/10 rounded-full px-4 py-1.5 gap-2 focus-within:ring-2 focus-within:ring-indigo-500 transition-all">
          <Globe size={14} className="text-slate-500" />
          <input 
            type="text" 
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            className="bg-transparent border-none outline-none text-sm w-full text-slate-200 placeholder:text-slate-600"
            placeholder="Search or enter web address"
          />
          <button type="submit" className="text-slate-500 hover:text-white">
            <Search size={14} />
          </button>
        </form>

        <div className="flex items-center gap-1 ml-2">
          <button 
            onClick={() => window.open(url, '_blank')}
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
            title="Open in new tab"
          >
            <ExternalLink size={18} />
          </button>
          {onClose && (
            <button 
              onClick={onClose}
              className="p-1.5 hover:bg-red-500/20 hover:text-red-400 rounded-lg text-slate-400 transition-colors"
              title="Close Browser"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Bookmarks Bar */}
      <div className="flex items-center gap-4 px-4 py-1.5 bg-slate-800/50 border-b border-white/5 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-500 mr-2">
          <Bookmark size={10} />
          Bookmarks
        </div>
        {bookmarks.map((bookmark) => (
          <button
            key={bookmark.name}
            onClick={() => {
              setUrl(bookmark.url);
              setInputUrl(bookmark.url);
              setIsLoading(true);
            }}
            className="text-[11px] font-bold text-slate-400 hover:text-indigo-400 transition-colors whitespace-nowrap flex items-center gap-1.5"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-slate-600" />
            {bookmark.name}
          </button>
        ))}
      </div>

      {/* Browser Content */}
      <div className="flex-1 bg-white relative">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-20">
            <RotateCw className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
            <p className="text-slate-400 text-xs font-mono animate-pulse">ESTABLISHING SECURE TUNNEL...</p>
          </div>
        )}

        <iframe 
          ref={iframeRef}
          src={url} 
          className="w-full h-full border-0"
          title="Web Browser"
          allow="camera; microphone; geolocation; fullscreen"
          onLoad={() => setIsLoading(false)}
        />
      </div>

      {/* Status Bar */}
      <div className="px-3 py-1 bg-slate-800 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-emerald-500">
            <ShieldCheck size={12} />
            ENCRYPTED
          </div>
          <div className="truncate max-w-[300px]">
            {url}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span>100% SCALE</span>
          <span>UTF-8</span>
        </div>
      </div>
    </div>
  );
};

export default WebBrowser;

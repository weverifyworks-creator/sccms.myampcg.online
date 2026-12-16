
import React, { useState } from 'react';

export const Header: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    // For now, this just logs and clears the query
    // In a full implementation, you would pass this query up to the parent component
    // or use a routing framework to navigate to a search results view.
    console.log("Submitting Search for:", searchQuery);
    alert(`Search functionality triggered for: "${searchQuery}"\n\n(This is a UI placeholder ready to be connected to an index.)`);
    setSearchQuery('');
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-36 h-36 rounded-xl overflow-hidden flex items-center justify-center shadow-lg shadow-slate-200 bg-white min-w-[9rem]">
            <video 
              src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
              autoPlay 
              loop 
              muted 
              playsInline 
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-max">
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">JurisDraft <span className="text-indigo-600">AI</span></h1>
            <p className="text-[10px] md:text-xs text-slate-500 uppercase font-semibold tracking-widest leading-none mt-1">Legal Drafting Assistant</p>
          </div>
        </div>
        
        <form 
          onSubmit={handleSearchSubmit}
          className="hidden md:flex items-center relative w-full max-w-md ml-8"
        >
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for forms, filings, or processes (Press Enter)" 
            className="block w-full pl-10 pr-20 py-2.5 border border-slate-200 rounded-full text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-slate-50 transition-all hover:bg-white"
          />
          <button 
            type="submit"
            className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-semibold text-xs rounded-full transition-colors flex items-center"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-4">
            {/* Can add additional header actions here */}
        </div>
      </div>
    </header>
  );
};

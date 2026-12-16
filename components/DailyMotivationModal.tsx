import React, { useState, useEffect } from 'react';
import { X, Quote, RefreshCw } from 'lucide-react';

interface DailyMotivationModalProps {
  onClose: () => void;
}

const SCRIPTURES = [
  { text: "I can do all things through Christ who strengthens me.", reference: "Philippians 4:13" },
  { text: "For God gave us a spirit not of fear but of power and love and self-control.", reference: "2 Timothy 1:7" },
  { text: "Trust in the Lord with all your heart, and do not lean on your own understanding.", reference: "Proverbs 3:5" },
  { text: "Be strong and courageous. Do not be frightened, and do not be dismayed, for the Lord your God is with you wherever you go.", reference: "Joshua 1:9" },
  { text: "But they who wait for the Lord shall renew their strength; they shall mount up with wings like eagles; they shall run and not be weary; they shall walk and not faint.", reference: "Isaiah 40:31" },
  { text: "And let us not grow weary of doing good, for in due season we will reap, if we do not give up.", reference: "Galatians 6:9" },
  { text: "Commit your work to the Lord, and your plans will be established.", reference: "Proverbs 16:3" }
];

const DailyMotivationModal: React.FC<DailyMotivationModalProps> = ({ onClose }) => {
  const [scripture, setScripture] = useState(SCRIPTURES[0]);

  useEffect(() => {
    // Pick a random scripture on mount or based on the day of the year
    const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 1000 / 60 / 60 / 24);
    setScripture(SCRIPTURES[dayOfYear % SCRIPTURES.length]);
  }, []);

  const handleRefresh = () => {
    const randomIndex = Math.floor(Math.random() * SCRIPTURES.length);
    setScripture(SCRIPTURES[randomIndex]);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[2000] flex items-center justify-center p-4 animate-fade-in-fast">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 relative max-h-[90vh] overflow-y-auto">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
        
        <div className="p-8">
          <div className="flex justify-between items-start mb-6">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
              <Quote className="w-6 h-6" />
            </div>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-800 mb-2">Daily Motivational Scripture</h2>
            <p className="text-sm text-slate-500">A moment of reflection to start your day.</p>
          </div>
          
          <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 relative">
            <Quote className="w-16 h-16 text-slate-200 absolute top-4 left-4 opacity-50" />
            <div className="relative z-10">
              <p className="text-xl text-slate-700 font-medium leading-relaxed mb-4 italic">
                "{scripture.text}"
              </p>
              <p className="text-right text-indigo-600 font-bold">
                — {scripture.reference}
              </p>
            </div>
          </div>
          
          <div className="mt-8 flex justify-between items-center">
            <button 
              onClick={handleRefresh}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              New Verse
            </button>
            <button 
              onClick={onClose}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors shadow-lg shadow-indigo-200"
            >
              Continue to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DailyMotivationModal;

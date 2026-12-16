import React, { useState, useEffect } from 'react';
import { generateImageWithGemini } from '../services/geminiService';
import { ManagedFile } from '../types';

interface ImageGeneratorProps {
  onClose: () => void;
  onSaveToPortal: (file: ManagedFile) => void;
}

type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
type ImageSize = "1K" | "2K" | "4K";

const ImageGenerator: React.FC<ImageGeneratorProps> = ({ onClose, onSaveToPortal }) => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("1:1");
  const [imageSize, setImageSize] = useState<ImageSize>("1K");
  const [isHighQuality, setIsHighQuality] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedResult, setGeneratedResult] = useState<{ imageUrl: string; description?: string; searchUrls?: { uri: string; title: string }[] } | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Initializing canvas...');

  useEffect(() => {
    checkApiKey();
  }, []);

  const checkApiKey = async () => {
    try {
      // FIX: Rely on existing environment declaration of window.aistudio
      const selected = await window.aistudio.hasSelectedApiKey();
      setHasApiKey(selected);
    } catch (e) {
      console.error("API Key check failed", e);
    }
  };

  const handleSelectKey = async () => {
    try {
      // FIX: Rely on existing environment declaration of window.aistudio
      await window.aistudio.openSelectKey();
      // Rules: Assume success after calling openSelectKey
      setHasApiKey(true);
    } catch (e) {
      console.error("Error opening key selector", e);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setIsLoading(true);
    setError(null);
    setLoadingMessage('Consulting the creative spirits...');

    const messages = [
        'Sketching outlines...',
        'Mixing digital colors...',
        'Rendering pixels...',
        'Finalizing textures...',
        'Polishing your masterpiece...'
    ];
    
    let msgIndex = 0;
    const interval = setInterval(() => {
        setLoadingMessage(messages[msgIndex % messages.length]);
        msgIndex++;
    }, 3000);

    try {
      const result = await generateImageWithGemini(prompt, {
        isHighQuality,
        aspectRatio,
        imageSize: isHighQuality ? imageSize : undefined,
        useSearch: isHighQuality && useSearch
      });
      setGeneratedResult(result);
    } catch (err: any) {
      console.error("Generation failed:", err);
      let errMsg = "Failed to generate image. Please try again.";
      if (err.message?.includes("Requested entity was not found")) {
          errMsg = "Resource not found. You may need to re-select your API key.";
          setHasApiKey(false);
      }
      setError(errMsg);
    } finally {
      clearInterval(interval);
      setIsLoading(false);
    }
  };

  const handleSave = () => {
    if (!generatedResult) return;
    
    const file: ManagedFile = {
      id: `ai-img-${Date.now()}`,
      name: `AI-Generated-${prompt.substring(0, 15).replace(/\s/g, '_')}.png`,
      type: 'image/png',
      size: Math.floor(generatedResult.imageUrl.length * 0.75),
      content: generatedResult.imageUrl,
      parentId: null
    };
    
    onSaveToPortal(file);
    alert("Image saved to your main File Manager folder!");
  };

  if (!hasApiKey) {
    return (
      <div className="bg-slate-900 text-white rounded-2xl shadow-2xl p-10 w-full max-w-md border border-slate-700 animate-fade-in-fast">
        <h2 className="text-2xl font-black mb-4 uppercase tracking-tighter">Secure Access Required</h2>
        <p className="text-slate-400 mb-6 leading-relaxed">
          High-quality image generation requires a valid API key from a paid GCP project. 
          Please select your project key to proceed.
        </p>
        <div className="space-y-4">
            <button 
                onClick={handleSelectKey}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-black uppercase tracking-widest text-sm transition-all active:scale-95 shadow-lg shadow-indigo-900/50"
            >
                Select API Key
            </button>
            <a 
                href="https://ai.google.dev/gemini-api/docs/billing" 
                target="_blank" 
                rel="noopener noreferrer"
                className="block text-center text-xs text-indigo-400 hover:underline"
            >
                Learn about Gemini API billing
            </a>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl border-t-8 border-indigo-600 h-[90vh] flex flex-col overflow-hidden animate-fade-in-fast max-h-[90vh] overflow-y-auto">
      <header className="p-6 border-b flex justify-between items-center bg-slate-50 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tighter uppercase">AI Creative Studio</h1>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Generative Image Engine</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-gray-600 text-3xl font-light">&times;</button>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-100">
        {/* Settings Sidebar */}
        <aside className="w-full md:w-80 bg-white border-r p-6 space-y-8 overflow-y-auto">
          <section>
            <h3 className="text-[10px] font-black text-indigo-600 uppercase mb-4 tracking-[0.2em] border-b pb-2">Prompt Editor</h3>
            <textarea 
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="Describe your vision (e.g., 'A futuristic office skyline in Dallas at night, high detail, cinematic lighting')..."
              className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder:text-slate-400"
              disabled={isLoading}
            />
          </section>

          <section className="space-y-6">
            <div>
              <h3 className="text-[10px] font-black text-indigo-600 uppercase mb-3 tracking-[0.2em] border-b pb-2">Canvas Control</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Aspect Ratio</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["1:1", "4:3", "3:4", "16:9", "9:16"] as AspectRatio[]).map(ratio => (
                      <button
                        key={ratio}
                        onClick={() => setAspectRatio(ratio)}
                        className={`py-2 text-xs font-black rounded-lg border transition-all ${aspectRatio === ratio ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-700">Pro Render</span>
                    <span className="text-[10px] text-slate-500">Enable high-res features</span>
                  </div>
                  <button 
                    onClick={() => setIsHighQuality(!isHighQuality)}
                    className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${isHighQuality ? 'bg-indigo-600' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${isHighQuality ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>

                {isHighQuality && (
                  <div className="animate-fade-in-fast space-y-4">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Resolution</label>
                      <div className="grid grid-cols-3 gap-2">
                        {(["1K", "2K", "4K"] as ImageSize[]).map(size => (
                          <button
                            key={size}
                            onClick={() => setImageSize(size)}
                            className={`py-2 text-xs font-black rounded-lg border transition-all ${imageSize === size ? 'bg-indigo-900 border-indigo-900 text-white shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-indigo-900">Search Grounding</span>
                        <span className="text-[10px] text-indigo-600">Real-time information sync</span>
                      </div>
                      <button 
                        onClick={() => setUseSearch(!useSearch)}
                        className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${useSearch ? 'bg-indigo-600' : 'bg-slate-300'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${useSearch ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="pt-4">
            <button 
              onClick={handleGenerate}
              disabled={isLoading || !prompt.trim()}
              className={`w-full py-4 font-black rounded-xl shadow-xl uppercase tracking-widest text-sm transition-all active:scale-95 flex items-center justify-center gap-3 ${isLoading || !prompt.trim() ? 'bg-slate-200 text-slate-400' : 'bg-indigo-700 text-white hover:bg-indigo-800'}`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <span className="text-lg">✨</span>
                  Generate Image
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Workspace Display */}
        <main className="flex-1 p-8 flex flex-col items-center justify-center relative overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col items-center space-y-6 animate-pulse text-center max-w-sm">
              <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center">
                 <span className="text-4xl">🎨</span>
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">{loadingMessage}</h3>
                <p className="text-sm text-slate-500 mt-2 font-medium">The AI is weaving your prompt into a high-quality visual representation.</p>
              </div>
            </div>
          ) : generatedResult ? (
            <div className="w-full h-full flex flex-col items-center justify-center max-w-4xl animate-fade-in-fast">
              <div className="relative group rounded-2xl overflow-hidden shadow-2xl border-4 border-white bg-white">
                <img 
                    src={generatedResult.imageUrl} 
                    alt="AI Result" 
                    className="max-h-[60vh] object-contain w-full"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                    <button onClick={handleSave} className="p-4 bg-white text-indigo-700 rounded-full shadow-lg hover:bg-indigo-50 transition-colors max-h-[90vh] overflow-y-auto" title="Save to Portal">
                        <span className="text-2xl">💾</span>
                    </button>
                    <a href={generatedResult.imageUrl} download="AI-Generated.png" className="p-4 bg-white text-indigo-700 rounded-full shadow-lg hover:bg-indigo-50 transition-colors max-h-[90vh] overflow-y-auto" title="Download">
                        <span className="text-2xl">⬇️</span>
                    </a>
                </div>
              </div>
              
              <div className="mt-8 w-full space-y-4">
                {generatedResult.description && (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-h-[90vh] overflow-y-auto">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Visual Description</h4>
                    <p className="text-sm text-slate-700 italic leading-relaxed">{generatedResult.description}</p>
                  </div>
                )}
                
                {generatedResult.searchUrls && generatedResult.searchUrls.length > 0 && (
                  <div className="bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100">
                    <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-3">Grounding Sources</h4>
                    <div className="flex flex-wrap gap-2">
                        {generatedResult.searchUrls.map((link, i) => (
                            <a 
                                key={i} 
                                href={link.uri} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 bg-white border border-indigo-200 rounded-full text-[11px] font-bold text-indigo-700 hover:bg-indigo-600 hover:text-white transition-colors flex items-center gap-2"
                            >
                                <span>🌐</span>
                                {link.title || 'Source'}
                            </a>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-300">
              <div className="text-9xl mb-6 opacity-10">🖼️</div>
              <h3 className="text-2xl font-black uppercase tracking-tighter">Creative Workspace</h3>
              <p className="font-medium">Configure your settings and enter a prompt to begin rendering.</p>
            </div>
          )}

          {error && (
            <div className="absolute top-10 mx-auto px-6 py-3 bg-red-50 text-red-700 border border-red-100 rounded-full text-sm font-bold shadow-xl animate-bounce">
              ⚠️ {error}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ImageGenerator;
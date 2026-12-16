import os

with open('components/LiveChatManagerNew.tsx', 'r') as f:
    code = f.read()

code = code.replace(
    '''  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-6xl h-[85vh] flex overflow-hidden"
      >''',
    '''  const content = (
    <div className={isEmbedded ? "w-full h-full flex overflow-hidden bg-slate-900 text-slate-200" : "bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full h-full flex overflow-hidden"}>'''
)

code = code.replace(
    '''                <button onClick={onClose} className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>''',
    '''                {!isEmbedded && (
                  <button onClick={onClose} className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>'''
)

code = code.replace(
    '''      </motion.div>
    </div>
  );''',
    '''    </div>
  );

  if (isEmbedded) return content;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-6xl h-[85vh]"
      >
        {content}
      </motion.div>
    </div>
  );'''
)

with open('components/LiveChatManagerNew.tsx', 'w') as f:
    f.write(code)

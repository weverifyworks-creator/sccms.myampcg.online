import re

with open('components/LiveChatManagerNew.tsx', 'r') as f:
    code = f.read()

# The current code has the `showSimulator` partially replaced.
# Let's just find the entire `{showSimulator && (` block and replace it completely.

pattern = r'\{showSimulator && \([\s\S]*?className="absolute bottom-4 right-4 w-\[380px\] h-\[600px\] border-none z-50 rounded-2xl shadow-2xl bg-transparent"\s*style={{ colorScheme: \'light\' }}\s*/>\s*</div>\s*</div>\s*\)\}'

replacement = """{showSimulator && (
          <div className="absolute inset-0 bg-slate-900/90 z-50 flex flex-col p-6 backdrop-blur-sm">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center space-x-3">
                 <LayoutTemplate className="w-8 h-8 text-indigo-500" />
                 <span>Embed Integration Code</span>
              </h2>
              <button onClick={() => setShowSimulator(false)} className="p-3 bg-slate-800 hover:bg-slate-700 rounded-full text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-700 p-8 overflow-y-auto space-y-8 max-w-4xl mx-auto w-full mt-10">
              <div>
                <h3 className="text-xl font-bold text-white mb-2">Direct HTML Link</h3>
                <p className="text-slate-400 mb-4">Add this simple link to any website to direct users to the standalone support chat.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<a href="${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding:10px 20px; background:#4f46e5; color:white; text-decoration:none; border-radius:8px; font-weight:bold;">Live Support Chat</a>`}
                  </code>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-2">Floating Widget Embed</h3>
                <p className="text-slate-400 mb-4">Paste this code right before the closing &lt;/body&gt; tag on any HTML page to embed the floating chat widget.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<iframe src="${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true" style="position:fixed; bottom:20px; right:20px; width:380px; height:600px; border:none; z-index:999999; border-radius:1rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);"></iframe>`}
                  </code>
                </div>
              </div>
            </div>
          </div>
        )}"""

new_code = re.sub(pattern, replacement, code)
if code != new_code:
    with open('components/LiveChatManagerNew.tsx', 'w') as f:
        f.write(new_code)
    print("Replaced successfully")
else:
    print("Pattern not found!")

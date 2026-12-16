import re

with open('components/LiveChatManagerNew.tsx', 'r') as f:
    code = f.read()

replacement = """              <div>
                <h3 className="text-xl font-bold text-white mb-2">Floating Widget Embed</h3>
                <p className="text-slate-400 mb-4">Paste this code right before the closing &lt;/body&gt; tag on any HTML page to embed the floating chat widget.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group mb-4">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<iframe src="${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true" style="position:fixed; bottom:20px; right:20px; width:380px; height:600px; border:none; z-index:999999; border-radius:1rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);"></iframe>`}
                  </code>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Direct Link</h3>
                <p className="text-slate-400 mb-4">Use this link to open the support helpdesk directly in a new tab.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<a href="${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true&open=true" target="_blank" rel="noopener noreferrer">Live Support Chat</a>`}
                  </code>
                </div>
              </div>"""

# we need to find the block to replace
target_block = re.search(r'<div>\s*<h3 className="text-xl font-bold text-white mb-2">Floating Widget Embed</h3>.*?</div>\s*</div>\s*</div>\s*</div>\s*\)\}\s*</div>', code, re.DOTALL)

if target_block:
    print("Found! Needs manual replacement string match because of regex")

code = re.sub(r'<div>\s*<h3 className="text-xl font-bold text-white mb-2">Floating Widget Embed</h3>.*?</p>\s*<div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group">\s*<code className="text-indigo-400 text-sm break-all">\s*\{.*?\}\s*</code>\s*</div>\s*</div>', replacement, code, flags=re.DOTALL)

with open('components/LiveChatManagerNew.tsx', 'w') as f:
    f.write(code)


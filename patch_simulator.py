import re

with open('components/LiveChatManagerNew.tsx', 'r') as f:
    code = f.read()

# Replace the "Sandbox Simulator" title
code = code.replace(
    "<span>Sandbox Simulator</span>",
    "<span>Embed Integration Code</span>"
)

code = code.replace(
    "title=\"Live Preview Simulator\"",
    "title=\"Get Embed Code\""
)

# Find the part with simulator tabs and the fake browser, and replace it
replace_target = r'<div className="flex space-x-4 mb-6">.*?</div>\s*<div className="flex-1 rounded-2xl overflow-hidden border-4 border-slate-700 relative bg-white">.*?</div>\s*</div>\s*\)\}'

replacement_html = """
            <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-700 p-8 overflow-y-auto space-y-8">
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
                <p className="text-slate-400 mb-4">Paste this code right before the closing <code>&lt;/body&gt;</code> tag on any HTML page to embed the floating chat widget.</p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 relative group">
                  <code className="text-indigo-400 text-sm break-all">
                    {`<iframe src="${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true" style="position:fixed; bottom:20px; right:20px; width:380px; height:600px; border:none; z-index:999999; border-radius:1rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);"></iframe>`}
                  </code>
                </div>
              </div>
            </div>
          </div>
        )}"""

code = re.sub(replace_target, replacement_html, code, flags=re.DOTALL)

with open('components/LiveChatManagerNew.tsx', 'w') as f:
    f.write(code)

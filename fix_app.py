import re

with open('App.tsx', 'r') as f:
    code = f.read()

broken_str = """;
                            logAction('Personnel', 'W-9 Statutory Record Certified.');"""

fixed_str = """        {showW9Form && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
                <div className="w-full max-w-4xl bg-white rounded-2xl overflow-hidden shadow-2xl relative max-h-[90vh] overflow-y-auto">
                    <button onClick={() => setShowW9Form(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 bg-slate-100 rounded-full p-1"><X className="w-5 h-5" /></button>
                    <W9Form 
                        onSubmit={(data) => {
                            logAction('Personnel', 'W-9 Statutory Record Certified.');"""

code = code.replace(broken_str, fixed_str)

with open('App.tsx', 'w') as f:
    f.write(code)

print("Done")

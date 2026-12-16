import re

with open('components/ComplianceDashboard.tsx', 'r') as f:
    code = f.read()

replacement = """
                <button 
                    onClick={() => onAction('toggleNewApplicationIntake')} 
                    className="py-2.5 px-6 bg-indigo-600 text-white font-black rounded-xl hover:bg-indigo-700 transition-all shadow-lg text-xs uppercase tracking-widest active:scale-95"
                >
                    New Application Intake (HOPWA)
                </button>
                <button 
                    onClick={() => onAction('toggleDashboard')} 
                    className="py-2.5 px-6 bg-slate-800 text-white font-black rounded-xl hover:bg-black transition-all shadow-lg text-xs uppercase tracking-widest active:scale-95"
                >
                    Close Window
                </button>
"""

code = code.replace("""                <button 
                    onClick={() => onAction('toggleDashboard')} 
                    className="py-2.5 px-6 bg-slate-800 text-white font-black rounded-xl hover:bg-black transition-all shadow-lg text-xs uppercase tracking-widest active:scale-95"
                >
                    Close Window
                </button>""", replacement)

with open('components/ComplianceDashboard.tsx', 'w') as f:
    f.write(code)


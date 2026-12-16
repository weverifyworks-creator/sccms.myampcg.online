import re
with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    code = f.read()

start_idx = code.find('}}<div className="bg-white rounded-[2.5rem] border border-teal-200 shadow-2xl overflow-hidden">')
print(repr(code[start_idx:start_idx+6000]))

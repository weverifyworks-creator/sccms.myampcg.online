import re

with open('old_admin.tsx', 'r') as f:
    old_code = f.read()

with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    code = f.read()

# 1. Extract tasks block from old_code
tasks_start = old_code.find("{activeView === 'tasks' && (")
inbox_start = old_code.find("{activeView === 'inbox' && (")
if tasks_start == -1 or inbox_start == -1:
    print("Could not find tasks or inbox in old_code")
    exit(1)

tasks_chunk = old_code[tasks_start:inbox_start]

# 2. Remove chatSessions block from tasks_chunk
chat_start = tasks_chunk.find("{chatSessions.length > 0 && (")
chat_end = tasks_chunk.find('              <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden">\n                <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">\n                  <div>\n                    <h3 className="text-xl font-black text-slate-900 tracking-tight">Current Working Queue</h3>')

if chat_start != -1 and chat_end != -1:
    tasks_chunk = tasks_chunk[:chat_start] + tasks_chunk[chat_end:]
    print("Removed chatSessions from tasks_chunk")
else:
    print("Could not find chatSessions bounds")
    exit(1)

# 3. Replace the broken tasks block in current code
curr_tasks_start = code.find("{activeView === 'tasks' && (")
curr_inbox_start = code.find("{activeView === 'inbox' && (")

if curr_tasks_start != -1 and curr_inbox_start != -1:
    code = code[:curr_tasks_start] + tasks_chunk + code[curr_inbox_start:]
    with open('src/weverify/pages/AdminDashboard.tsx', 'w') as f:
        f.write(code)
    print("Successfully replaced tasks block in AdminDashboard.tsx")
else:
    print("Could not find tasks or inbox in current code")


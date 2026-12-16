import re

with open('old_admin.tsx', 'r') as f:
    old_code = f.read()

start_marker = "{activeView === 'tasks' && ("
end_marker = "logAction('View Verification Details', `Accessed full audit data for ${item.applicant} (${item.id})`, 'INFO');\n                                }}"

start_idx = old_code.find(start_marker)
end_idx = old_code.find(end_marker)

if start_idx == -1 or end_idx == -1:
    print("Could not find markers in old code")
    exit(1)

chunk = old_code[start_idx:end_idx + len(end_marker)]

with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    code = f.read()

# We need to replace `{activeView === 'tasks' && (\n            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">\n              `, 'INFO');\n                                }}` with the chunk!
# Let's find `{activeView === 'tasks' && (` in the current code, up to `, 'INFO');\n                                }}`

curr_start = code.find("{activeView === 'tasks' && (")
curr_end = code.find("`, 'INFO');\n                                }}") + len("`, 'INFO');\n                                }}")

code = code[:curr_start] + chunk + code[curr_end:]

# Wait, BUT we must ALSO remove the chat manager from the chunk, because we don't want it back!
# In `chunk`, let's remove `chatSessions.length > 0 && (` block.
# We can just do a regex replace on `chunk` before inserting it!

chunk_start_chat = chunk.find("{chatSessions.length > 0 && (")
if chunk_start_chat != -1:
    # Find the matching `)}` that ends the block.
    # It is a `<div ...> ... </div>)}`
    # Let's just find `)}` that is at the same indentation.
    # Or just use the original topAlertRegex but carefully.
    
    # We can parse brackets.
    open_count = 0
    end_chat_idx = -1
    for i in range(chunk_start_chat, len(chunk)):
        if chunk[i] in '{(':
            open_count += 1
        elif chunk[i] in '})':
            open_count -= 1
            if open_count == 0:
                end_chat_idx = i
                break
    
    if end_chat_idx != -1:
        chunk = chunk[:chunk_start_chat] + chunk[end_chat_idx+1:]


code = code[:curr_start] + chunk + code[curr_end:]

with open('src/weverify/pages/AdminDashboard.tsx', 'w') as f:
    f.write(code)

print("Done")

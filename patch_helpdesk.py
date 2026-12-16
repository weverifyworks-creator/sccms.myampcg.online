import re

with open('src/weverify/pages/Helpdesk.tsx', 'r') as f:
    code = f.read()

# Remove the button
code = re.sub(r'<button\s*onClick=\{\(\) => setPanelTab\(\'admin\'\)\}[\s\S]*?</button>', '', code)

# Find {panelTab === 'admin' && (
start_idx = code.find("{panelTab === 'admin' && (")

if start_idx != -1:
    # find matching parenthesis/bracket
    open_count = 0
    end_idx = -1
    for i in range(start_idx, len(code)):
        if code[i] in '{(':
            open_count += 1
        elif code[i] in '})':
            open_count -= 1
            if open_count == 0:
                end_idx = i
                break
                
    if end_idx != -1:
        # Also remove the newlines around it
        code = code[:start_idx] + code[end_idx+1:]

with open('src/weverify/pages/Helpdesk.tsx', 'w') as f:
    f.write(code)

print("Done")

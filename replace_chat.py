import re

with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    code = f.read()

target = "${window.location.origin}/#/live-chat-widget?embedded=true"
replacement = "https://helpdesk-chat-widget.ai.studio"

code = code.replace(target, replacement)

with open('src/weverify/pages/AdminDashboard.tsx', 'w') as f:
    f.write(code)

print("Done")

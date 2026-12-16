import re

with open('src/weverify/pages/Helpdesk.tsx', 'r') as f:
    content = f.read()

target = "onClick={() => setIsWidgetOpen(true)}"
replacement = "onClick={() => window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no')}"

content = content.replace(target, replacement)

with open('src/weverify/pages/Helpdesk.tsx', 'w') as f:
    f.write(content)

print("Updated Helpdesk.tsx")

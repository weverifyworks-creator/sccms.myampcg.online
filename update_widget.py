import re

with open('components/GlobalSupportWidget.tsx', 'r') as f:
    content = f.read()

# Replace onClick={() => setIsOpen(true)} inside the button to open the window
target = "onClick={() => setIsOpen(true)}"
replacement = "onClick={() => window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no')}"

content = content.replace(target, replacement)

with open('components/GlobalSupportWidget.tsx', 'w') as f:
    f.write(content)

print("Updated GlobalSupportWidget.tsx")

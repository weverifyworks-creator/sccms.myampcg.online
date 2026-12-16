import re

with open('components/LiveChatManagerNew.tsx', 'r') as f:
    content = f.read()

target1 = "`<a href=\"${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"display:inline-block; padding:10px 20px; background:#4f46e5; color:white; text-decoration:none; border-radius:8px; font-weight:bold;\">Live Support Chat</a>`"
replacement1 = "`<a href=\"#\" onclick=\"window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no'); return false;\" style=\"display:inline-block; padding:10px 20px; background:#4f46e5; color:white; text-decoration:none; border-radius:8px; font-weight:bold;\">Live Support Chat</a>`"

target2 = "`<a href=\"${typeof window !== 'undefined' ? window.location.origin : ''}/?widget=true&open=true\" target=\"_blank\" rel=\"noopener noreferrer\">Live Support Chat</a>`"
replacement2 = "`<a href=\"#\" onclick=\"window.open('https://helpdesk-chat-widget.ai.studio', 'HelpdeskChat', 'width=420,height=650,resizable=no,scrollbars=yes,status=no,location=no,toolbar=no,menubar=no'); return false;\">Live Support Chat</a>`"

content = content.replace(target1, replacement1)
content = content.replace(target2, replacement2)

with open('components/LiveChatManagerNew.tsx', 'w') as f:
    f.write(content)

print("Updated LiveChatManagerNew.tsx")

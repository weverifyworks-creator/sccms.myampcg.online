with open('server.ts', 'r') as f:
    code = f.read()

# I will replace the bad SSE writes with regular \n\n
code = code.replace(
    "`data: ${JSON.stringify({ type: 'history', messages: activeChats[sessionId].messages })}\\\n\\\n`",
    "`data: ${JSON.stringify({ type: 'history', messages: activeChats[sessionId].messages })}\\n\\n`"
)

code = code.replace(
    "`data: ${JSON.stringify({ type: 'initial_state', sessions, online: helpdeskOnline, aiCopilot: aiCopilotEnabled })}\\\n\\\n`",
    "`data: ${JSON.stringify({ type: 'initial_state', sessions, online: helpdeskOnline, aiCopilot: aiCopilotEnabled })}\\n\\n`"
)

code = code.replace(
    "`data: ${JSON.stringify(data)}\\\n\\\n`",
    "`data: ${JSON.stringify(data)}\\n\\n`"
)

with open('server.ts', 'w') as f:
    f.write(code)

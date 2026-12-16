with open('constants.ts', 'r') as f:
    code = f.read()

code = code.replace(
    "                    { text: '📝 Client Intake', action: 'toggleClientIntake', className: 'bg-teal-600 text-white hover:bg-teal-700 description: Start the HOPWA client intake process.' },",
    "                    { text: '📝 Client Intake', action: 'toggleClientIntake', className: 'bg-teal-600 text-white hover:bg-teal-700 description: Start the HOPWA client intake process.' },\n                    { text: '📄 HUD-90103 Form', action: 'toggleHud90103', className: 'bg-teal-600 text-white hover:bg-teal-700 description: Fill and submit HUD-90103 Verification of Deposit.' },"
)

with open('constants.ts', 'w') as f:
    f.write(code)

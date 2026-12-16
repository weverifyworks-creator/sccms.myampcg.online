import re

with open('types.ts', 'r') as f:
    content = f.read()

# Remove from WorkflowItem
content = content.replace("    activePrograms: ActiveProgram[];\n    clientProgramProfiles: ClientProgramProfile[];\n", "")

# Add to AppState
if "activePrograms: ActiveProgram[];" not in content:
    content = content.replace("export interface AppState {", "export interface AppState {\n    activePrograms: ActiveProgram[];\n    clientProgramProfiles: ClientProgramProfile[];")

with open('types.ts', 'w') as f:
    f.write(content)

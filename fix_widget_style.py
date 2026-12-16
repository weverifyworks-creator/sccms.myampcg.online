with open('components/GlobalSupportWidget.tsx', 'r') as f:
    code = f.read()

code = code.replace(
    "style={{ width: size.width, height: isMinimized ? 60 : size.height, resize: isMinimized ? 'none' : 'both', minWidth: 400, minHeight: 400 }}",
    "style={{ width: size.width, height: isMinimized ? 60 : size.height, resize: isMinimized ? 'none' : 'both', minWidth: 400, minHeight: isMinimized ? 60 : 400 }}"
)

with open('components/GlobalSupportWidget.tsx', 'w') as f:
    f.write(code)

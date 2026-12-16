import re

with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    code = f.read()

# Replace `... 2 })<header` with `... 2 })}</p>\n          <div className="flex-grow p-12 overflow-y-auto">\n            <div className="max-w-6xl mx-auto">\n              <header`
# Wait, actually, the chunk ALREADY has `<header`
# Let's just restore from `old_admin.tsx` correctly!

with open('old_admin.tsx', 'r') as f:
    old_code = f.read()

header_start = old_code.find('<header className="mb-12')
end_marker = '+12% from last month\n                  </p>'
end_idx = old_code.find(end_marker)

chunk = old_code[header_start:end_idx + len(end_marker)]

# Right now in AdminDashboard.tsx, we have:
# maximumFractionDigits: 2 })<header className="mb-12
# to the end of chunk.
# Let's find `<header className="mb-12` up to `+12% from last month\n                  </p>` in new_code and replace it!

start_bad = code.find('<header className="mb-12')
end_bad = code.find(end_marker) + len(end_marker)

# We want to replace from the missing `}</p>` just before `<header` to `end_bad` with `}</p>\n` + chunk
# Wait, before `<header`, it's `maximumFractionDigits: 2 })`

idx = code.find('maximumFractionDigits: 2 })')
if idx != -1:
    idx += len('maximumFractionDigits: 2 })')
    
    code = code[:idx] + '}</p>\n' + chunk + code[end_bad:]

with open('src/weverify/pages/AdminDashboard.tsx', 'w') as f:
    f.write(code)

print("Done")

import re

with open('old_admin.tsx', 'r') as f:
    old_code = f.read()

header_start = old_code.find('<header className="mb-12')
end_marker = '+12% from last month\n                  </p>'
end_idx = old_code.find(end_marker)

if header_start == -1 or end_idx == -1:
    print("Could not find markers in old code")
    exit(1)

chunk = old_code[header_start:end_idx + len(end_marker)]

with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    new_code = f.read()

# The bad part in new_code is:
# }</p>
#                  <p className="text-xs font-bold text-emerald-600 mt-2 flex items-center">
#                    <TrendingUp className="w-3 h-3 mr-1" />
#                    +12% from last month
#                  </p>

new_code = re.sub(r'\}\s*</p>\s*<p className="text-xs font-bold text-emerald-600 mt-2 flex items-center">\s*<TrendingUp className="w-3 h-3 mr-1" />\s*\+12% from last month\s*</p>', chunk, new_code)

with open('src/weverify/pages/AdminDashboard.tsx', 'w') as f:
    f.write(new_code)

print("Done")

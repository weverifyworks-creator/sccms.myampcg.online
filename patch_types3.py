with open('types.ts', 'r') as f:
    content = f.read()

content = content.replace("ownerSignatureDate: string;", "ownerSignatureDate: string;\n    tenantSignatureUrl?: string;")

with open('types.ts', 'w') as f:
    f.write(content)

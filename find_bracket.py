import re

with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    lines = f.readlines()

def strip_strings_comments(text):
    text = re.sub(r'/\*[\s\S]*?\*/', '', text)
    text = re.sub(r'//.*', '', text)
    text = re.sub(r'"[^"\\]*(\\.[^"\\]*)*"', '""', text)
    text = re.sub(r"'[^'\\]*(\\.[^'\\]*)*'", "''", text)
    text = re.sub(r"`[^`\\]*(\\.[^`\\]*)*`", "``", text)
    return text

parens = 0
braces = 0
tags = 0

start_line = 0
for i, line in enumerate(lines):
    if '  return (' in line:
        start_line = i
        break

for idx, line in enumerate(lines[start_line:]):
    clean_line = strip_strings_comments(line)
    for char in clean_line:
        if char == '(': parens += 1
        elif char == ')': parens -= 1
        elif char == '{': braces += 1
        elif char == '}': braces -= 1
        elif char == '<': tags += 1
        elif char == '>': tags -= 1
    
print(f"Final parens: {parens}, Final braces: {braces}, Tags: {tags}")

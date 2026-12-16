with open('services/api.ts', 'r') as f:
    code = f.read()

replacement = """
            if (storedAdmin) {
                storedAdmin.password = 'ampenn';
                storedAdmin.email = 'weverify.works@gmail.com';
            }
            
            // Auto-sync system date to real world date if it's lagging
            const realDateStr = new Date().toISOString().split('T')[0];
            if (parsed.currentSystemDate && parsed.currentSystemDate < realDateStr) {
                parsed.currentSystemDate = realDateStr;
                // Also update lastDailyReportDate to avoid locking them out immediately
                // parsed.lastDailyReportDate = realDateStr;
            }
"""

code = code.replace("""            if (storedAdmin) {
                storedAdmin.password = 'ampenn';
                storedAdmin.email = 'weverify.works@gmail.com';
            }""", replacement)

with open('services/api.ts', 'w') as f:
    f.write(code)

import * as fs from 'fs';

// 1. App.tsx - sender to from
let appCode = fs.readFileSync('App.tsx', 'utf-8');
appCode = appCode.replace("e.sender === 'helpdesk@weverify.works'", "e.from === 'helpdesk@weverify.works'");
appCode = appCode.replace("files={state?.files || []}", "files={state?.managedFiles || []}");
appCode = appCode.replace("files: [...state!.files, file]", "managedFiles: [...state!.managedFiles, file]");
fs.writeFileSync('App.tsx', appCode);

// 2. api.ts
let apiCode = fs.readFileSync('api.ts', 'utf-8');
apiCode = apiCode.replace("chatSessions: undefined,", "chatSessions: undefined,\n      clientCmsRecords: [],");
fs.writeFileSync('api.ts', apiCode);

// 3. services/api.ts
let servicesApiCode = fs.readFileSync('services/api.ts', 'utf-8');
servicesApiCode = servicesApiCode.replace("chatSessions: [],", "chatSessions: [],\n    clientCmsRecords: [],");
fs.writeFileSync('services/api.ts', servicesApiCode);

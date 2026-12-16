import * as fs from 'fs';
let code = fs.readFileSync('components/GlobalSupportWidget.tsx', 'utf-8');

const stateStr = `  const [isFullscreen, setIsFullscreen] = useState(false);`;
if (!code.includes('isFullscreen')) {
    code = code.replace("const [isMinimized, setIsMinimized] = useState(false);", "const [isMinimized, setIsMinimized] = useState(false);\n" + stateStr);
}

const btnStr = `          <div className="flex items-center space-x-3">
            <button onClick={() => setIsFullscreen(!isFullscreen)} className="hover:text-slate-300" title="Toggle Fullscreen">
              <Maximize2 className="w-4 h-4" />
            </button>
            <button onClick={() => setIsMinimized(!isMinimized)} className="hover:text-slate-300">`;
code = code.replace(/<div className="flex items-center space-x-3">\s*<button onClick=\{\(\) => setIsMinimized\(!isMinimized\)\} className="hover:text-slate-300">/, btnStr);

const clsStr = "`fixed bottom-24 right-6 z-[9999] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 ${isFullscreen ? '!fixed !inset-0 !w-[100vw] !h-[100vh] !transform-none !rounded-none !border-none !max-w-none !max-h-none' : ''}`";
code = code.replace(/"fixed bottom-24 right-6 z-\[9999\] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200"/, clsStr);

const styleStr = `isFullscreen ? {} : { width: size.width, height: isMinimized ? 60 : size.height, resize: isMinimized ? 'none' : 'both', minWidth: 400, minHeight: isMinimized ? 60 : 400 }`;
code = code.replace(/style=\{\{ width: size\.width, height: isMinimized \? 60 : size\.height, resize: isMinimized \? 'none' : 'both', minWidth: 400, minHeight: isMinimized \? 60 : 400 \}\}/, `style={${styleStr}}`);

const disabledStr = `<Draggable handle=".drag-handle" bounds="body" nodeRef={widgetNodeRef} disabled={isFullscreen}>`;
code = code.replace(/<Draggable handle="\.drag-handle" bounds="body" nodeRef=\{widgetNodeRef\}>/, disabledStr);

fs.writeFileSync('components/GlobalSupportWidget.tsx', code);

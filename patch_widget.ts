import * as fs from 'fs';
let code = fs.readFileSync('components/LiveChatWidget.tsx', 'utf-8');

const soundLogic = `
  const playAlertSound = () => {
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.play().catch(e => console.error("Sound play blocked", e));
  };

  const [isFlashing, setIsFlashing] = useState(false);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    let interval: NodeJS.Timeout;
    
    if (lastMsg && lastMsg.sender === 'agent') {
        setIsFlashing(true);
        interval = setInterval(() => {
            playAlertSound();
            setIsFlashing(f => !f);
        }, 2000);
    } else {
        setIsFlashing(false);
    }
    
    return () => {
        if (interval) clearInterval(interval);
    };
  }, [messages]);
`;

code = code.replace("const messagesEndRef = useRef<HTMLDivElement>(null);", "const messagesEndRef = useRef<HTMLDivElement>(null);\n" + soundLogic);

code = code.replace(
    'className={`fixed bottom-4 right-4 p-4 rounded-full shadow-2xl transition-all ${config.online ? \'bg-indigo-600 text-white hover:bg-indigo-700\' : \'bg-slate-500 text-white\'}`}',
    'className={`fixed bottom-4 right-4 p-4 rounded-full shadow-2xl transition-all ${isFlashing ? \'bg-rose-600 text-white animate-bounce ring-4 ring-rose-400\' : config.online ? \'bg-indigo-600 text-white hover:bg-indigo-700\' : \'bg-slate-500 text-white\'}`}'
);

fs.writeFileSync('components/LiveChatWidget.tsx', code);

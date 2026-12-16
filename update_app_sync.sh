sed -i '/const \[showClientIntake, setShowClientIntake\] = useState(false);/a \
  const [showHudHcs, setShowHudHcs] = useState(false);\
  const [showSamGov, setShowSamGov] = useState(false);\
' App.tsx

sed -i '/case '\''toggleClientIntake'\'': setShowClientIntake(true); break;/a \
      case '\''toggleHudHcs'\'': setShowHudHcs(true); break;\
      case '\''toggleSamGov'\'': setShowSamGov(true); break;\
' App.tsx

sed -i '/import { ClientIntakeWizard } from '\''\.\/components\/ClientIntakeWizard'\'';/a \
import { HudHcsSync } from '\''./components/HudHcsSync'\'';\
import { SamGovSync } from '\''./components/SamGovSync'\'';\
' App.tsx

sed -i '/{showClientIntake && (/i \
        {showHudHcs && (\
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1001] flex items-center justify-center p-4 animate-fade-in-fast">\
                <HudHcsSync onClose={() => setShowHudHcs(false)} />\
            </div>\
        )}\
        {showSamGov && (\
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1001] flex items-center justify-center p-4 animate-fade-in-fast">\
                <SamGovSync onClose={() => setShowSamGov(false)} />\
            </div>\
        )}\
' App.tsx

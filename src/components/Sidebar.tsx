import { Link, useLocation } from 'react-router-dom';
import { Home, FileText, CheckCircle, Settings, LogOut, Users, Paperclip } from 'lucide-react';
import { cn } from '../lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Client Intake', href: '/intake', icon: FileText },
  { name: 'Certifications', href: '/certifications', icon: CheckCircle },
  { name: 'Clients', href: '/clients', icon: Users },
  { name: 'Attached Documents', href: '/attached', icon: Paperclip },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <div className="flex flex-col w-64 bg-slate-900 border-r border-slate-800 h-screen overflow-y-auto">
      <div className="flex items-center h-16 px-6 bg-slate-950/50">
        <span className="text-xl font-bold tracking-tight text-white">AMPCAP CMS</span>
      </div>
      <div className="flex flex-col flex-1 py-4">
        <nav className="flex-1 px-3 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  isActive
                    ? 'bg-blue-600/10 text-blue-500'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200',
                  'group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors'
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? 'text-blue-500' : 'text-slate-500 group-hover:text-slate-300',
                    'flex-shrink-0 -ml-1 mr-3 h-5 w-5 transition-colors'
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="flex-shrink-0 flex border-t border-slate-800 p-4">
        <a href="#" className="flex-shrink-0 w-full group block">
          <div className="flex items-center">
            <div>
              <div className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-slate-800 text-slate-300 font-medium text-sm">
                AD
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-slate-200 group-hover:text-white">Admin User</p>
              <p className="text-xs font-medium text-slate-500 group-hover:text-slate-400">View profile</p>
            </div>
          </div>
        </a>
      </div>
    </div>
  );
}

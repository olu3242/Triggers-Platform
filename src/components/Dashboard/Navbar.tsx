import { useAuth } from '../../contexts/AuthContext';
import { LogOut, LayoutDashboard, Network, BookOpen, Users, Activity, MapPin, DollarSign, Vote, Shield, Mail, Crown, Globe2 } from 'lucide-react';
import { LanguageSwitcher } from '../shared/LanguageSwitcher';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const { user, signOut, isAdmin, isSuperAdmin } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'community', label: 'Community', icon: Globe2 },
    { id: 'invites', label: 'My Invites', icon: Mail },
    { id: 'map', label: 'Global Map', icon: MapPin },
    { id: 'funding', label: 'Funding', icon: DollarSign },
    { id: 'governance', label: 'Governance', icon: Vote },
    { id: 'knowledge', label: 'Knowledge', icon: BookOpen },
    { id: 'network', label: 'Network', icon: Network },
    { id: 'referrals', label: 'Referrals', icon: Users },
    { id: 'activity', label: 'Activity', icon: Activity },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin', icon: Shield });
  }

  return (
    <nav className="bg-charcoal border-b border-steel">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <div className="flex items-center cursor-pointer" onClick={() => onNavigate('dashboard')}>
              <img src="/image.png" alt="TRIGGERS" className="h-12" />
            </div>

            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded transition-colors font-barlow ${
                      currentView === item.id
                        ? 'bg-steel text-fire'
                        : 'text-dim hover:text-bone hover:bg-steel/50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <LanguageSwitcher />
            <div className="flex items-center gap-2">
              <span className="text-sm text-mist font-mono">{user?.email}</span>
              {isSuperAdmin && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold rounded">
                  <Crown className="w-3 h-3" />
                  SUPER ADMIN
                </span>
              )}
              {isAdmin && !isSuperAdmin && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-600 text-white text-xs font-bold rounded">
                  <Shield className="w-3 h-3" />
                  ADMIN
                </span>
              )}
            </div>
            <button
              onClick={() => signOut()}
              className="flex items-center space-x-2 px-4 py-2 text-dim hover:text-bone hover:bg-steel transition-colors font-barlow"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

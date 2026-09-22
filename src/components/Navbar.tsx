import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { User, UserRole, Wallet as WalletType } from '../types';
import { GraduationCap, Building2, Megaphone, ShieldCheck, LogIn, LogOut, LayoutDashboard, Wallet as WalletIcon } from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  wallet?: WalletType | null;
  onOpenLogin: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentUser, wallet, onOpenLogin, onSignOut }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const roleLabels: Record<UserRole, { title: string; icon: any }> = {
    student: { title: 'Student', icon: GraduationCap },
    institute_admin: { title: 'Institute Admin', icon: Building2 },
    brand_manager: { title: 'Brand Manager', icon: Megaphone },
    super_admin: { title: 'Ops Super Admin', icon: ShieldCheck },
  };

  const RoleIcon = currentUser ? roleLabels[currentUser.role].icon : GraduationCap;
  const isHome = location.pathname === '/' || location.pathname === '/login';
  const isDashboard = location.pathname === '/dashboard';
  const isPayments = location.pathname === '/payments';

  const balance = wallet ? wallet.availableBalance : 0;

  return (
    <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <button onClick={() => navigate('/')} className="flex items-center gap-3 text-left group">
          <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-slate-950 text-xl tracking-tighter shadow-md shadow-emerald-500/20 group-hover:bg-emerald-400 transition-all">
            CC
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg text-white tracking-tight">CampusCash</span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">Educational Fintech & Creator Ecosystem</p>
          </div>
        </button>

        {/* Navigation Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => navigate('/')}
            className={`text-xs font-semibold transition-all px-3 py-1.5 rounded-lg ${
              isHome ? 'text-white bg-slate-900 border border-slate-800' : 'text-slate-400 hover:text-white'
            }`}
          >
            Explore Courses
          </button>

          {currentUser ? (
            <div className="flex items-center gap-2.5 sm:gap-3 border-l border-slate-800 pl-3 sm:pl-4">
              {/* Global Wallet Link in Nav Bar */}
              <button
                onClick={() => navigate('/payments')}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 border transition-all ${
                  isPayments
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-extrabold'
                    : 'bg-slate-900 text-emerald-400 border-emerald-900/60 hover:border-emerald-500'
                }`}
              >
                <WalletIcon className="w-3.5 h-3.5" />
                <span>Wallet & Payments</span>
              </button>

              <button
                onClick={() => navigate('/dashboard')}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 border transition-all ${
                  isDashboard
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                    : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-slate-700'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> My Portal
              </button>

              <div className="hidden md:flex flex-col items-end text-right">
                <span className="text-xs font-semibold text-white">{currentUser.fullName}</span>
                <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                  <RoleIcon className="w-3 h-3" /> {roleLabels[currentUser.role].title}
                </span>
              </div>

              {/* Confirmed Sign Out Trigger */}
              <button
                onClick={onSignOut}
                className="text-xs text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-all flex items-center gap-1"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline text-[11px] font-medium">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
            >
              <LogIn className="w-4 h-4" /> Portal Sign In / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

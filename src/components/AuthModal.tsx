import React, { useState } from 'react';
import { UserRole } from '../types';
import { GraduationCap, Building2, Megaphone, ShieldCheck, LogIn, X, Check, UserPlus, KeyRound, ArrowRight } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRoleLogin: (role: UserRole) => void;
  onSignUpSubmit?: (data: { fullName: string; email: string; phone: string; city: string; role: UserRole }) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSelectRoleLogin, onSignUpSubmit }) => {
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'forgot_password'>('signin');
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');

  // Credentials fields
  const [loginIdentifier, setLoginIdentifier] = useState<string>('student@campuscash.in');
  const [password, setPassword] = useState<string>('••••••••');

  // Sign up fields
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [city, setCity] = useState<string>('Kanpur');

  // Forgot password fields
  const [resetContact, setResetContact] = useState<string>('');
  const [forgotSent, setForgotSent] = useState<boolean>(false);

  if (!isOpen) return null;

  const roleOptions: Array<{ id: UserRole; title: string; desc: string; demoUser: string }> = [
    {
      id: 'student',
      title: 'Student Portal (Student & Creator Access)',
      desc: 'Discover courses, track applications, claim student savings & earn from creator briefs.',
      demoUser: 'Rohan Sharma (Class of 2026)',
    },
    {
      id: 'institute_admin',
      title: 'Institute Admin Portal (Course & Admission Audit)',
      desc: 'Manage admission lead queues, verify student fee receipts & approve course savings.',
      demoUser: 'Dr. Vikas Verma (Kanpur Institute of Pharmacy)',
    },
    {
      id: 'brand_manager',
      title: 'Brand Manager Portal (Marketing & Creator Rewards)',
      desc: 'Deploy UGC campaign briefs, review student creator posts & approve reward payouts.',
      demoUser: 'Priya Mehta (Chai Point Regional)',
    },
    {
      id: 'super_admin',
      title: 'Ops Super Admin Portal (Platform Management)',
      desc: 'Audit benefit claims, approve verified student wallet withdrawals & manage institution portals.',
      demoUser: 'Ankit Kumar (CampusCash HQ)',
    },
  ];

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectRoleLogin(selectedRole);
  };

  const handleSignUpFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone) return;
    if (onSignUpSubmit) {
      onSignUpSubmit({ fullName, email, phone, city, role: selectedRole });
    } else {
      onSelectRoleLogin(selectedRole);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotSent(true);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 relative shadow-2xl space-y-5">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div>
          <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
            Institutional Identity & Portal Auth
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-2">
            {authTab === 'signin' && 'Sign In'}
            {authTab === 'signup' && 'Create Account'}
            {authTab === 'forgot_password' && 'Password Recovery'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            {authTab === 'signin' && 'Enter your credentials and select your role context to access your portal.'}
            {authTab === 'signup' && 'Register your student profile to claim course fee waivers and campaign perks.'}
            {authTab === 'forgot_password' && 'Enter your registered email or phone to receive reset instructions.'}
          </p>
        </div>

        {/* VIEW 1: SIGN IN VIEW */}
        {authTab === 'signin' && (
          <form onSubmit={handleSignInSubmit} className="space-y-4">
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Email or Phone Number</label>
                <input
                  type="text"
                  placeholder="student@campuscash.in"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 outline-none focus:border-emerald-500 font-sans"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-semibold">
                  Role Context
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl p-2.5 outline-none focus:border-emerald-500 font-semibold"
                >
                  {roleOptions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Role Summary Preview */}
              {(() => {
                const currentOption = roleOptions.find((r) => r.id === selectedRole);
                return (
                  <div className="bg-slate-950 p-3 rounded-xl border border-emerald-900/60 text-xs space-y-1">
                    <div className="flex items-center justify-between text-emerald-400 font-bold">
                      <span>{currentOption?.title}</span>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 block">
                      Account: {currentOption?.demoUser}
                    </span>
                  </div>
                );
              })()}
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
            >
              <LogIn className="w-4 h-4" /> Sign In & Access Portal
            </button>

            {/* Secondary Actions Positioned Below Main Form */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 gap-2">
              <button
                type="button"
                onClick={() => setAuthTab('forgot_password')}
                className="hover:text-emerald-400 transition-all font-medium text-[11px]"
              >
                Forgot Password?
              </button>

              <button
                type="button"
                onClick={() => setAuthTab('signup')}
                className="hover:text-emerald-400 transition-all font-semibold text-slate-200 text-[11px]"
              >
                Don't have an account? <span className="text-emerald-400 underline">Create Account</span>
              </button>
            </div>
          </form>
        )}

        {/* VIEW 2: SIGN UP VIEW */}
        {authTab === 'signup' && (
          <form onSubmit={handleSignUpFormSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="text-slate-300 block mb-1 font-semibold uppercase tracking-wider font-mono text-[11px]">
                Role Context
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl p-2.5 outline-none focus:border-emerald-500 font-semibold"
              >
                {roleOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-300 block mb-1 font-medium">Full Name</label>
              <input
                type="text"
                placeholder="e.g. Rohan Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Phone Number</label>
                <input
                  type="text"
                  placeholder="+91 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded-xl p-2.5 outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">City (Profile Data)</label>
                <input
                  type="text"
                  placeholder="e.g. Kanpur"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-slate-300 block mb-1 font-medium">Email Address (Optional)</label>
              <input
                type="email"
                placeholder="student@campuscash.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 pt-2"
            >
              <UserPlus className="w-4 h-4" /> Create Account & Register
            </button>

            {/* Secondary Action Positioned Below */}
            <div className="pt-3 border-t border-slate-800 text-center text-xs text-slate-400">
              <button
                type="button"
                onClick={() => setAuthTab('signin')}
                className="hover:text-emerald-400 transition-all font-medium"
              >
                Already have an account? <span className="text-emerald-400 font-bold underline">Sign In</span>
              </button>
            </div>
          </form>
        )}

        {/* VIEW 3: FORGOT PASSWORD VIEW */}
        {authTab === 'forgot_password' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4 text-xs">
            {forgotSent ? (
              <div className="bg-slate-950 border border-emerald-900 p-4 rounded-xl text-emerald-300 text-center space-y-2">
                <Check className="w-6 h-6 text-emerald-400 mx-auto" />
                <h4 className="font-bold text-white">Reset Link Sent</h4>
                <p className="text-[11px] text-slate-400">
                  Instructions to reset your password have been sent to <strong className="text-white">{resetContact}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => { setAuthTab('signin'); setForgotSent(false); }}
                  className="mt-2 text-xs font-bold text-emerald-400 underline"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <>
                <p className="text-slate-400 leading-relaxed">
                  Enter your registered phone number or email address. We will send a secure password recovery link.
                </p>

                <div>
                  <label className="text-slate-300 block mb-1 font-semibold">Email or Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 9876543210 or student@campuscash.in"
                    value={resetContact}
                    onChange={(e) => setResetContact(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-3 outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                >
                  <KeyRound className="w-4 h-4" /> Send Reset Instructions
                </button>

                {/* Secondary Action Positioned Below */}
                <div className="pt-3 border-t border-slate-800 text-center text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => setAuthTab('signin')}
                    className="hover:text-emerald-400 transition-all font-medium"
                  >
                    Remember your password? <span className="text-emerald-400 font-bold underline">Sign In</span>
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
};


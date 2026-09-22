import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Routes, Route, Navigate } from 'react-router-dom';
import { User, UserRole, Course, Wallet } from './types';
import { api } from './api';
import { Navbar } from './components/Navbar';
import { PublicHome } from './components/PublicHome';
import { AuthModal } from './components/AuthModal';
import { SignOutModal } from './components/SignOutModal';
import { StudentDashboard } from './components/StudentDashboard';
import { InstitutePortal } from './components/InstitutePortal';
import { BrandPortal } from './components/BrandPortal';
import { SuperAdminPortal } from './components/SuperAdminPortal';
import { PaymentsPage } from './components/PaymentsPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ComplianceModal, ComplianceTab } from './components/ComplianceModal';
import { Tag, Sparkles, Gift } from 'lucide-react';

export function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState<boolean>(false);
  const [complianceTab, setComplianceTab] = useState<ComplianceTab | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchWallet(currentUser.id);
    } else {
      setWallet(null);
    }
  }, [currentUser?.id]);

  // Sync auth modal visibility with route path `/login`
  useEffect(() => {
    if (location.pathname === '/login') {
      setIsAuthModalOpen(true);
    } else {
      setIsAuthModalOpen(false);
    }
  }, [location.pathname]);

  const fetchCurrentUser = async () => {
    try {
      setLoading(true);
      const user = await api.getMe();
      setCurrentUser(user);
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch user:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWallet = async (userId: string) => {
    try {
      const data = await api.getWallet(userId);
      setWallet(data.wallet);
    } catch (err) {
      console.error('Error fetching wallet balance:', err);
    }
  };

  const handleRoleLogin = async (role: UserRole) => {
    try {
      setLoading(true);
      await api.switchPersona(role);
      const user = await api.getMe();
      setCurrentUser(user);
      setIsAuthModalOpen(false);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpSubmit = async (data: { fullName: string; email: string; phone: string; city: string; role: UserRole }) => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const parsed = await res.json();
      if (!res.ok) throw new Error(parsed.error || 'Registration failed');

      setCurrentUser(parsed.user);
      setIsAuthModalOpen(false);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerSignOut = () => {
    setIsSignOutModalOpen(true);
  };

  const handleConfirmSignOut = async () => {
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
    } catch (err) {
      console.error('Signout request failed:', err);
    }
    setCurrentUser(null);
    setWallet(null);
    setIsSignOutModalOpen(false);
    setIsAuthModalOpen(false);
    navigate('/', { replace: true });
  };

  const handleOpenLogin = () => {
    navigate('/login');
  };

  const handleCloseAuthModal = () => {
    setIsAuthModalOpen(false);
    if (location.pathname === '/login') {
      navigate('/');
    }
  };

  const handleApplyCourseClick = (course: Course) => {
    if (!currentUser) {
      navigate('/login');
    } else {
      navigate('/dashboard');
    }
  };

  if (loading && !currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-semibold text-slate-400 font-mono">Loading CampusCash Platform...</span>
        </div>
      </div>
    );
  }

  const role = currentUser?.role;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-emerald-500 selection:text-slate-950">
      <Navbar
        currentUser={currentUser}
        wallet={wallet}
        onOpenLogin={handleOpenLogin}
        onSignOut={handleTriggerSignOut}
      />

      <main className="flex-1">
        {error && (
          <div className="max-w-7xl mx-auto px-4 mt-4">
            <div className="bg-red-950/80 border border-red-500 text-red-200 p-4 rounded-lg text-xs flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="underline hover:text-white">Dismiss</button>
            </div>
          </div>
        )}

        <Routes>
          <Route
            path="/"
            element={
              <PublicHome
                onOpenLogin={handleOpenLogin}
                onApplyCourseClick={handleApplyCourseClick}
              />
            }
          />
          <Route
            path="/login"
            element={
              <PublicHome
                onOpenLogin={handleOpenLogin}
                onApplyCourseClick={handleApplyCourseClick}
              />
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <>
                  {role === 'student' && <StudentDashboard currentUser={currentUser!} />}
                  {role === 'institute_admin' && <InstitutePortal currentUser={currentUser!} />}
                  {role === 'brand_manager' && <BrandPortal currentUser={currentUser!} />}
                  {role === 'super_admin' && <SuperAdminPortal currentUser={currentUser!} />}
                </>
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <PaymentsPage currentUser={currentUser!} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wallet"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <Navigate to="/payments" replace />
              </ProtectedRoute>
            }
          />
          {/* Role-Based Interception Routes */}
          <Route
            path="/institute-admin/*"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={['institute_admin', 'super_admin']}>
                <InstitutePortal currentUser={currentUser!} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/brand-manager/*"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={['brand_manager', 'super_admin']}>
                <BrandPortal currentUser={currentUser!} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/*"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={['student', 'super_admin']}>
                <StudentDashboard currentUser={currentUser!} />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={handleCloseAuthModal}
        onSelectRoleLogin={handleRoleLogin}
        onSignUpSubmit={handleSignUpSubmit}
      />

      <SignOutModal
        isOpen={isSignOutModalOpen}
        onClose={() => setIsSignOutModalOpen(false)}
        onConfirmSignOut={handleConfirmSignOut}
      />

      <ComplianceModal
        isOpen={complianceTab !== null}
        activeTab={complianceTab}
        onClose={() => setComplianceTab(null)}
      />

      {/* Streamlined Student Discounts & Standard Required Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-10 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 pb-8 border-b border-slate-900">
            {/* Brand Column */}
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-emerald-500 flex items-center justify-center text-xs font-black text-slate-950">CC</div>
                <span className="font-bold text-white text-sm">CampusCash Student Savings Pass</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed max-w-md">
                Empowering students with instant course fee waiver benefits, guaranteed admission savings, exclusive regional brand partner discounts, and creator campaign payouts.
              </p>
            </div>

            {/* Promotional Highlights */}
            <div className="space-y-2">
              <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] font-mono block">Student Savings Perks</span>
              <ul className="space-y-1.5 text-slate-400">
                <li className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5 text-emerald-400" /> Admission Fee Waivers</li>
                <li className="flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-emerald-400" /> Partner Brand Discounts</li>
                <li className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-emerald-400" /> UGC Creator Cash Rewards</li>
              </ul>
            </div>

            {/* Direct Platform Links */}
            <div className="space-y-2">
              <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] font-mono block">Quick Navigation</span>
              <ul className="space-y-1.5 text-slate-400">
                <li><button onClick={() => navigate('/')} className="hover:text-emerald-400 transition-all">Explore Courses</button></li>
                {currentUser ? (
                  <>
                    <li><button onClick={() => navigate('/dashboard')} className="hover:text-emerald-400 transition-all">My Portal</button></li>
                    <li><button onClick={() => navigate('/payments')} className="hover:text-emerald-400 transition-all">Wallet & Payments</button></li>
                  </>
                ) : (
                  <>
                    <li><button onClick={handleOpenLogin} className="hover:text-emerald-400 transition-all">Portal Sign In</button></li>
                    <li><button onClick={handleOpenLogin} className="hover:text-emerald-400 transition-all">Student Sign Up</button></li>
                  </>
                )}
              </ul>
            </div>
          </div>

          {/* Standard Required Compliance Links & Copyright */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-slate-400 text-[11px]">
            <p>© 2026 CampusCash Student Network. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-3.5 text-slate-400">
              <button onClick={() => setComplianceTab('terms')} className="hover:text-emerald-400 transition-all">Terms</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('privacy')} className="hover:text-emerald-400 transition-all">Privacy</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('security')} className="hover:text-emerald-400 transition-all">Security</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('status')} className="hover:text-emerald-400 transition-all">Status</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('community')} className="hover:text-emerald-400 transition-all">Community</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('docs')} className="hover:text-emerald-400 transition-all">Docs</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('contact')} className="hover:text-emerald-400 transition-all">Contact</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('cookies')} className="hover:text-emerald-400 transition-all">Manage cookies</button>
              <span>•</span>
              <button onClick={() => setComplianceTab('do_not_share')} className="hover:text-emerald-400 transition-all">Do not share my personal information</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

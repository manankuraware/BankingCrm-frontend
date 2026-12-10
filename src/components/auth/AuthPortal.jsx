import React, { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Landmark,
  ShieldCheck,
  User,
  Users,
  Layers,
  ArrowRight,
  Lock,
  AlertCircle,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { MASTER_CREDENTIALS, ROLES } from '../../store';
import {
  clearAuthError,
  loginWithCredentials,
} from '../../store/slices/authSlice';
import { registerAccount } from '../../store/slices/crmSlice';
import { SpotlightCard, ShimmerButton } from '../aceternity/Primitives';
import { cn } from '../../lib/utils';

const ROLE_CARDS = [
  {
    id: ROLES.CUSTOMER,
    title: 'Customer Portal',
    desc: 'Submit loan inquiries & track live milestone progress',
    icon: User,
    badge: 'Tier 1',
  },
  {
    id: ROLES.GENERAL_RM,
    title: 'General RM',
    desc: 'Customer 360°, AI prediction & smart fallback pitching',
    icon: Users,
    badge: 'Tier 2',
  },
  {
    id: ROLES.VERTICAL_RM,
    title: 'Vertical RM',
    desc: 'Departmental Kanban underwriting & compliance audit',
    icon: Layers,
    badge: 'Tier 3',
  },
  {
    id: ROLES.BRANCH_MANAGER,
    title: 'Branch Manager',
    desc: 'Super-admin observability, lead engine & dynamic verticals',
    icon: ShieldCheck,
    badge: 'Tier 4',
  },
];

export function AuthPortal() {
  const dispatch = useDispatch();
  const authError = useSelector((state) => state.auth.authError);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [selectedRole, setSelectedRole] = useState(ROLES.BRANCH_MANAGER);
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const identifierInputRef = useRef(null);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    dispatch(clearAuthError());
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'login') {
      dispatch(
        loginWithCredentials({
          identifier,
          password,
          role: selectedRole,
        })
      );
    } else {
      dispatch(
        registerAccount({
          fullName,
          email,
          password,
          role: selectedRole,
        })
      );
    }
  };

  const fillMasterCredentials = () => {
    setMode('login');
    setIdentifier(MASTER_CREDENTIALS.name);
    setPassword(MASTER_CREDENTIALS.password);
    dispatch(clearAuthError());
  };

  const selectTierCard = (roleId) => {
    setSelectedRole(roleId);
    dispatch(clearAuthError());
    identifierInputRef.current?.focus();
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-600 to-amber-600 text-white shadow-md shadow-orange-600/25">
            <Landmark className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Banking CRM
            </h1>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Login / Register Form */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-5"
        >
          <SpotlightCard className="p-6 sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {mode === 'login' ? 'Sign in to Portal' : 'Create Account'}
                </h2>
                <p className="text-xs text-slate-500">
                  Authenticated access across branch hierarchy
                </p>
              </div>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={cn(
                    'rounded-md px-2.5 py-1 transition',
                    mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  )}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={cn(
                    'rounded-md px-2.5 py-1 transition',
                    mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  )}
                >
                  Register
                </button>
              </div>
            </div>

            {mode === 'login' && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-orange-200/80 bg-orange-50/70 px-3 py-2.5 text-xs text-orange-950">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 shrink-0 text-orange-600" />
                  <span>
                    Master Login: Name <strong className="font-mono">admin</strong> • Password{' '}
                    <strong className="font-mono">admin</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={fillMasterCredentials}
                  className="shrink-0 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-orange-700 shadow-2xs ring-1 ring-orange-200 transition hover:bg-orange-600 hover:text-white"
                >
                  Fill
                </button>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {mode === 'register' ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (authError) dispatch(clearAuthError());
                      }}
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (authError) dispatch(clearAuthError());
                      }}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Name / Username
                  </label>
                  <div className="relative">
                    <User className="absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                    <input
                      ref={identifierInputRef}
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (authError) dispatch(clearAuthError());
                      }}
                      placeholder="admin"
                      autoComplete="username"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (authError) dispatch(clearAuthError());
                    }}
                    placeholder="admin"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Target Portal Tier
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                >
                  {ROLE_CARDS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.badge}: {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <ShimmerButton type="submit" className="w-full py-2.5">
                <span>
                  {mode === 'login' ? 'Sign In & Enter Workspace' : 'Create Account & Enter'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </ShimmerButton>
            </form>
          </SpotlightCard>
        </motion.div>

        {/* Right: 4-Tier Portal Selection */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="flex flex-col justify-between gap-4 lg:col-span-7"
        >
          <SpotlightCard className="p-6">
            <div className="mb-4">
              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                4-TIER PORTAL SELECTOR
              </span>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                Choose Target Hierarchy Tier
              </h2>
              <p className="text-xs text-slate-500">
                Customer Portal is exclusive to Customers; upper staff tiers can view
                lower staff dashboards (General RM → Vertical RM → Branch Manager). Master:{' '}
                <span className="font-mono font-semibold text-slate-700">admin</span> /{' '}
                <span className="font-mono font-semibold text-slate-700">admin</span>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                const isSelected = selectedRole === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => selectTierCard(card.id)}
                    className={cn(
                      'group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all',
                      isSelected
                        ? 'border-orange-500 bg-orange-50/70 shadow-sm ring-2 ring-orange-500/15'
                        : 'border-slate-200 bg-slate-50/60 hover:border-orange-300 hover:bg-white hover:shadow-md'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-xl transition',
                          isSelected
                            ? 'bg-orange-600 text-white'
                            : 'bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                        {card.badge}
                      </span>
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-bold text-slate-900">{card.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {card.desc}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-orange-600">
                      {isSelected ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Selected for sign-in</span>
                        </>
                      ) : (
                        <>
                          <span>Select tier</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </SpotlightCard>
        </motion.div>
      </div>
    </div>
  );
}

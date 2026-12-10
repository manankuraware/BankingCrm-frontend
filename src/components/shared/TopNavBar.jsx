import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Landmark,
  Bell,
  LogOut,
  User,
  Users,
  Layers,
  ShieldCheck,
  Radio,
} from 'lucide-react';
import { ROLES, canAccessRole } from '../../store';
import { logout, setActiveRole } from '../../store/slices/authSlice';
import { cn, formatTime } from '../../lib/utils';

const ROLE_OPTIONS = [
  {
    id: ROLES.CUSTOMER,
    label: 'Customer Portal',
    short: 'Customer',
    icon: User,
  },
  {
    id: ROLES.GENERAL_RM,
    label: 'General RM',
    short: 'General RM',
    icon: Users,
  },
  {
    id: ROLES.VERTICAL_RM,
    label: 'Vertical RM',
    short: 'Vertical RM',
    icon: Layers,
  },
  {
    id: ROLES.BRANCH_MANAGER,
    label: 'Branch Manager',
    short: 'Manager',
    icon: ShieldCheck,
  },
];

export function TopNavBar() {
  const dispatch = useDispatch();
  const {
    userRole,
    activeRole,
    currentUser,
    activeCustomerId,
    activeGeneralRmId,
    activeVerticalRmId,
  } = useSelector((state) => state.auth);
  const { auditLogs, customers, staff } = useSelector((state) => state.crm);

  const visibleRoleOptions = ROLE_OPTIONS.filter((role) =>
    canAccessRole(userRole, role.id)
  );

  const [showAlerts, setShowAlerts] = useState(false);

  const currentActorName =
    activeRole === ROLES.CUSTOMER
      ? customers.find((c) => c.id === activeCustomerId)?.name || 'Customer'
      : activeRole === ROLES.GENERAL_RM
      ? staff.find((s) => s.id === activeGeneralRmId)?.name || 'General RM'
      : activeRole === ROLES.VERTICAL_RM
      ? staff.find((s) => s.id === activeVerticalRmId)?.name || 'Vertical RM'
      : staff.find((s) => s.role === ROLES.BRANCH_MANAGER)?.name || 'Branch Manager';

  const displayUserLabel = currentUser?.isMasterAdmin
    ? `${currentUser.name} (${currentActorName})`
    : currentUser?.name || currentActorName;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-600 to-amber-600 text-white shadow-sm shadow-orange-600/25">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Banking CRM
            </span>
          </div>
        </div>

        {/* 4-Tier Role Switcher */}
        <nav
          aria-label="4-Tier Portal Switcher"
          className="order-3 flex w-full items-center justify-center gap-1 overflow-x-auto rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 lg:order-2 lg:w-auto"
        >
          {visibleRoleOptions.map((role) => {
            const Icon = role.icon;
            const isActive = activeRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => dispatch(setActiveRole(role.id))}
                className={cn(
                  'flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                  isActive
                    ? 'bg-white text-orange-700 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{role.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="order-2 flex items-center gap-2 lg:order-3">
          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAlerts((s) => !s)}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Live Audit & Sync Feed"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-orange-600" />
            </button>

            {showAlerts && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Radio className="h-3.5 w-3.5 text-emerald-600" />
                    Recent Live Events
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAlerts(false)}
                    className="text-xs text-slate-400 hover:text-slate-700"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                  {auditLogs.slice(0, 6).map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span>{log.action.replace(/_/g, ' ')}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {formatTime(log.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-600">{log.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Active User Badge */}
          <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 sm:flex">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-600 text-[11px] font-bold uppercase text-white">
              {displayUserLabel.charAt(0)}
            </div>
            <span className="max-w-[145px] truncate text-xs font-semibold text-slate-700">
              {displayUserLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => dispatch(logout())}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}

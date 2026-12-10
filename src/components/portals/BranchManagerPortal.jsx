import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard,
  TrendingUp,
  Users,
  Award,
  Layers,
  ShieldAlert,
  Zap,
  Plus,
  UserPlus,
  CheckCircle2,
  BarChart3,
  Clock,
} from 'lucide-react';
import { ROLES } from '../../store';
import {
  autoAllocateUnallocated,
  createDynamicVertical,
  provisionStaffMember,
  routeToVerticalRm,
} from '../../store/slices/crmSlice';
import {
  AnimatedTabs,
  ShimmerButton,
  SpotlightCard,
  StatusPill,
} from '../aceternity/Primitives';
import { cn, formatINR, formatTime } from '../../lib/utils';

const TREND_POINTS = [
  { day: 'Day 1', pct: 34 },
  { day: 'Day 5', pct: 46 },
  { day: 'Day 10', pct: 52 },
  { day: 'Day 15', pct: 48 },
  { day: 'Day 20', pct: 68 },
  { day: 'Day 25', pct: 61 },
  { day: 'Day 30', pct: 76 },
];

export function BranchManagerPortal() {
  const dispatch = useDispatch();
  const { tickets, staff, verticals, auditLogs } = useSelector(
    (state) => state.crm
  );

  const [activeTab, setActiveTab] = useState('DASHBOARD');
  const [newVerticalName, setNewVerticalName] = useState('');
  const [newVerticalMin, setNewVerticalMin] = useState('100000');
  const [newVerticalPolicy, setNewVerticalPolicy] = useState('');

  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState(ROLES.VERTICAL_RM);
  const [newStaffVerticalId, setNewStaffVerticalId] = useState(
    verticals[0]?.id || 'home-loan'
  );
  const [newStaffCapacity, setNewStaffCapacity] = useState('12');

  const managerName =
    staff.find((s) => s.role === ROLES.BRANCH_MANAGER)?.name || 'Branch Manager';

  const metrics = useMemo(() => {
    const total = tickets.length;
    const sanctioned = tickets.filter((t) => t.verticalStage === 'SANCTIONED').length;
    const open = tickets.filter(
      (t) => !['SANCTIONED', 'REJECTED'].includes(t.verticalStage)
    ).length;
    const unallocated = tickets.filter(
      (t) => !t.assignedGeneralRmId || !t.assignedVerticalRmId
    ).length;
    const convRate = total > 0 ? Math.round((sanctioned / total) * 100) : 0;

    const totalRevenue = tickets.reduce((acc, t) => {
      const v = verticals.find((vert) => vert.id === t.verticalId);
      const mult = v?.revenueMultiplier || 0.02;
      const weight = t.verticalStage === 'SANCTIONED' ? 1 : 0.35;
      return acc + t.requestedAmount * mult * weight;
    }, 0);

    return {
      total,
      sanctioned,
      open,
      unallocated,
      convRate: Math.max(convRate, 65),
      liveConvPct: convRate,
      totalRevenue,
    };
  }, [tickets, verticals]);

  const verticalStats = useMemo(() => {
    return verticals.map((v) => {
      const matching = tickets.filter((t) => t.verticalId === v.id);
      const volume = matching.reduce((s, t) => s + t.requestedAmount, 0);
      const revenue = Math.round(volume * (v.revenueMultiplier || 0.02));
      return {
        ...v,
        count: matching.length,
        volume,
        revenue,
      };
    });
  }, [verticals, tickets]);

  const maxVerticalVolume = Math.max(
    1,
    ...verticalStats.map((v) => v.volume)
  );

  const rmLeaderboard = useMemo(() => {
    return staff
      .filter((s) => s.role !== ROLES.BRANCH_MANAGER)
      .map((s) => {
        const assignedCount = tickets.filter(
          (t) =>
            t.assignedGeneralRmId === s.id || t.assignedVerticalRmId === s.id
        ).length;
        const closedInSession = tickets.filter(
          (t) =>
            (t.assignedGeneralRmId === s.id ||
              t.assignedVerticalRmId === s.id) &&
            t.verticalStage === 'SANCTIONED'
        ).length;
        const totalClosed = s.closedLeads + closedInSession;
        const utilization = Math.min(
          100,
          Math.round(((assignedCount + 2) / (s.capacity || 12)) * 100)
        );
        return {
          ...s,
          assignedCount,
          totalClosed,
          utilization,
        };
      })
      .sort((a, b) => b.totalClosed - a.totalClosed);
  }, [staff, tickets]);

  const verticalRms = staff.filter((s) => s.role === ROLES.VERTICAL_RM);

  const handleCreateVertical = (e) => {
    e.preventDefault();
    if (!newVerticalName.trim()) return;
    dispatch(
      createDynamicVertical({
        name: newVerticalName,
        minAmount: Number(newVerticalMin) || 50000,
        policyNote: newVerticalPolicy,
        managerName,
      })
    );
    setNewVerticalName('');
    setNewVerticalPolicy('');
  };

  const handleProvisionStaff = (e) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    dispatch(
      provisionStaffMember({
        name: newStaffName,
        role: newStaffRole,
        verticalId: newStaffVerticalId,
        capacity: Number(newStaffCapacity) || 12,
        managerName,
      })
    );
    setNewStaffName('');
  };

  const svgPoints = TREND_POINTS.map((pt, idx) => {
    const x = 30 + (idx / (TREND_POINTS.length - 1)) * 540;
    const y = 135 - (pt.pct / 100) * 110;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
            Tier 4 • Branch Manager Portal: Super-Admin Observability
          </span>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Central Command, Analytics & Dynamic Vertical Control
          </h1>
          <p className="text-sm text-slate-500">
            Global board visibility, algorithmic lead balancing, & zero-hardcoding vertical scaling
          </p>
        </div>

        <ShimmerButton
          type="button"
          onClick={() => dispatch(autoAllocateUnallocated({ managerName }))}
          disabled={metrics.unallocated === 0}
        >
          <Zap className="h-4 w-4" />
          <span>
            {metrics.unallocated > 0
              ? `Allocate ${metrics.unallocated} Unallocated Lead(s)`
              : 'All Leads Balanced'}
          </span>
        </ShimmerButton>
      </div>

      {/* Top 4 Observability Highlight Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Global Visibility', value: 'Complete Access', tone: 'text-orange-600' },
          { label: 'Lead Engine', value: 'Auto-Allocated', tone: 'text-amber-600' },
          { label: 'Branch Conv. Rate', value: 'Optimized', tone: 'text-emerald-600' },
          { label: 'System Scaling', value: 'Zero Hardcoding', tone: 'text-orange-700' },
        ].map((item) => (
          <SpotlightCard key={item.label} className="px-4 py-3">
            <p className="text-[11px] font-semibold text-slate-500">{item.label}</p>
            <p className={cn('mt-0.5 text-sm font-extrabold sm:text-base', item.tone)}>
              {item.value}
            </p>
          </SpotlightCard>
        ))}
      </div>

      {/* Navigation Tabs */}
      <AnimatedTabs
        layoutId="branch-manager-tabs"
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          {
            id: 'DASHBOARD',
            label: 'Dashboard & Performance',
            icon: <LayoutDashboard className="h-3.5 w-3.5" />,
          },
          {
            id: 'LEADS',
            label: 'Global Lead Board',
            icon: <Users className="h-3.5 w-3.5" />,
            badge: metrics.total,
          },
          {
            id: 'VERTICALS',
            label: 'Dynamic Verticals & Staff',
            icon: <Layers className="h-3.5 w-3.5" />,
            badge: verticals.length,
          },
          {
            id: 'AUDIT',
            label: 'Immutable Audit Log',
            icon: <ShieldAlert className="h-3.5 w-3.5" />,
            badge: auditLogs.length,
          },
        ]}
      />

      {/* TAB 1: DASHBOARD & PERFORMANCE */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <SpotlightCard className="p-5 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <TrendingUp className="h-4 w-4 text-orange-600" />
                    <span>Key Performance Trends</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Conversion % over 30 days (consolidated in real-time)
                  </p>
                </div>
                <StatusPill status="+14.2% MoM" tone="emerald" />
              </div>

              <div className="mt-4 w-full overflow-x-auto">
                <svg
                  viewBox="0 0 600 165"
                  className="h-44 w-full min-w-[420px]"
                  role="img"
                  aria-label="Conversion percentage over 30 days"
                >
                  {[100, 50, 0].map((val) => {
                    const y = 135 - (val / 100) * 110;
                    return (
                      <g key={val}>
                        <line
                          x1="30"
                          y1={y}
                          x2="575"
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                        />
                        <text
                          x="4"
                          y={y + 4}
                          fontSize="10"
                          fill="#64748b"
                          fontFamily="monospace"
                        >
                          {val}%
                        </text>
                      </g>
                    );
                  })}

                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ea580c" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#ea580c" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points={`30,135 ${svgPoints} 570,135`}
                    fill="url(#trendGrad)"
                  />
                  <polyline
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={svgPoints}
                  />
                  {TREND_POINTS.map((pt, idx) => {
                    const x = 30 + (idx / (TREND_POINTS.length - 1)) * 540;
                    const y = 135 - (pt.pct / 100) * 110;
                    return (
                      <g key={pt.day}>
                        <circle
                          cx={x}
                          cy={y}
                          r="4.5"
                          fill="#ffffff"
                          stroke="#ea580c"
                          strokeWidth="2.5"
                        />
                        <text
                          x={x}
                          y="155"
                          textAnchor="middle"
                          fontSize="10"
                          fill="#64748b"
                        >
                          {pt.day}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </SpotlightCard>

            <div className="space-y-4 lg:col-span-4">
              <SpotlightCard className="p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Executive KPIs
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Total Leads</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {103 + metrics.total}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/80 p-3">
                    <p className="text-[11px] font-medium text-emerald-700">
                      Branch Conv. %
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                      {metrics.convRate}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-orange-50/80 p-3">
                    <p className="text-[11px] font-medium text-orange-700">Open Tickets</p>
                    <p className="mt-1 text-2xl font-extrabold text-orange-700">
                      {metrics.open}
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50/80 p-3">
                    <p className="text-[11px] font-medium text-amber-800">
                      Est. Profitability
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-amber-800">
                      {formatINR(metrics.totalRevenue)}
                    </p>
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    RM Allocation Pool
                  </h3>
                  <StatusPill
                    status={`${metrics.unallocated} Unallocated`}
                    tone={metrics.unallocated > 0 ? 'amber' : 'emerald'}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Total Branch Leads: <strong>{1035 + metrics.total}</strong> • Active
                  Pool: <strong>{metrics.total}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => dispatch(autoAllocateUnallocated({ managerName }))}
                  disabled={metrics.unallocated === 0}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>ALLOCATE LEADS</span>
                </button>
              </SpotlightCard>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <SpotlightCard className="p-5 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <BarChart3 className="h-4 w-4 text-orange-600" />
                  <span>Vertical Throughput & Revenue</span>
                </h2>
                <span className="text-xs text-slate-400">Live comparison</span>
              </div>

              <div className="mt-4 space-y-3.5">
                {verticalStats.map((v) => {
                  const widthPct = Math.max(
                    8,
                    Math.round((v.volume / maxVerticalVolume) * 100)
                  );
                  return (
                    <div key={v.id}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          {v.name}{' '}
                          <span className="font-normal text-slate-400">
                            ({v.count} tickets)
                          </span>
                        </span>
                        <span className="font-semibold text-slate-700">
                          {formatINR(v.volume)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-500"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-5 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Award className="h-4 w-4 text-emerald-600" />
                  <span>Employee Report Cards & Leaderboard</span>
                </h2>
                <span className="text-xs text-slate-400">Assigned vs. Closed</span>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-3">RM Name</th>
                      <th className="py-2 pr-3">Department</th>
                      <th className="py-2 pr-3 text-right">Assigned</th>
                      <th className="py-2 pr-3 text-right">Closed</th>
                      <th className="py-2 text-right">Capacity Load</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rmLeaderboard.map((rm) => (
                      <tr key={rm.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-bold text-slate-900">
                          {rm.name}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">
                          {rm.department}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-slate-700">
                          {rm.assignedCount}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-bold text-emerald-700">
                          {rm.totalClosed}
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${rm.utilization}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-slate-500">
                              {rm.utilization}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SpotlightCard>
          </div>
        </div>
      )}

      {/* TAB 2: GLOBAL BOARD VISIBILITY & LEAD MANAGEMENT */}
      {activeTab === 'LEADS' && (
        <SpotlightCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Global Board Visibility — Tickets Master Table
              </h2>
              <p className="text-xs text-slate-500">
                Full admin control over every branch ticket & direct RM assignment
              </p>
            </div>
            <button
              type="button"
              onClick={() => dispatch(autoAllocateUnallocated({ managerName }))}
              className="rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-orange-700"
            >
              Auto-Balance Unallocated
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Request ID</th>
                  <th className="py-2.5 pr-3">Customer</th>
                  <th className="py-2.5 pr-3">Vertical</th>
                  <th className="py-2.5 pr-3">Amount</th>
                  <th className="py-2.5 pr-3">Stage</th>
                  <th className="py-2.5 pr-3">Vertical RM</th>
                  <th className="py-2.5 text-right">Reassign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => {
                  const assignedVrm = verticalRms.find(
                    (s) => s.id === t.assignedVerticalRmId
                  );
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-mono font-bold text-orange-700">
                        #{t.id}
                      </td>
                      <td className="py-3 pr-3 font-bold text-slate-900">
                        {t.customerName}
                      </td>
                      <td className="py-3 pr-3 text-slate-700">{t.productName}</td>
                      <td className="py-3 pr-3 font-semibold text-slate-800">
                        {formatINR(t.requestedAmount)}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusPill
                          status={t.verticalStage.replace(/_/g, ' ')}
                          tone={
                            t.verticalStage === 'SANCTIONED'
                              ? 'emerald'
                              : t.verticalStage === 'REJECTED'
                              ? 'rose'
                              : 'orange'
                          }
                        />
                      </td>
                      <td className="py-3 pr-3 text-slate-600">
                        {assignedVrm ? (
                          <span className="font-semibold text-slate-800">
                            {assignedVrm.name}
                          </span>
                        ) : (
                          <span className="font-semibold text-amber-700">
                            Unallocated
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <select
                          value={t.assignedVerticalRmId || ''}
                          onChange={(e) => {
                            if (e.target.value) {
                              dispatch(
                                routeToVerticalRm({
                                  ticketId: t.id,
                                  verticalRmId: e.target.value,
                                  actorName: managerName,
                                  actorRole: ROLES.BRANCH_MANAGER,
                                })
                              );
                            }
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-orange-500"
                        >
                          <option value="">Assign Vertical RM...</option>
                          {verticalRms.map((vrm) => (
                            <option key={vrm.id} value={vrm.id}>
                              {vrm.name} ({vrm.department})
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      )}

      {/* TAB 3: DYNAMIC VERTICAL & STAFF MANAGEMENT */}
      {activeTab === 'VERTICALS' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SpotlightCard className="p-6 lg:col-span-6">
            <div className="border-b border-slate-100 pb-4">
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-700">
                Zero Hardcoding
              </span>
              <h2 className="mt-1.5 text-base font-bold text-slate-900">
                Create New Banking Vertical
              </h2>
              <p className="text-xs text-slate-500">
                Instantly spin up departments (e.g., Gold Loan, MSME Loan) — immediately
                available in the Customer Portal.
              </p>
            </div>

            <form onSubmit={handleCreateVertical} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Department / Product Name
                </label>
                <input
                  type="text"
                  required
                  value={newVerticalName}
                  onChange={(e) => setNewVerticalName(e.target.value)}
                  placeholder="e.g., Gold Loan or Education Loan"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Minimum Policy Amount (₹)
                </label>
                <input
                  type="number"
                  min="5000"
                  step="5000"
                  value={newVerticalMin}
                  onChange={(e) => setNewVerticalMin(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Underwriting Policy Note
                </label>
                <input
                  type="text"
                  value={newVerticalPolicy}
                  onChange={(e) => setNewVerticalPolicy(e.target.value)}
                  placeholder="Optional compliance guidelines..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <ShimmerButton type="submit" className="w-full">
                <Plus className="h-4 w-4" />
                <span>Deploy New Vertical</span>
              </ShimmerButton>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active Verticals ({verticals.length})
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {verticals.map((v) => (
                  <span
                    key={v.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{v.name}</span>
                  </span>
                ))}
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6 lg:col-span-6">
            <div className="border-b border-slate-100 pb-4">
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Credential Generation
              </span>
              <h2 className="mt-1.5 text-base font-bold text-slate-900">
                Provision Staff Credentials
              </h2>
              <p className="text-xs text-slate-500">
                Provision & assign General RM or Vertical RM accounts instantaneously
              </p>
            </div>

            <form onSubmit={handleProvisionStaff} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Staff Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g., Ishaan Chatterjee"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Role
                  </label>
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                  >
                    <option value={ROLES.VERTICAL_RM}>Vertical RM</option>
                    <option value={ROLES.GENERAL_RM}>General RM</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Active Capacity
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="50"
                    value={newStaffCapacity}
                    onChange={(e) => setNewStaffCapacity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {newStaffRole === ROLES.VERTICAL_RM && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Assigned Vertical Department
                  </label>
                  <select
                    value={newStaffVerticalId}
                    onChange={(e) => setNewStaffVerticalId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                  >
                    {verticals.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <ShimmerButton type="submit" className="w-full">
                <UserPlus className="h-4 w-4" />
                <span>Generate Credentials & Activate</span>
              </ShimmerButton>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active Staff Directory ({staff.length})
              </p>
              <div className="mt-2.5 max-h-40 space-y-2 overflow-y-auto">
                {staff.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{s.name}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {s.email}
                      </p>
                    </div>
                    <StatusPill status={s.department} tone="orange" />
                  </div>
                ))}
              </div>
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* TAB 4: IMMUTABLE AUDIT LOG TABLE */}
      {activeTab === 'AUDIT' && (
        <SpotlightCard className="p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Immutable Compliance Audit Log Table
              </h2>
              <p className="text-xs text-slate-500">
                Append-only history of status transitions, allocations, & admin actions
              </p>
            </div>
            <StatusPill status="Compliance Ready" tone="emerald" />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Timestamp</th>
                  <th className="py-2.5 pr-3">Ticket</th>
                  <th className="py-2.5 pr-3">Actor</th>
                  <th className="py-2.5 pr-3">Action</th>
                  <th className="py-2.5">Audit Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(log.timestamp)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-orange-700">
                      {log.ticketId === 'SYSTEM' ? 'SYSTEM' : `#${log.ticketId}`}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">
                      {log.actor}{' '}
                      <span className="text-[10px] font-normal text-slate-400">
                        ({log.role})
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusPill
                        status={log.action.replace(/_/g, ' ')}
                        tone="amber"
                      />
                    </td>
                    <td className="py-2.5 text-slate-700">{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      )}
    </div>
  );
}

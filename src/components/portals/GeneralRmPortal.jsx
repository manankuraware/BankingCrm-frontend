import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Sparkles,
  ArrowRightLeft,
  PhoneCall,
  UserCheck,
  MessageSquarePlus,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { ROLES, deriveTicketViews } from '../../store';
import { setActiveGeneralRmId } from '../../store/slices/authSlice';
import {
  addTicketNote,
  executeFallbackPivot,
  regenerateAiSummary,
  routeToVerticalRm,
  updateTicketStage,
} from '../../store/slices/crmSlice';
import {
  ShimmerButton,
  SpotlightCard,
  StatusPill,
} from '../aceternity/Primitives';
import { LiveProgressTracker } from '../shared/LiveProgressTracker';
import { Customer360Panel } from '../shared/Customer360Panel';
import { cn, formatINR, formatTime } from '../../lib/utils';

export function GeneralRmPortal() {
  const dispatch = useDispatch();
  const activeGeneralRmId = useSelector((state) => state.auth.activeGeneralRmId);
  const { tickets, customers, staff } = useSelector((state) => state.crm);

  const [navSection, setNavSection] = useState('LEADS'); // 'CONVERSIONS' | 'LEADS'
  const [leadFilter, setLeadFilter] = useState('ALL'); // 'ALL' | 'NEW' | 'CONTACTED'
  const [selectedTicketId, setSelectedTicketId] = useState('123');
  const [noteInput, setNoteInput] = useState('');
  const [selectedVrmId, setSelectedVrmId] = useState('');

  const generalRms = staff.filter((s) => s.role === ROLES.GENERAL_RM);
  const verticalRms = staff.filter((s) => s.role === ROLES.VERTICAL_RM);
  const activeRm =
    generalRms.find((r) => r.id === activeGeneralRmId) || generalRms[0];

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (navSection === 'CONVERSIONS') {
        return t.verticalStage === 'SANCTIONED';
      }
      if (leadFilter === 'NEW') return t.verticalStage === 'NEW';
      if (leadFilter === 'CONTACTED') return t.verticalStage === 'CONTACTED';
      return true;
    });
  }, [tickets, navSection, leadFilter]);

  const activeTicket = useMemo(() => {
    return (
      tickets.find((t) => t.id === selectedTicketId) ||
      filteredTickets[0] ||
      tickets[0]
    );
  }, [tickets, selectedTicketId, filteredTickets]);

  const activeCustomer = customers.find(
    (c) => c.id === activeTicket?.customerId
  );
  const assignedVrm = verticalRms.find(
    (v) => v.id === activeTicket?.assignedVerticalRmId
  );
  const activeView = activeTicket ? deriveTicketViews(activeTicket) : null;

  const sortedVrms = useMemo(() => {
    if (!activeTicket) return verticalRms;
    return [...verticalRms].sort((a, b) => {
      const aMatch = a.verticalId === activeTicket.verticalId ? -1 : 0;
      const bMatch = b.verticalId === activeTicket.verticalId ? -1 : 0;
      return aMatch - bMatch;
    });
  }, [verticalRms, activeTicket]);

  const coordinationSteps = activeTicket
    ? [
        { label: 'LIVE PROGRESS START', date: activeTicket.milestones.appliedAt },
        { label: 'CONTACTED', date: activeTicket.milestones.contactedAt },
        {
          label: 'VERTICAL RM ALLOCATED',
          date: activeTicket.milestones.allocatedAt,
        },
        { label: 'IN-PROGRESS', date: activeTicket.milestones.inProgressAt },
        { label: 'APPROVED / CLOSED', date: activeTicket.milestones.closedAt },
      ]
    : [];

  const handleAssignVrm = () => {
    if (!activeTicket) return;
    const targetVrmId =
      selectedVrmId ||
      sortedVrms.find((v) => v.verticalId === activeTicket.verticalId)?.id ||
      sortedVrms[0]?.id;
    if (targetVrmId) {
      dispatch(
        routeToVerticalRm({
          ticketId: activeTicket.id,
          verticalRmId: targetVrmId,
          actorName: activeRm.name,
          actorRole: ROLES.GENERAL_RM,
        })
      );
      setSelectedVrmId('');
    }
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!activeTicket || !noteInput.trim()) return;
    dispatch(
      addTicketNote({
        ticketId: activeTicket.id,
        authorLabel: `${activeRm.name} (General RM)`,
        text: noteInput,
        role: ROLES.GENERAL_RM,
      })
    );
    setNoteInput('');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
            Tier 2 • General RM Portal UI
          </span>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Advisor Desk & Customer 360°
          </h1>
          <p className="text-sm text-slate-500">
            First point of contact • Evaluate holistic banking profile & route qualified leads
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Active RM:</span>
          <select
            value={activeGeneralRmId}
            onChange={(e) => dispatch(setActiveGeneralRmId(e.target.value))}
            className="bg-transparent text-xs font-bold text-slate-900 outline-none"
          >
            {generalRms.map((rm) => (
              <option key={rm.id} value={rm.id}>
                {rm.name} ({rm.closedLeads} closed)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar */}
        <div className="space-y-4 lg:col-span-3">
          <SpotlightCard className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              MAIN NAV
            </p>
            <div className="mt-2.5 space-y-1.5">
              <button
                type="button"
                onClick={() => setNavSection('CONVERSIONS')}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition',
                  navSection === 'CONVERSIONS'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                )}
              >
                <span>Conversions</span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px]">
                  {tickets.filter((t) => t.verticalStage === 'SANCTIONED').length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setNavSection('LEADS');
                  setLeadFilter('ALL');
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition',
                  navSection === 'LEADS'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                )}
              >
                <span>Leads</span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px]">
                  {tickets.length}
                </span>
              </button>
            </div>

            {navSection === 'LEADS' && (
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'NEW', label: 'New' },
                  { id: 'CONTACTED', label: 'Contacted' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLeadFilter(f.id)}
                    className={cn(
                      'rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition',
                      leadFilter === f.id
                        ? 'border-orange-600 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </SpotlightCard>

          {/* Ticket Queue */}
          <SpotlightCard className="p-3">
            <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Application Queue ({filteredTickets.length})
            </p>
            <div className="mt-2 max-h-[460px] space-y-2 overflow-y-auto pr-0.5">
              {filteredTickets.map((t) => {
                const isSelected = activeTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={cn(
                      'w-full rounded-xl border p-3 text-left transition',
                      isSelected
                        ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/15'
                        : 'border-slate-200/80 bg-white hover:border-slate-300'
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        #{t.id}
                      </span>
                      {t.fallbackRecommended ? (
                        <StatusPill status="Fallback Alert" tone="amber" />
                      ) : (
                        <StatusPill
                          status={t.verticalStage.replace(/_/g, ' ')}
                          tone={
                            t.verticalStage === 'SANCTIONED'
                              ? 'emerald'
                              : t.verticalStage === 'NEW'
                              ? 'amber'
                              : 'orange'
                          }
                        />
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-xs font-bold text-slate-900">
                      {t.customerName}
                    </p>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{t.productName}</span>
                      <span className="font-semibold text-slate-700">
                        {formatINR(t.requestedAmount)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </SpotlightCard>
        </div>

        {/* Right Workspace */}
        {activeTicket && activeView && (
          <div className="space-y-5 lg:col-span-9">
            <SpotlightCard className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      CUSTOMER APPLICATION #{activeTicket.id}
                    </h2>
                    <StatusPill
                      status={
                        assignedVrm
                          ? `ALLOCATED TO VERTICAL: ${activeTicket.productName.toUpperCase()}`
                          : `UNALLOCATED • ${activeTicket.productName.toUpperCase()}`
                      }
                      tone={assignedVrm ? 'orange' : 'amber'}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Applicant:{' '}
                    <strong className="text-slate-700">
                      {activeTicket.customerName}
                    </strong>{' '}
                    • Requested{' '}
                    <strong className="text-slate-700">
                      {formatINR(activeTicket.requestedAmount)}
                    </strong>{' '}
                    ({activeTicket.tenureMonths} months)
                  </p>
                </div>

                {/* Quick Coordination Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {activeTicket.verticalStage === 'NEW' && (
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(
                          updateTicketStage({
                            ticketId: activeTicket.id,
                            nextStage: 'CONTACTED',
                            actorName: activeRm.name,
                            actorRole: ROLES.GENERAL_RM,
                          })
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>Mark Contacted</span>
                    </button>
                  )}

                  <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <select
                      value={selectedVrmId}
                      onChange={(e) => setSelectedVrmId(e.target.value)}
                      className="rounded-lg bg-transparent px-2 py-1 text-xs font-semibold text-slate-700 outline-none"
                    >
                      <option value="">
                        Auto-match {activeTicket.productName} RM...
                      </option>
                      {sortedVrms.map((vrm) => (
                        <option key={vrm.id} value={vrm.id}>
                          {vrm.name} ({vrm.department})
                        </option>
                      ))}
                    </select>
                    <ShimmerButton
                      type="button"
                      onClick={handleAssignVrm}
                      className="px-3 py-1.5 text-xs"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Route to Vertical RM</span>
                    </ShimmerButton>
                  </div>
                </div>
              </div>

              {/* Smart Fallback Pitching Banner */}
              {activeTicket.fallbackRecommended && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                        Smart Fallback Pitching Triggered
                      </p>
                      <p className="mt-0.5 text-xs text-amber-800">
                        {activeTicket.fallbackReason} Pivot toward a pre-approved Personal
                        Loan instead of rejecting the customer.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      dispatch(
                        executeFallbackPivot({
                          ticketId: activeTicket.id,
                          actorName: activeRm.name,
                        })
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>Pitch Personal Loan Pivot</span>
                  </button>
                </div>
              )}

              <div className="mt-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Live Application Tracker: App #{activeTicket.id}
                </p>
                <LiveProgressTracker
                  steps={coordinationSteps}
                  currentIndex={activeView.generalStageIndex}
                  isRejected={activeTicket.verticalStage === 'REJECTED'}
                  variant="general"
                  liveNote={`Application #${activeTicket.id} coordination state & customer milestone synced.`}
                />
              </div>
            </SpotlightCard>

            {/* Customer Summary & Prediction */}
            <Customer360Panel
              ticket={activeTicket}
              customer={activeCustomer}
              onRefreshSummary={(ticketId, actorName) =>
                dispatch(regenerateAiSummary({ ticketId, actorName }))
              }
              actorName={activeRm.name}
            />

            {/* Bottom Row */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              <SpotlightCard className="p-5 md:col-span-7">
                <h3 className="text-sm font-bold text-slate-900">
                  RM Notes (App #{activeTicket.id})
                </h3>
                <div className="mt-3 max-h-40 space-y-2 overflow-y-auto">
                  {activeTicket.notes.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No notes recorded yet for this application.
                    </p>
                  ) : (
                    activeTicket.notes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold text-slate-800">
                          <span>{n.author}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {formatTime(n.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{n.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddNote} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Quick note entry..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-orange-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </button>
                </form>
              </SpotlightCard>

              <SpotlightCard className="flex flex-col justify-between p-5 md:col-span-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Vertical RM Contact Info
                  </h3>
                  {assignedVrm ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Name:</span>
                        <span className="font-bold text-slate-900">
                          {assignedVrm.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Dept:</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-orange-700">
                          <Building2 className="h-3.5 w-3.5" />
                          {assignedVrm.department}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Email:</span>
                        <span className="font-mono text-[11px] text-slate-700">
                          {assignedVrm.email}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Sync Status:</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Connected
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                      Awaiting Vertical RM routing. Use{' '}
                      <strong>Route to Vertical RM</strong> above to assign a specialist
                      desk.
                    </div>
                  )}
                </div>

                <p className="mt-4 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  Note: Application #{activeTicket.id} progress and summary are live.
                </p>
              </SpotlightCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Kanban,
  LayoutList,
  Search,
  ArrowRight,
  CheckCircle2,
  XCircle,
  MessageSquarePlus,
  Building2,
} from 'lucide-react';
import { ROLES, deriveTicketViews } from '../../store';
import { setActiveVerticalRmId } from '../../store/slices/authSlice';
import {
  addTicketNote,
  regenerateAiSummary,
  updateTicketStage,
} from '../../store/slices/crmSlice';
import {
  AnimatedTabs,
  SpotlightCard,
  StatusPill,
} from '../aceternity/Primitives';
import { LiveProgressTracker } from '../shared/LiveProgressTracker';
import { Customer360Panel } from '../shared/Customer360Panel';
import { cn, formatINR, formatTime } from '../../lib/utils';

const VERTICAL_TRACKER_STEPS = [
  { label: 'Application' },
  { label: 'Documents' },
  { label: 'Verification' },
  { label: 'Underwriting' },
  { label: 'Decision' },
];

const KANBAN_COLUMNS = [
  {
    id: 'CONTACTED',
    title: 'Contacted',
    targetStage: 'CONTACTED',
    tone: 'orange',
  },
  {
    id: 'DOCUMENTS_COLLECTED',
    title: 'Documents Collected',
    targetStage: 'DOCUMENTS_COLLECTED',
    tone: 'amber',
  },
  {
    id: 'DOCUMENT_AUDIT',
    title: 'Document Audit',
    targetStage: 'DOCUMENT_AUDIT',
    tone: 'amber',
  },
  {
    id: 'DECISION',
    title: 'Sanctioned / Rejected',
    targetStage: 'SANCTIONED',
    tone: 'emerald',
  },
];

export function VerticalRmPortal() {
  const dispatch = useDispatch();
  const activeVerticalRmId = useSelector((state) => state.auth.activeVerticalRmId);
  const { tickets, customers, staff } = useSelector((state) => state.crm);

  const [viewMode, setViewMode] = useState('KANBAN'); // 'KANBAN' | 'DETAIL'
  const [isolateByDept, setIsolateByDept] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState('123');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [draggedTicketId, setDraggedTicketId] = useState(null);

  const verticalRms = staff.filter((s) => s.role === ROLES.VERTICAL_RM);
  const activeVrm =
    verticalRms.find((r) => r.id === activeVerticalRmId) || verticalRms[0];

  const deptTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (isolateByDept && activeVrm?.verticalId) {
        if (t.verticalId !== activeVrm.verticalId) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          t.id.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q) ||
          t.productName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, isolateByDept, activeVrm, searchQuery]);

  const activeTicket = useMemo(() => {
    return (
      tickets.find((t) => t.id === selectedTicketId) ||
      deptTickets[0] ||
      tickets[0]
    );
  }, [tickets, selectedTicketId, deptTickets]);

  const activeCustomer = customers.find(
    (c) => c.id === activeTicket?.customerId
  );
  const activeView = activeTicket ? deriveTicketViews(activeTicket) : null;

  const handleDropOnColumn = (colId) => {
    if (!draggedTicketId) return;
    const nextStage =
      colId === 'DECISION'
        ? 'SANCTIONED'
        : colId === 'DOCUMENT_AUDIT'
        ? 'DOCUMENT_AUDIT'
        : colId === 'DOCUMENTS_COLLECTED'
        ? 'DOCUMENTS_COLLECTED'
        : 'CONTACTED';

    dispatch(
      updateTicketStage({
        ticketId: draggedTicketId,
        nextStage,
        actorName: activeVrm.name,
        actorRole: ROLES.VERTICAL_RM,
      })
    );
    setDraggedTicketId(null);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!activeTicket || !noteInput.trim()) return;
    dispatch(
      addTicketNote({
        ticketId: activeTicket.id,
        authorLabel: `${activeVrm.name} (${activeVrm.department})`,
        text: noteInput,
        role: ROLES.VERTICAL_RM,
      })
    );
    setNoteInput('');
  };

  const getNextStageAction = (stage) => {
    if (stage === 'NEW' || stage === 'CONTACTED') {
      return { stage: 'DOCUMENTS_COLLECTED', label: 'Collect Docs' };
    }
    if (stage === 'DOCUMENTS_COLLECTED') {
      return { stage: 'DOCUMENT_AUDIT', label: 'Start Audit' };
    }
    if (stage === 'DOCUMENT_AUDIT') {
      return { stage: 'UNDERWRITING', label: 'Underwrite' };
    }
    if (stage === 'UNDERWRITING') {
      return { stage: 'SANCTIONED', label: 'Sanction' };
    }
    return null;
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
            Tier 3 • Vertical RM Portal UI
          </span>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Departmental Underwriting & Dual-Layer Kanban
          </h1>
          <p className="text-sm text-slate-500">
            Operational isolation for {activeVrm?.department} • Granular board updates sync
            to General RM & Customer instantly
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsolateByDept((v) => !v)}
            className={cn(
              'rounded-xl border px-3 py-2 text-xs font-semibold transition',
              isolateByDept
                ? 'border-orange-200 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-700'
            )}
          >
            {isolateByDept
              ? `Dept Isolation: ${activeVrm?.department}`
              : 'Showing All Departments'}
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Vertical RM:</span>
            <select
              value={activeVerticalRmId}
              onChange={(e) => dispatch(setActiveVerticalRmId(e.target.value))}
              className="bg-transparent text-xs font-bold text-slate-900 outline-none"
            >
              {verticalRms.map((rm) => (
                <option key={rm.id} value={rm.id}>
                  {rm.name} — {rm.department}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mode Switcher & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AnimatedTabs
          layoutId="vertical-rm-mode-tabs"
          activeTab={viewMode}
          onChange={setViewMode}
          tabs={[
            {
              id: 'KANBAN',
              label: 'Deep Operational Kanban',
              icon: <Kanban className="h-3.5 w-3.5" />,
              badge: deptTickets.length,
            },
            {
              id: 'DETAIL',
              label: 'Application 5-Step View',
              icon: <LayoutList className="h-3.5 w-3.5" />,
            },
          ]}
        />

        <div className="relative w-full sm:w-72">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search #123, customer, product..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* VIEW 1: DEEP OPERATIONAL KANBAN */}
      {viewMode === 'KANBAN' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {KANBAN_COLUMNS.map((col) => {
            const colTickets = deptTickets.filter(
              (t) => deriveTicketViews(t).kanbanColumn === col.id
            );

            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnColumn(col.id)}
                className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200/90 bg-slate-100/70 p-3 backdrop-blur-xs"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'h-2.5 w-2.5 rounded-full',
                        col.tone === 'orange'
                          ? 'bg-orange-500'
                          : col.tone === 'amber'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      )}
                    />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      {col.title}
                    </h3>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200">
                    {colTickets.length}
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  {colTickets.length === 0 ? (
                    <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-400">
                      Drop ticket here
                    </div>
                  ) : (
                    colTickets.map((t) => {
                      const nextAction = getNextStageAction(t.verticalStage);
                      return (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => setDraggedTicketId(t.id)}
                          className="cursor-grab rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-orange-300 hover:shadow-md active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTicketId(t.id);
                                setViewMode('DETAIL');
                              }}
                              className="font-mono text-xs font-extrabold text-orange-700 hover:underline"
                            >
                              #{t.id}
                            </button>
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
                          </div>

                          <p className="mt-2 text-sm font-bold text-slate-900">
                            {t.customerName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {t.productName} •{' '}
                            <span className="font-semibold text-slate-700">
                              {formatINR(t.requestedAmount)}
                            </span>
                          </p>

                          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTicketId(t.id);
                                setViewMode('DETAIL');
                              }}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900"
                            >
                              Inspect 360°
                            </button>

                            <div className="flex items-center gap-1">
                              {nextAction && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    dispatch(
                                      updateTicketStage({
                                        ticketId: t.id,
                                        nextStage: nextAction.stage,
                                        actorName: activeVrm.name,
                                        actorRole: ROLES.VERTICAL_RM,
                                      })
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-orange-700"
                                >
                                  <span>{nextAction.label}</span>
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              )}

                              {!['SANCTIONED', 'REJECTED'].includes(
                                t.verticalStage
                              ) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    dispatch(
                                      updateTicketStage({
                                        ticketId: t.id,
                                        nextStage: 'REJECTED',
                                        actorName: activeVrm.name,
                                        actorRole: ROLES.VERTICAL_RM,
                                      })
                                    )
                                  }
                                  title="Reject application"
                                  className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-600 transition hover:bg-rose-100"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: DETAILED 5-STEP APPLICATION WORKSPACE */}
      {viewMode === 'DETAIL' && activeTicket && activeView && (
        <div className="space-y-5">
          <SpotlightCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    CUSTOMER APPLICATION #{activeTicket.id}
                  </h2>
                  <StatusPill
                    status={`Product: ${activeTicket.productName}`}
                    tone="amber"
                  />
                  <StatusPill
                    status={`CURRENT STATUS: ${activeTicket.verticalStage.replace(
                      /_/g,
                      ' '
                    )}`}
                    tone={
                      activeTicket.verticalStage === 'SANCTIONED'
                        ? 'emerald'
                        : activeTicket.verticalStage === 'REJECTED'
                        ? 'rose'
                        : 'orange'
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Applicant: <strong>{activeTicket.customerName}</strong> •{' '}
                  {formatINR(activeTicket.requestedAmount)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Switch Applications:
                </span>
                <select
                  value={activeTicket.id}
                  onChange={(e) => setSelectedTicketId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-orange-500"
                >
                  {tickets.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.id} — {t.customerName} ({t.productName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5">
              <LiveProgressTracker
                steps={VERTICAL_TRACKER_STEPS}
                currentIndex={activeView.verticalStepIndex}
                isRejected={activeTicket.verticalStage === 'REJECTED'}
                variant="vertical"
                liveNote={`Application #${activeTicket.id} progress is live and synchronized for Vertical RM.`}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <span className="text-xs font-semibold text-slate-600">
                Set Granular Underwriting Stage:
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'CONTACTED', label: '1. Contacted' },
                  { id: 'DOCUMENTS_COLLECTED', label: '2. Documents' },
                  { id: 'DOCUMENT_AUDIT', label: '3. Verification' },
                  { id: 'UNDERWRITING', label: '4. Underwriting' },
                  { id: 'SANCTIONED', label: '5. Sanction' },
                  { id: 'REJECTED', label: 'Reject' },
                ].map((st) => {
                  const isCurrent = activeTicket.verticalStage === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        dispatch(
                          updateTicketStage({
                            ticketId: activeTicket.id,
                            nextStage: st.id,
                            actorName: activeVrm.name,
                            actorRole: ROLES.VERTICAL_RM,
                          })
                        )
                      }
                      className={cn(
                        'rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                        isCurrent
                          ? st.id === 'REJECTED'
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-orange-600 bg-orange-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </SpotlightCard>

          <Customer360Panel
            ticket={activeTicket}
            customer={activeCustomer}
            onRefreshSummary={(ticketId, actorName) =>
              dispatch(regenerateAiSummary({ ticketId, actorName }))
            }
            actorName={activeVrm.name}
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <SpotlightCard className="p-5 md:col-span-7">
              <h3 className="text-sm font-bold text-slate-900">
                RM Notes (App #{activeTicket.id})
              </h3>
              <div className="mt-3 max-h-40 space-y-2 overflow-y-auto">
                {activeTicket.notes.map((n) => (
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
                ))}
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
                  <span>Add Note</span>
                </button>
              </form>
            </SpotlightCard>

            <SpotlightCard className="p-5 md:col-span-5">
              <h3 className="text-sm font-bold text-slate-900">
                Vertical RM Contact Info
              </h3>
              <div className="mt-3 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Name:</span>
                  <span className="font-bold text-slate-900">{activeVrm.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Department:</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-orange-700">
                    <Building2 className="h-3.5 w-3.5" />
                    {activeVrm.department}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Real-Time Sync:</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Active
                  </span>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </div>
      )}
    </div>
  );
}

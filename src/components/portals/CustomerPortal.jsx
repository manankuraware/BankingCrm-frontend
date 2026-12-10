import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Home,
  Car,
  CreditCard,
  Shield,
  Wallet,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  FileText,
  Clock,
} from 'lucide-react';
import { deriveTicketViews } from '../../store';
import { setActiveCustomerId } from '../../store/slices/authSlice';
import { submitInquiry } from '../../store/slices/crmSlice';
import {
  AnimatedTabs,
  ShimmerButton,
  SpotlightCard,
  StatusPill,
} from '../aceternity/Primitives';
import { LiveProgressTracker } from '../shared/LiveProgressTracker';
import { cn, formatINR } from '../../lib/utils';

const ICON_MAP = {
  home: Home,
  car: Car,
  'credit-card': CreditCard,
  shield: Shield,
  wallet: Wallet,
  sparkles: Sparkles,
};

const CUSTOMER_STEPS = [
  { label: 'APPLIED' },
  { label: 'DOCUMENTS' },
  { label: 'VERIFICATION' },
  { label: 'SANCTIONED' },
];

export function CustomerPortal() {
  const dispatch = useDispatch();
  const activeCustomerId = useSelector((state) => state.auth.activeCustomerId);
  const { customers, tickets, verticals } = useSelector((state) => state.crm);

  const [activeTab, setActiveTab] = useState('APPLIED');
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [selectedVerticalId, setSelectedVerticalId] = useState(
    verticals[0]?.id || 'home-loan'
  );
  const [requestedAmount, setRequestedAmount] = useState('2500000');
  const [tenureMonths, setTenureMonths] = useState('120');
  const [formError, setFormError] = useState('');
  const [createdBanner, setCreatedBanner] = useState('');

  const activeCustomer =
    customers.find((c) => c.id === activeCustomerId) || customers[0];

  // Customer's tickets
  const customerTickets = useMemo(
    () => tickets.filter((t) => t.customerId === activeCustomer?.id),
    [tickets, activeCustomer]
  );

  const filteredTickets = useMemo(() => {
    return customerTickets.filter((t) => {
      const view = deriveTicketViews(t);
      if (activeTab === 'APPLIED') return view.customerCategory === 'APPLIED';
      if (activeTab === 'ACTIVE') return view.customerCategory === 'ACTIVE';
      return view.customerCategory === 'CLOSED';
    });
  }, [customerTickets, activeTab]);

  // Pick highlighted ticket for Live Progress Tracker
  const currentTicket = useMemo(() => {
    if (selectedTicketId) {
      const found = customerTickets.find((t) => t.id === selectedTicketId);
      if (found) return found;
    }
    return filteredTickets[0] || customerTickets[0] || null;
  }, [selectedTicketId, filteredTickets, customerTickets]);

  const currentView = currentTicket ? deriveTicketViews(currentTicket) : null;
  const selectedVertical = verticals.find((v) => v.id === selectedVerticalId);

  const tabCounts = useMemo(() => {
    let applied = 0;
    let active = 0;
    let closed = 0;
    customerTickets.forEach((t) => {
      const cat = deriveTicketViews(t).customerCategory;
      if (cat === 'APPLIED') applied += 1;
      else if (cat === 'ACTIVE') active += 1;
      else closed += 1;
    });
    return { applied, active, closed };
  }, [customerTickets]);

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const amt = Number(requestedAmount);
    if (!amt || amt <= 0) {
      setFormError('Please enter a valid requested amount.');
      return;
    }

    const newId = dispatch(
      submitInquiry({
        customerId: activeCustomer.id,
        verticalId: selectedVerticalId,
        requestedAmount: amt,
        tenureMonths: Number(tenureMonths) || 60,
      })
    );

    setSelectedTicketId(newId);
    setActiveTab('APPLIED');
    setCreatedBanner(
      `Request #${newId} submitted and synchronized in real time to Branch Operations.`
    );
    setTimeout(() => setCreatedBanner(''), 5000);
  };

  const amountWarning =
    selectedVertical?.id === 'home-loan' &&
    Number(requestedAmount) > 0 &&
    Number(requestedAmount) < selectedVertical.minAmount;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Customer Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
            Tier 1 • Customer Portal UI
          </span>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {activeCustomer?.name}
          </h1>
          <p className="text-sm text-slate-500">
            Frictionless inquiry capture & sub-second live application milestone tracking
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Demo Customer:</span>
          <select
            value={activeCustomerId}
            onChange={(e) => {
              dispatch(setActiveCustomerId(e.target.value));
              setSelectedTicketId(null);
            }}
            className="bg-transparent text-xs font-bold text-slate-900 outline-none"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.segment})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AnimatedTabs
          layoutId="customer-portal-tabs"
          activeTab={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setSelectedTicketId(null);
          }}
          tabs={[
            { id: 'APPLIED', label: 'Applied Loans', badge: tabCounts.applied },
            { id: 'ACTIVE', label: 'Active Applications', badge: tabCounts.active },
            { id: 'CLOSED', label: 'Closed Applications', badge: tabCounts.closed },
          ]}
        />

        {createdBanner && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{createdBanner}</span>
          </div>
        )}
      </div>

      {/* LIVE PROGRESS TRACKER */}
      <SpotlightCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Live Progress Tracker
              </h2>
              {currentTicket && (
                <StatusPill
                  status={`Request #${currentTicket.id} • ${currentTicket.productName}`}
                  tone="orange"
                />
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Instant WebSocket milestone sync — no branch visits or desk calls required
            </p>
          </div>

          {customerTickets.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">
                Track Application:
              </span>
              <select
                value={currentTicket?.id || ''}
                onChange={(e) => setSelectedTicketId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-orange-500"
              >
                {customerTickets.map((t) => (
                  <option key={t.id} value={t.id}>
                    #{t.id} — {t.productName} ({formatINR(t.requestedAmount)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {currentTicket && currentView ? (
          <div className="mt-5">
            <LiveProgressTracker
              steps={CUSTOMER_STEPS}
              currentIndex={currentView.customerStageIndex}
              isRejected={currentTicket.verticalStage === 'REJECTED'}
              variant="customer"
              liveNote={`Note: Application #${currentTicket.id} progress is live and synchronized (${currentView.customerStatusLabel}).`}
            />
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-slate-500">
            No applications yet for this customer. Request a new service below!
          </div>
        )}
      </SpotlightCard>

      {/* Main 2-column grid: Request New Service + Applications List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Request New Service */}
        <SpotlightCard className="p-6 lg:col-span-7">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">
              Request New Service
            </h2>
            <p className="text-xs text-slate-500">
              Select a banking product below — an automated Request ID is generated immediately
            </p>
          </div>

          <form onSubmit={handleRequestSubmit} className="mt-4 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Select New Service
              </label>
              <select
                value={selectedVerticalId}
                onChange={(e) => setSelectedVerticalId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
              >
                {verticals.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} (Min {formatINR(v.minAmount)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {verticals.map((v) => {
                const Icon = ICON_MAP[v.icon] || Sparkles;
                const isSelected = selectedVerticalId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVerticalId(v.id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all',
                      isSelected
                        ? 'border-orange-600 bg-orange-50/80 text-orange-950 shadow-xs ring-2 ring-orange-600/15'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        isSelected
                          ? 'bg-orange-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{v.name}</p>
                      <p className="truncate text-[10px] text-slate-500">
                        Min {formatINR(v.minAmount)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Requested Amount (₹)
                </label>
                <input
                  type="number"
                  min="10000"
                  step="10000"
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tenure (Months)
                </label>
                <input
                  type="number"
                  min="6"
                  max="360"
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
                />
              </div>
            </div>

            {amountWarning && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Note: Home Loan requests below ₹10,00,000 may trigger our General RM Smart
                  Fallback Pitch toward a Personal Loan for faster approval.
                </span>
              </div>
            )}

            {formError && (
              <p className="text-xs font-semibold text-rose-600">{formError}</p>
            )}

            <ShimmerButton type="submit" className="w-full py-3">
              <PlusCircle className="h-4 w-4" />
              <span>Submit Inquiry & Generate Request ID</span>
            </ShimmerButton>
          </form>
        </SpotlightCard>

        {/* Filtered Applications List */}
        <SpotlightCard className="p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {activeTab === 'APPLIED'
                  ? 'Applied Loans'
                  : activeTab === 'ACTIVE'
                  ? 'Active Applications'
                  : 'Closed Applications'}
              </h2>
              <p className="text-xs text-slate-500">
                Click any request to inspect live milestones
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
              {filteredTickets.length} items
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {filteredTickets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No applications currently in this category.
              </div>
            ) : (
              filteredTickets.map((t) => {
                const view = deriveTicketViews(t);
                const isSelected = currentTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={cn(
                      'w-full rounded-xl border p-4 text-left transition-all',
                      isSelected
                        ? 'border-orange-500 bg-orange-50/60 ring-2 ring-orange-500/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-orange-600" />
                        <span className="font-mono text-xs font-bold text-slate-900">
                          #{t.id}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {t.productName}
                        </span>
                      </div>
                      <StatusPill
                        status={view.customerStatusLabel}
                        tone={
                          t.verticalStage === 'SANCTIONED'
                            ? 'emerald'
                            : t.verticalStage === 'REJECTED'
                            ? 'rose'
                            : 'orange'
                        }
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {formatINR(t.requestedAmount)} • {t.tenureMonths} mo
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Applied {t.milestones.appliedAt}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}

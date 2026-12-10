import React, { useState } from 'react';
import { Sparkles, RefreshCw, TrendingUp, ShieldCheck, Wallet } from 'lucide-react';
import { SpotlightCard, StatusPill } from '../aceternity/Primitives';
import { formatINR, formatTime } from '../../lib/utils';

export function Customer360Panel({ ticket, customer, onRefreshSummary, actorName }) {
  const [refreshing, setRefreshing] = useState(false);

  if (!ticket) return null;

  const handleRegenerate = () => {
    setRefreshing(true);
    setTimeout(() => {
      onRefreshSummary(ticket.id, actorName);
      setRefreshing(false);
    }, 350);
  };

  const confidenceTone =
    ticket.confidenceRate === 'Very High'
      ? 'emerald'
      : ticket.confidenceRate === 'High'
      ? 'orange'
      : 'amber';

  return (
    <SpotlightCard className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight text-slate-900">
              Customer Summary & AI Prediction
            </h3>
            <p className="text-xs text-slate-500">
              Customer 360° profile • Last updated {formatTime(ticket.aiSummaryGeneratedAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusPill
            status={`Confidence: ${ticket.confidenceRate} (${ticket.predictiveScore}%)`}
            tone={confidenceTone}
          />
        </div>
      </div>

      <div className="mt-4 space-y-3 text-sm">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-slate-700">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            AI Underwriting Summary
          </p>
          <p className="mt-1 leading-relaxed text-slate-800">{ticket.aiSummary}</p>
        </div>

        {customer && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/70 bg-white p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Wallet className="h-3.5 w-3.5 text-orange-600" />
                <span>Bank Statement (3mo avg)</span>
              </div>
              <p className="mt-1.5 text-base font-bold text-slate-900">
                {formatINR(customer.currentBalance)}
              </p>
              <p className="text-xs text-slate-500">
                Avg Monthly: {formatINR(customer.avgMonthlyBalance)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-white p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Previous Approvals</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {customer.previousApprovals.length === 0 ? (
                  <span className="text-xs text-slate-400">None yet</span>
                ) : (
                  customer.previousApprovals.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {item.year} {item.product} ({item.status})
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-white p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <TrendingUp className="h-3.5 w-3.5 text-amber-600" />
                <span>Risk & Cross-Sell</span>
              </div>
              <p className="mt-1.5 text-xs font-semibold text-slate-800">
                DTI: {customer.dtiRatio} • CIBIL {customer.creditScore}
              </p>
              <p className="mt-0.5 text-xs text-orange-700">
                Suggest: {customer.crossSellSuggestion}
              </p>
            </div>
          </div>
        )}

        <div className="pt-1">
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={refreshing}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50/70 px-4 py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-100/80 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Create Latest Summary Again</span>
          </button>
        </div>
      </div>
    </SpotlightCard>
  );
}

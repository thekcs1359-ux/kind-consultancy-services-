import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  IndianRupee,
  Landmark,
  Loader2,
  Lock,
  Plus,
  Rocket,
  Unlock,
  X,
} from 'lucide-react';
import type { CompanyOSState, CompanyProfile, RevenueLedgerEntry } from '../types/company';

interface GtmProfitWorkspaceProps {
  state: CompanyOSState;
  onGenerateGtm: (params: {
    mode: 'free_daily' | 'paid_scaled';
    dailyBudgetInr: number;
    focusOffer?: string;
  }) => Promise<void>;
  onActionGtm: (id: string, status: 'approved' | 'executed' | 'rejected') => Promise<void>;
  onAddLedgerEntry: (payload: {
    date: string;
    clientName: string;
    description: string;
    grossAmountInr: number;
    directCostInr: number;
    adSpendInr: number;
    gstAmountInr: number;
    settlementStatus: RevenueLedgerEntry['settlementStatus'];
    bankReference: string;
  }) => Promise<void>;
  onUpdateLedgerEntry: (
    id: string,
    updates: { settlementStatus?: RevenueLedgerEntry['settlementStatus']; bankReference?: string }
  ) => Promise<void>;
  onTogglePaidUnlock: (updates: Partial<CompanyProfile>) => Promise<void>;
  onOpenBlueprint: () => void;
  busyAction: string | null;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export const GtmProfitWorkspace: React.FC<GtmProfitWorkspaceProps> = ({
  state,
  onGenerateGtm,
  onActionGtm,
  onAddLedgerEntry,
  onUpdateLedgerEntry,
  onTogglePaidUnlock,
  onOpenBlueprint,
  busyAction,
}) => {
  const [mode, setMode] = useState<'free_daily' | 'paid_scaled'>('free_daily');
  const [dailyBudgetInr, setDailyBudgetInr] = useState<number>(500);
  const [focusOffer, setFocusOffer] = useState<string>('');
  const [copiedPlayKey, setCopiedPlayKey] = useState<string | null>(null);

  // Ledger form
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [grossAmountInr, setGrossAmountInr] = useState('');
  const [directCostInr, setDirectCostInr] = useState('');
  const [adSpendInr, setAdSpendInr] = useState('0');
  const [gstAmountInr, setGstAmountInr] = useState('0');
  const [settlementStatus, setSettlementStatus] =
    useState<RevenueLedgerEntry['settlementStatus']>('settled_in_bank');
  const [bankReference, setBankReference] = useState('');

  const monthlyTarget = state.company.monthlyNetTargetInr ?? 200000;
  const thresholdInr = state.company.adUnlockBankThresholdInr ?? 50000;
  const paidUnlocked = Boolean(state.company.paidAdsUnlocked);

  const financials = useMemo(() => {
    const entries = state.ledgerEntries || [];
    const settledEntries = entries.filter((e) => e.settlementStatus === 'settled_in_bank');
    const pendingEntries = entries.filter((e) => e.settlementStatus !== 'settled_in_bank');

    const settledNetProfitInr = settledEntries.reduce((s, e) => s + (e.netProfitInr || 0), 0);
    const totalNetProfitInr = entries.reduce((s, e) => s + (e.netProfitInr || 0), 0);
    const totalGrossInr = entries.reduce((s, e) => s + (e.grossAmountInr || 0), 0);
    const totalCostsInr = entries.reduce((s, e) => s + (e.directCostInr || 0) + (e.adSpendInr || 0), 0);
    const totalGstInr = entries.reduce((s, e) => s + (e.gstAmountInr || 0), 0);
    const pendingNetInr = pendingEntries.reduce((s, e) => s + (e.netProfitInr || 0), 0);
    const progressPct =
      monthlyTarget > 0 ? Math.min(100, Math.max(0, Math.round((settledNetProfitInr / monthlyTarget) * 100))) : 0;

    return {
      settledNetProfitInr,
      totalNetProfitInr,
      totalGrossInr,
      totalCostsInr,
      totalGstInr,
      pendingNetInr,
      progressPct,
    };
  }, [state.ledgerEntries, monthlyTarget]);

  const previewNet =
    Number(grossAmountInr || 0) -
    Number(directCostInr || 0) -
    Number(adSpendInr || 0) -
    Number(gstAmountInr || 0);

  const handleCopyPlay = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedPlayKey(key);
    setTimeout(() => setCopiedPlayKey(null), 2000);
  };

  const handleSubmitLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAddLedgerEntry({
      date: new Date().toISOString().slice(0, 10),
      clientName,
      description,
      grossAmountInr: Number(grossAmountInr || 0),
      directCostInr: Number(directCostInr || 0),
      adSpendInr: Number(adSpendInr || 0),
      gstAmountInr: Number(gstAmountInr || 0),
      settlementStatus,
      bankReference,
    });
    setClientName('');
    setDescription('');
    setGrossAmountInr('');
    setDirectCostInr('');
    setAdSpendInr('0');
    setGstAmountInr('0');
    setBankReference('');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGenerateGtm({
      mode: paidUnlocked ? mode : 'free_daily',
      dailyBudgetInr: mode === 'paid_scaled' && paidUnlocked ? dailyBudgetInr : 0,
      focusOffer: focusOffer.trim() || undefined,
    });
  };

  return (
    <div className="space-y-8">
      {/* 1. Net Profit & Bank Settlement Target Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="text-xs font-medium text-slate-500">Settled Net Profit in Bank</div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {formatInr(financials.settledNetProfitInr)}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Goal {formatInr(monthlyTarget)}/mo
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${financials.progressPct}%` }}
            />
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            {financials.progressPct}% of monthly net profit goal
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">Gross Billed & Pending Bank</div>
          <div className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatInr(financials.totalGrossInr)}
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            {formatInr(financials.pendingNetInr)} awaiting settlement
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">All Costs & GST Deducted</div>
          <div className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatInr(financials.totalCostsInr + financials.totalGstInr)}
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Costs {formatInr(financials.totalCostsInr)} · GST {formatInr(financials.totalGstInr)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="text-xs font-medium text-slate-500">Paid Promotion Guardrail</div>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                paidUnlocked ? 'text-blue-700' : 'text-emerald-700'
              }`}
            >
              {paidUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {paidUnlocked ? 'Paid Scale Unlocked' : '₹0 Free Daily Mode'}
            </span>
          </div>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onTogglePaidUnlock({ paidAdsUnlocked: !paidUnlocked })}
            className="w-full px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            {paidUnlocked ? 'Lock Back to ₹0 Free Only' : `Unlock Paid Ads (Target ≥ ${formatInr(thresholdInr)})`}
          </button>
        </div>
      </section>

      {/* 2. Proprietorship / Business Infrastructure Readiness */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-700" />
            <span>Business & Bank Settlement Stack ({state.company.companyName})</span>
          </div>
          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Entity: {state.company.entityType || 'Proprietorship / LLP'}</span>
            <span aria-hidden="true">·</span>
            <span>Domain: {state.company.websiteUrl || 'Not set'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">GSTIN: {state.company.gstNumber || 'Not entered'}</span>
            <span aria-hidden="true">·</span>
            <span>Bank: {state.company.bankAccountLabel || 'Current Account'}</span>
            {state.company.paymentLinkOrUpi && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Pay Path: {state.company.paymentLinkOrUpi}</span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenBlueprint}
          className="px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Edit GST / Bank / Target
        </button>
      </section>

      {/* 3. Gemini Brain Free Daily Ad & GTM Funnel Runner */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Gemini Brain: Free Daily Ad Run & Go-To-Market Funnel
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Runs daily at ₹0 ad spend first—coordinating free B2B listings, organic social hooks, and direct buyer outreach until verified profit sits in your Current Bank Account.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Promotion Mode</label>
            <select
              value={paidUnlocked ? mode : 'free_daily'}
              onChange={(e) => setMode(e.target.value as 'free_daily' | 'paid_scaled')}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
            >
              <option value="free_daily">Free Daily Ad Run (₹0 Budget)</option>
              <option value="paid_scaled" disabled={!paidUnlocked}>
                {paidUnlocked ? 'Paid Reinvestment Scale (INR Budget)' : 'Paid Scale (Locked — Verify Bank Profit First)'}
              </option>
            </select>
          </div>

          {paidUnlocked && mode === 'paid_scaled' && (
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Daily Budget (₹)</label>
              <input
                type="number"
                min={100}
                step={100}
                value={dailyBudgetInr}
                onChange={(e) => setDailyBudgetInr(Number(e.target.value || 0))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
              />
            </div>
          )}

          <div className={paidUnlocked && mode === 'paid_scaled' ? 'lg:col-span-4' : 'lg:col-span-6'}>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Today’s Product / Offer Focus (Optional)
            </label>
            <input
              type="text"
              value={focusOffer}
              onChange={(e) => setFocusOffer(e.target.value)}
              placeholder={`e.g., Export-grade Turmeric & Dehydrated Onion Trial Container to UAE buyers`}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="lg:col-span-3">
            <button
              type="submit"
              disabled={busyAction !== null}
              className="w-full px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {busyAction === 'gtm-generate' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Building GTM Run...
                </>
              ) : (
                <>
                  <Rocket className="w-3.5 h-3.5" />
                  Run Today’s Free GTM Plan
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Active GTM Campaigns List */}
      {state.gtmCampaigns.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
          <Rocket className="w-6 h-6 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-900">No Daily GTM Campaign Run Yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click “Run Today’s Free GTM Plan” above to have Gemini Brain build today’s ₹0 ad-spend buyer funnel and unit-economics path to {formatInr(monthlyTarget)}/month net profit.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {state.gtmCampaigns.map((camp) => (
            <article key={camp.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-mono">{camp.campaignDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-800">
                      {camp.mode === 'free_daily' ? '₹0 Free Daily Run' : `Paid Budget ${formatInr(camp.dailyBudgetInr)}/day`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-medium capitalize ${
                        camp.status === 'executed' || camp.status === 'approved'
                          ? 'text-emerald-700'
                          : camp.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {camp.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-1">{camp.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {camp.status === 'awaiting_approval' && (
                    <>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => onActionGtm(camp.id, 'approved')}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve Run
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => onActionGtm(camp.id, 'rejected')}
                        className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 rounded-md hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  )}
                  {camp.status === 'approved' && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => onActionGtm(camp.id, 'executed')}
                      className="px-3 py-1.5 text-xs font-medium text-emerald-700 border border-emerald-300 rounded-md hover:bg-emerald-50 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Today’s Run Executed
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-5 text-xs">
                {/* Unit Economics to ₹2,00,000/mo Net Target */}
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1">
                  <div className="font-semibold text-slate-900">
                    Unit Economics Path to {formatInr(monthlyTarget)}/Month Net Profit (After Costs)
                  </div>
                  <p className="text-slate-700 leading-relaxed">{camp.unitEconomicsToTarget}</p>
                </div>

                {/* 4-Stage GTM Funnel */}
                <div>
                  <div className="font-semibold text-slate-900 mb-2">Go-To-Market Conversion Funnel</div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    {camp.funnelStages.map((st, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-md p-3 space-y-1">
                        <div className="text-[11px] font-mono text-slate-500 flex items-center justify-between">
                          <span>Stage {idx + 1}</span>
                          {idx < camp.funnelStages.length - 1 && <ArrowRight className="w-3 h-3" />}
                        </div>
                        <div className="font-semibold text-slate-900">{st.stageName}</div>
                        <div className="text-slate-600">{st.mechanism}</div>
                        <div className="text-[11px] text-blue-700 font-medium pt-0.5">{st.conversionGoal}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4 Daily Free Ad / Outreach Channel Plays */}
                <div>
                  <div className="font-semibold text-slate-900 mb-2">Today’s Ready-to-Execute Channel Plays</div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {camp.channelPlays.map((play, idx) => {
                      const copyKey = `${camp.id}-${idx}`;
                      return (
                        <div key={idx} className="border border-slate-200 rounded-md p-4 space-y-2.5 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">{play.channelName}</span>
                              <span className="font-mono tabular-nums text-emerald-700 font-medium">
                                Spend: {formatInr(play.costInr)}
                              </span>
                            </div>
                            <div className="text-slate-500">Audience: {play.targetAudience}</div>
                            <div className="text-slate-700">
                              <span className="font-medium text-slate-900">Daily Action:</span> {play.dailyAction}
                            </div>
                            <pre className="bg-slate-50 border border-slate-200 rounded p-2.5 text-[11px] text-slate-800 whitespace-pre-wrap font-sans">
                              {play.adOrOutreachCopy}
                            </pre>
                            <div className="text-[11px] text-slate-600">
                              <span className="font-medium text-slate-800">Payment / Inquiry CTA:</span>{' '}
                              {play.ctaWithPaymentPath}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPlay(copyKey, `${play.adOrOutreachCopy}\n\n${play.ctaWithPaymentPath}`)
                            }
                            className="self-start px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedPlayKey === copyKey ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                Copied Copy
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy Ad / Outreach Text
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                  Gemini COO Note: {camp.geminiCooNotes}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 4. Real INR Order, Costs, GST & Bank Settlement Ledger */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-slate-700" />
              <span>Net Revenue & Current Bank Account Settlement Ledger</span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Log real verified orders, product/delivery costs, GST, and UTR references as money lands in your Current Account.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-700">
            Total Net Profit: {formatInr(financials.totalNetProfitInr)}
          </span>
        </div>

        {/* Add Real Transaction Form */}
        <form onSubmit={handleSubmitLedger} className="p-5 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Client / Buyer Name</label>
            <input
              type="text"
              required
              placeholder="Buyer or Company Name"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Invoice / Order Description</label>
            <input
              type="text"
              required
              placeholder="e.g., 5 MT Turmeric / Consulting Invoice #01"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Gross Received (₹)</label>
            <input
              type="number"
              min={0}
              required
              placeholder="0"
              value={grossAmountInr}
              onChange={(e) => setGrossAmountInr(e.target.value)}
              className="w-full px-3 py-2 font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Direct Costs / COGS (₹)</label>
            <input
              type="number"
              min={0}
              placeholder="0"
              value={directCostInr}
              onChange={(e) => setDirectCostInr(e.target.value)}
              className="w-full px-3 py-2 font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Marketing / Ad Spend (₹)</label>
            <input
              type="number"
              min={0}
              value={adSpendInr}
              onChange={(e) => setAdSpendInr(e.target.value)}
              className="w-full px-3 py-2 font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">GST Applicable (₹)</label>
            <input
              type="number"
              min={0}
              value={gstAmountInr}
              onChange={(e) => setGstAmountInr(e.target.value)}
              className="w-full px-3 py-2 font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Current Account Status</label>
            <select
              value={settlementStatus}
              onChange={(e) => setSettlementStatus(e.target.value as RevenueLedgerEntry['settlementStatus'])}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md"
            >
              <option value="settled_in_bank">Settled in Current Account</option>
              <option value="payment_received">Payment Received (Clearing)</option>
              <option value="invoiced">GST Invoiced (Unpaid)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">UTR / Bank Ref (Optional)</label>
            <input
              type="text"
              placeholder="NEFT/IMPS/SWIFT Ref"
              value={bankReference}
              onChange={(e) => setBankReference(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-slate-600 font-mono tabular-nums flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-slate-500" />
              Calculated Net Profit (Excluding All Costs):{' '}
              <span className={previewNet >= 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                {formatInr(Number.isNaN(previewNet) ? 0 : previewNet)}
              </span>
            </div>
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Verified Ledger Entry
            </button>
          </div>
        </form>

        {state.ledgerEntries.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No financial entries logged yet (₹0 reported). Log your first real buyer invoice or bank transfer above to track progress toward {formatInr(monthlyTarget)}/month net profit.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Buyer & Order</th>
                  <th className="py-3 px-4 font-medium text-right">Gross</th>
                  <th className="py-3 px-4 font-medium text-right">Costs + Ads</th>
                  <th className="py-3 px-4 font-medium text-right">GST</th>
                  <th className="py-3 px-4 font-medium text-right">Net Profit</th>
                  <th className="py-3 px-4 font-medium">Bank Status</th>
                  <th className="py-3 px-4 font-medium">Bank / UTR Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {state.ledgerEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{entry.clientName}</div>
                      <div className="text-slate-500">{entry.description}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatInr(entry.grossAmountInr)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {formatInr(entry.directCostInr + entry.adSpendInr)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {formatInr(entry.gstAmountInr)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        entry.netProfitInr >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {formatInr(entry.netProfitInr)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={entry.settlementStatus}
                        onChange={(e) =>
                          onUpdateLedgerEntry(entry.id, {
                            settlementStatus: e.target.value as RevenueLedgerEntry['settlementStatus'],
                          })
                        }
                        className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-800"
                      >
                        <option value="invoiced">Invoiced</option>
                        <option value="payment_received">Payment Received</option>
                        <option value="settled_in_bank">Settled in Bank</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {entry.bankReference || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

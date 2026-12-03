import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Send,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  CompanyOSState,
  DashboardItem,
  EmployeeId,
  PriorityLevel,
  TaskStatus,
} from '../types/company';

interface ExecutiveDashboardProps {
  state: CompanyOSState;
  onUpdateTask: (id: string, status: TaskStatus) => Promise<void>;
  onApproveSocial: (id: string, action: 'approve' | 'reject') => Promise<void>;
  onApproveInquiry: (id: string, action: 'approve_send' | 'resolve') => Promise<void>;
  onApproveDesign: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  onApproveGtm: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  onApprovePitch: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  onGenerateBriefing: (cadence: 'morning' | 'afternoon' | 'evening') => Promise<void>;
  onSendMobileSummary: () => Promise<{ deliveredExternally: boolean; message: string; summaryText: string }>;
  onNavigate: (
    tab: 'dashboard' | 'pitches' | 'website' | 'gtm' | 'research' | 'support' | 'designer' | 'social' | 'blueprint'
  ) => void;
  busyAction: string | null;
}

const EMPLOYEE_LABELS: Record<EmployeeId, string> = {
  brain: 'Gemini Brain (COO)',
  research: 'Research Analyst',
  support: 'Customer Support',
  designer: 'Graphic Designer',
  social: 'Social Media Manager',
};

const PRIORITY_SECTIONS: {
  level: PriorityLevel;
  title: string;
  subtitle: string;
}[] = [
  {
    level: 1,
    title: 'Priority 1 — Immediate Action Required',
    subtitle: 'Urgent complaints, high-value sales inquiries, and time-sensitive decisions.',
  },
  {
    level: 2,
    title: 'Priority 2 — Approval Required',
    subtitle: 'Customer email drafts, 3 daily social proposals, and marketing visuals awaiting CEO sign-off.',
  },
  {
    level: 3,
    title: 'Priority 3 — Revenue Opportunities',
    subtitle: 'Search-grounded market opportunities, qualified leads, and active pipeline deals.',
  },
  {
    level: 4,
    title: 'Priority 4 — Information',
    subtitle: 'Research summaries, competitor insights, and consolidated executive briefings.',
  },
  {
    level: 5,
    title: 'Priority 5 — Upcoming Tasks',
    subtitle: 'Follow-up reminders, scheduled workflows, and tomorrow’s priorities.',
  },
];

function StatusIndicator({ status, approvalRequired }: { status: TaskStatus; approvalRequired: boolean }) {
  if (status === 'completed' || status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {status === 'approved' ? 'Approved' : 'Completed'}
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
        <X className="w-3.5 h-3.5" />
        Rejected
      </span>
    );
  }
  if (status === 'awaiting_approval' || approvalRequired) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5" />
        CEO Approval Required
      </span>
    );
  }
  if (status === 'in_progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
        <TrendingUp className="w-3.5 h-3.5" />
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5" />
      Pending
    </span>
  );
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  state,
  onUpdateTask,
  onApproveSocial,
  onApproveInquiry,
  onApproveDesign,
  onApproveGtm,
  onApprovePitch,
  onGenerateBriefing,
  onSendMobileSummary,
  onNavigate,
  busyAction,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'approval' | 'open'>('open');
  const [employeeFilter, setEmployeeFilter] = useState<'all' | EmployeeId>('all');
  const [mobilePreview, setMobilePreview] = useState<{ message: string; summaryText: string } | null>(null);

  const metrics = useMemo(() => {
    const awaitingApproval = state.dashboardItems.filter(
      (i) => i.ceoApprovalRequired && (i.status === 'awaiting_approval' || i.status === 'pending')
    ).length;
    const activeOpportunities = state.opportunities.length;
    const pipelineUsd = state.opportunities.reduce((sum, o) => sum + (o.estimatedValueUsd || 0), 0);
    const realizedUsd = state.opportunities.reduce((sum, o) => sum + (o.realizedRevenueUsd || 0), 0);
    const settledNetInr = (state.ledgerEntries || [])
      .filter((l) => l.settlementStatus === 'settled_in_bank')
      .reduce((sum, l) => sum + (l.netProfitInr || 0), 0);
    const monthlyTargetInr = state.company.monthlyNetTargetInr ?? 200000;
    const testedIntegrations = state.integrations.filter((i) => i.tested).length;
    return {
      awaitingApproval,
      researchRuns: state.researchRuns.length,
      activeOpportunities,
      pipelineUsd,
      realizedUsd,
      settledNetInr,
      monthlyTargetInr,
      testedIntegrations,
      totalIntegrations: state.integrations.length,
    };
  }, [state]);

  const filteredItems = useMemo(() => {
    return state.dashboardItems.filter((item) => {
      if (filterMode === 'approval') {
        const needsDecision =
          item.ceoApprovalRequired && item.status !== 'approved' && item.status !== 'completed' && item.status !== 'rejected';
        if (!needsDecision) return false;
      } else if (filterMode === 'open') {
        if (item.status === 'completed' || item.status === 'rejected') return false;
      }
      if (employeeFilter !== 'all' && item.assignedEmployee !== employeeFilter) {
        return false;
      }
      return true;
    });
  }, [state.dashboardItems, filterMode, employeeFilter]);

  const latestBriefing = state.briefings[0];

  const handleQuickDecision = async (item: DashboardItem, decision: 'approve' | 'reject' | 'complete') => {
    if (item.linkedEntityType === 'social' && item.linkedEntityId) {
      await onApproveSocial(item.linkedEntityId, decision === 'reject' ? 'reject' : 'approve');
      return;
    }
    if (item.linkedEntityType === 'inquiry' && item.linkedEntityId) {
      await onApproveInquiry(item.linkedEntityId, decision === 'complete' ? 'resolve' : 'approve_send');
      return;
    }
    if (item.linkedEntityType === 'design' && item.linkedEntityId) {
      await onApproveDesign(item.linkedEntityId, decision === 'reject' ? 'rejected' : 'approved');
      return;
    }
    if (item.linkedEntityType === 'gtm' && item.linkedEntityId) {
      await onApproveGtm(item.linkedEntityId, decision === 'reject' ? 'rejected' : 'approved');
      return;
    }
    if (item.linkedEntityType === 'pitch' && item.linkedEntityId) {
      await onApprovePitch(item.linkedEntityId, decision === 'reject' ? 'rejected' : 'approved');
      return;
    }
    await onUpdateTask(
      item.id,
      decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'completed'
    );
  };

  const handleMobileDispatch = async () => {
    const res = await onSendMobileSummary();
    setMobilePreview({ message: res.message, summaryText: res.summaryText });
  };

  return (
    <div className="space-y-8">
      {/* Executive KPI Strip — Strictly backed by real persisted state */}
      <section aria-label="Operational Snapshot" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Awaiting CEO Approval</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.awaitingApproval}
            </span>
            <span className="text-xs text-slate-500">Priority 1–2 Queue</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Search-Grounded Runs</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.researchRuns}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('research')}
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Run Search
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Bank-Settled Net Profit</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              ₹{Math.round(metrics.settledNetInr).toLocaleString('en-IN')}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('gtm')}
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
            >
              Goal ₹{Math.round(metrics.monthlyTargetInr).toLocaleString('en-IN')}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Verified Integrations</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.testedIntegrations}/{metrics.totalIntegrations}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('blueprint')}
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Test Tools
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Central Brain Cadence & Mobile Command Actions */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-base font-semibold text-slate-900">
              Central Brain Daily Cadence & Phone Command
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {latestBriefing
                ? latestBriefing.executiveNarrative
                : 'No executive briefing synthesized yet. Run a Morning, Afternoon, or Evening briefing to consolidate all 4 employees’ real operational state.'}
            </p>
            {latestBriefing && (
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700 capitalize">{latestBriefing.cadence} Briefing</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {new Date(latestBriefing.generatedAt).toLocaleString()}
                </span>
                <span aria-hidden="true">·</span>
                <span>{latestBriefing.decisionsRequired.length} decisions required</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => onGenerateBriefing('morning')}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {busyAction === 'briefing-morning' ? 'Synthesizing...' : 'Morning Brief'}
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => onGenerateBriefing('evening')}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {busyAction === 'briefing-evening' ? 'Synthesizing...' : 'Evening Review'}
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleMobileDispatch}
              className="px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {busyAction === 'mobile-summary' ? 'Sending...' : 'Push Phone Summary'}
            </button>
          </div>
        </div>

        {mobilePreview && (
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
            <div className="text-xs font-medium text-slate-700">{mobilePreview.message}</div>
            <pre className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-md p-3 text-slate-700 whitespace-pre-wrap">
              {mobilePreview.summaryText}
            </pre>
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { id: 'open', label: 'Open Queue' },
              { id: 'approval', label: 'Approval Required' },
              { id: 'all', label: 'All History' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="emp-filter" className="text-xs text-slate-500 whitespace-nowrap">
            Owner:
          </label>
          <select
            id="emp-filter"
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value as 'all' | EmployeeId)}
            className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Employees</option>
            <option value="brain">Gemini Brain (COO)</option>
            <option value="research">Research Analyst</option>
            <option value="support">Customer Support</option>
            <option value="designer">Graphic Designer</option>
            <option value="social">Social Media Manager</option>
          </select>
        </div>
      </div>

      {/* Priority 1 to Priority 5 Sections */}
      <div className="space-y-6">
        {PRIORITY_SECTIONS.map((section) => {
          const items = filteredItems.filter((item) => item.priority === section.level);
          return (
            <section
              key={section.level}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 bg-slate-50/70">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    {section.level === 1 && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
                    {section.level === 2 && <FileCheck2 className="w-4 h-4 text-amber-600 shrink-0" />}
                    <span>{section.title}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{section.subtitle}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="px-5 py-6 text-xs text-slate-500">
                  No items currently in Priority {section.level} for this filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {items.map((item) => {
                    const isFinalized =
                      item.status === 'completed' || item.status === 'approved' || item.status === 'rejected';
                    return (
                      <div
                        key={item.id}
                        className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-slate-800">P{item.priority}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700">
                              {EMPLOYEE_LABELS[item.assignedEmployee]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator
                              status={item.status}
                              approvalRequired={item.ceoApprovalRequired}
                            />
                          </div>

                          <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                          <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                            {item.description}
                          </p>
                          <div className="text-xs text-slate-500">
                            <span className="font-medium text-slate-700">Next Action:</span>{' '}
                            {item.deadlineOrNextAction}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {item.linkedEntityType && (
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate(
                                  item.linkedEntityType === 'research' || item.linkedEntityType === 'opportunity'
                                    ? 'research'
                                    : item.linkedEntityType === 'inquiry'
                                    ? 'support'
                                    : item.linkedEntityType === 'design'
                                    ? 'designer'
                                    : item.linkedEntityType === 'social'
                                    ? 'social'
                                    : item.linkedEntityType === 'gtm'
                                    ? 'gtm'
                                    : item.linkedEntityType === 'pitch'
                                    ? 'pitches'
                                    : 'blueprint'
                                )
                              }
                              className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                            >
                              Inspect
                            </button>
                          )}

                          {!isFinalized && item.ceoApprovalRequired && (
                            <>
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => handleQuickDecision(item, 'approve')}
                                className="px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => handleQuickDecision(item, 'reject')}
                                className="px-3 py-2 text-xs font-medium text-rose-700 border border-rose-300 rounded-md hover:bg-rose-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {!isFinalized && !item.ceoApprovalRequired && (
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => handleQuickDecision(item, 'complete')}
                              className="px-3 py-2 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Mark Done
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};

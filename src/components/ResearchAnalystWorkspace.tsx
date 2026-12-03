import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  CompanyOSState,
  ResearchActionRecommendation,
  ResearchRun,
  ResearchWorkflowType,
} from '../types/company';

interface ResearchAnalystWorkspaceProps {
  state: CompanyOSState;
  onRunResearch: (params: {
    workflowType: ResearchWorkflowType;
    query: string;
    targetMarket: string;
    referenceUrls: string[];
  }) => Promise<void>;
  onPromoteOpportunity: (
    opportunity: ResearchActionRecommendation,
    sourceRunId: string,
    estimatedValueUsd: number
  ) => Promise<void>;
  onLoadRakeshPreset: () => Promise<void>;
  onCreateDesignFromBrief: (brief: string) => void;
  busyAction: string | null;
}

const AGENCY_SELF_PROMO_PRESETS: { label: string; workflow: ResearchWorkflowType; query: string }[] = [
  {
    label: 'Doctors, Lawyers & Solo Pros (Pune/Mumbai)',
    workflow: 'segments',
    query:
      'Independent doctors clinics, law firms, chartered accountants, and coaching institutes in Pune and Mumbai actively investing in digital growth and patient/client acquisition 2026',
  },
  {
    label: 'MSME, FMCG & BFSI Retainer Leads',
    workflow: 'opportunities',
    query:
      'Growing MSMEs, FMCG brands, and financial advisory firms in Maharashtra hiring boutique marketing and AI GTM agencies 2026',
  },
  {
    label: 'Zero-Credential Agency Trust & Pricing',
    workflow: 'competitors',
    query:
      'Top boutique B2B digital marketing agencies in Pune and Mumbai pricing retainers in INR and zero-risk pilot audit offers 2026',
  },
  {
    label: 'Executive Job Seekers & Personal Branding',
    workflow: 'opportunities',
    query:
      'Senior corporate professionals, founders, and artists paying for executive LinkedIn personal branding and placement outreach services in India 2026',
  },
];

const AMORA_EXPORTS_PRESETS: { label: string; workflow: ResearchWorkflowType; query: string }[] = [
  {
    label: 'GCC & UAE Importers (Onion, Garlic, Turmeric)',
    workflow: 'opportunities',
    query:
      'Active foodservice and wholesale agro importers in UAE and Saudi Arabia sourcing dehydrated white onion flakes, minced garlic, and high-curcumin turmeric from India 2026',
  },
  {
    label: 'USA & EU Organic Makhana / Spices Buyers',
    workflow: 'segments',
    query:
      'Specialty organic food importers and private label distributors in USA, UK, and Germany importing Indian jumbo popped makhana fox nuts and Alleppey turmeric',
  },
  {
    label: 'Eco Areca Palm Tableware Wholesalers',
    workflow: 'opportunities',
    query:
      'Sustainable hospitality distributors and eco-packaging wholesalers in Europe, USA, and Canada sourcing biodegradable areca palm leaf plates from India',
  },
  {
    label: 'Indian Agro Export Competitors & Trends',
    workflow: 'competitors',
    query:
      'APEDA registered Indian exporters of dehydrated onion, turmeric, basmati rice, and makhana FOB pricing and container export trends 2026',
  },
];

const CLIENT_VP_PRESETS: { label: string; workflow: ResearchWorkflowType; query: string }[] = [
  {
    label: 'VP Bancassurance Roles (Pune/Mumbai)',
    workflow: 'opportunities',
    query:
      'Vice President or Zonal Head Bancassurance and Strategic Alliances job openings in Mumbai and Pune at reputed Life Insurance companies 2026',
  },
  {
    label: 'VP Wealth / PMS / AIF Roles',
    workflow: 'opportunities',
    query:
      'Vice President Wealth Advisory HNI PMS AIF Distribution leadership openings in Pune and Mumbai 2026',
  },
  {
    label: 'BFSI Leadership Headhunters',
    workflow: 'segments',
    query:
      'Top executive search firms and BFSI recruitment agencies placing VP Insurance and Wealth Heads in Mumbai and Pune',
  },
  {
    label: 'Maharashtra Bancassurance Expansion',
    workflow: 'trends',
    query:
      'New bank and NBFC bancassurance partnerships in India Maharashtra creating VP distribution head roles 2026',
  },
];

const WORKFLOW_OPTIONS: {
  id: ResearchWorkflowType;
  label: string;
  defaultQuery: string;
}[] = [
  {
    id: 'morning_sweep',
    label: 'Full Morning Research Sweep',
    defaultQuery: 'Profitable B2B buyer demand and fast time-to-first-revenue export/commercial opportunities in 2026',
  },
  {
    id: 'opportunities',
    label: 'Top 5 Business Opportunities',
    defaultQuery: 'High-demand B2B wholesale buyer niches with fast first-order conversion',
  },
  {
    id: 'competitors',
    label: 'Top 5 Competitor & Pricing Insights',
    defaultQuery: 'Leading competitors pricing models, minimum order quantities, and positioning gaps',
  },
  {
    id: 'segments',
    label: 'Top 10 Customer Segments',
    defaultQuery: 'High-intent B2B importer, distributor, and enterprise buyer segments',
  },
  {
    id: 'trends',
    label: 'Emerging Trends & Partnerships',
    defaultQuery: 'Emerging trade demand, compliance shifts, and wholesale distribution partnership gaps',
  },
  {
    id: 'revenue_ideas',
    label: 'Top 3 Actionable Revenue Ideas',
    defaultQuery: 'Targeted commercial outreach offers that close a first paying B2B order within 14 days',
  },
];

export const ResearchAnalystWorkspace: React.FC<ResearchAnalystWorkspaceProps> = ({
  state,
  onRunResearch,
  onPromoteOpportunity,
  onLoadRakeshPreset,
  onCreateDesignFromBrief,
  busyAction,
}) => {
  const isAgencyMode =
    state.company.companyName.toLowerCase().includes('marketing') ||
    state.company.companyName.toLowerCase().includes('growth') ||
    state.company.targetIndustry.toLowerCase().includes('self-employed');

  const isAmora =
    !isAgencyMode &&
    (state.company.companyName.toLowerCase().includes('amora') ||
      (state.company.websiteUrl || '').toLowerCase().includes('amoraexports'));

  const activePresets = isAgencyMode
    ? AGENCY_SELF_PROMO_PRESETS
    : isAmora
    ? AMORA_EXPORTS_PRESETS
    : CLIENT_VP_PRESETS;

  const [workflowType, setWorkflowType] = useState<ResearchWorkflowType>('morning_sweep');
  const [query, setQuery] = useState<string>(
    isAgencyMode
      ? AGENCY_SELF_PROMO_PRESETS[0].query
      : isAmora
      ? AMORA_EXPORTS_PRESETS[0].query
      : WORKFLOW_OPTIONS[0].defaultQuery
  );
  const [targetMarket, setTargetMarket] = useState<string>(state.company.targetIndustry);
  const [urlsText, setUrlsText] = useState<string>(state.company.websiteUrl || '');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [copiedOpalId, setCopiedOpalId] = useState<string | null>(null);
  const [promotedTitles, setPromotedTitles] = useState<Record<string, boolean>>({});

  React.useEffect(() => {
    setTargetMarket(state.company.targetIndustry);
    if (state.company.websiteUrl) {
      setUrlsText(state.company.websiteUrl);
    }
    if (
      state.company.companyName.toLowerCase().includes('marketing') ||
      state.company.companyName.toLowerCase().includes('growth') ||
      state.company.targetIndustry.toLowerCase().includes('self-employed')
    ) {
      setQuery(AGENCY_SELF_PROMO_PRESETS[0].query);
    } else if (
      state.company.companyName.toLowerCase().includes('amora') ||
      (state.company.websiteUrl || '').toLowerCase().includes('amoraexports')
    ) {
      setQuery(AMORA_EXPORTS_PRESETS[0].query);
    }
  }, [state.company.companyName, state.company.targetIndustry, state.company.websiteUrl]);

  const activeRun: ResearchRun | undefined =
    state.researchRuns.find((r) => r.id === selectedRunId) || state.researchRuns[0];

  const handleSelectWorkflow = (id: ResearchWorkflowType) => {
    setWorkflowType(id);
    const match = WORKFLOW_OPTIONS.find((w) => w.id === id);
    if (match) setQuery(match.defaultQuery);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const referenceUrls = urlsText
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter((u) => u.startsWith('http'));
    await onRunResearch({ workflowType, query, targetMarket, referenceUrls });
    setSelectedRunId(null);
  };

  const handleCopyOpal = async (run: ResearchRun) => {
    const opalPayload = {
      tool: 'Google Opal (Free Tier)',
      workflowName: run.opalWorkflowSpec.workflowName,
      trigger: run.opalWorkflowSpec.trigger,
      inputs: {
        companyVision: state.company.vision,
        targetMarket: run.targetMarket,
        query: run.query,
      },
      steps: run.opalWorkflowSpec.steps,
      outputTarget: run.opalWorkflowSpec.outputTarget,
    };
    await navigator.clipboard.writeText(JSON.stringify(opalPayload, null, 2));
    setCopiedOpalId(run.id);
    setTimeout(() => setCopiedOpalId(null), 2000);
  };

  const handlePromote = async (opp: ResearchActionRecommendation, runId: string) => {
    await onPromoteOpportunity(opp, runId, 2500);
    setPromotedTitles((prev) => ({ ...prev, [opp.title]: true }));
  };

  const isRunning = busyAction === 'research-run';

  return (
    <div className="space-y-8">
      {/* Research Workflow Launcher */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Employee 1: AI Research Analyst — Live Search Workflow
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Powered by server-side Google Search grounding and optional URL Context inspection, paired with exportable Google Opal workflow specs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={onLoadRakeshPreset}
              className="px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              Load Rakesh Ranjan VP Campaign
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">
              {isAmora
                ? `Quick Market Presets — ${state.company.companyName}`
                : 'Quick Client Presets — Rakesh Ranjan (VP Pune / Mumbai)'}
            </div>
            <div className="flex flex-wrap gap-2">
              {activePresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setWorkflowType(preset.workflow);
                    setQuery(preset.query);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">Select Research Deliverable Workflow</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {WORKFLOW_OPTIONS.map((wf) => (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => handleSelectWorkflow(wf.id)}
                  className={`px-3.5 py-2.5 text-left text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    workflowType === wf.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {wf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label htmlFor="research-query" className="block text-xs font-medium text-slate-700 mb-1.5">
                Search Query / Intelligence Focus
              </label>
              <input
                id="research-query"
                type="text"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., B2B compliance automation demand and competitor pricing"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="target-market" className="block text-xs font-medium text-slate-700 mb-1.5">
                Target Industry / Segment
              </label>
              <input
                id="target-market"
                type="text"
                value={targetMarket}
                onChange={(e) => setTargetMarket(e.target.value)}
                placeholder="e.g., B2B SaaS, Healthcare Clinics, Logistics"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ref-urls" className="block text-xs font-medium text-slate-700 mb-1.5">
              Optional Competitor or Market URLs to Inspect (comma or newline separated)
            </label>
            <input
              id="ref-urls"
              type="text"
              value={urlsText}
              onChange={(e) => setUrlsText(e.target.value)}
              placeholder="https://example.com/pricing, https://competitor.com"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-500">
              All findings include live web citations. Zero fabricated metrics or synthetic leads.
            </span>
            <button
              type="submit"
              disabled={isRunning || busyAction !== null}
              className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running Live Search Grounding...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Run Search-Grounded Research
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Saved Runs History Selector + Active Findings */}
      {state.researchRuns.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
          <Globe className="w-6 h-6 text-slate-400 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900">No Research Runs Recorded Yet</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Execute your first search-grounded workflow above to populate real market opportunities, competitor pricing, customer segments, and verified web citations.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left History List */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">Research Deliverables</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {state.researchRuns.length}
              </span>
            </div>
            <div className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
              {state.researchRuns.map((run) => {
                const isSelected = activeRun?.id === run.id;
                return (
                  <button
                    key={run.id}
                    type="button"
                    onClick={() => setSelectedRunId(run.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700 capitalize">
                        {run.workflowType.replace('_', ' ')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(run.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-900 line-clamp-2">
                      {run.query}
                    </div>
                    <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
                      {run.opportunities.length} opps · {run.competitors.length} competitors ·{' '}
                      {run.groundingSources.length} sources
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Detailed Report */}
          {activeRun && (
            <div className="lg:col-span-8 space-y-6">
              {/* Executive Summary & Opal Spec */}
              <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">
                      {activeRun.targetMarket} ·{' '}
                      <span className="font-mono tabular-nums">
                        {new Date(activeRun.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mt-1">{activeRun.query}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onCreateDesignFromBrief(
                          `Infographic explaining commercial strategy for: ${activeRun.query}. Key finding: ${activeRun.executiveSummary.slice(
                            0,
                            200
                          )}`
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Send Brief to Designer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyOpal(activeRun)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {copiedOpalId === activeRun.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Opal Spec Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Opal Workflow
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{activeRun.executiveSummary}</p>

                {/* Google Opal Repeatable Workflow Blueprint */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="text-xs font-semibold text-slate-900 mb-2">
                    Google Opal Repeatable Workflow Spec — {activeRun.opalWorkflowSpec.workflowName}
                  </div>
                  <div className="text-xs text-slate-600 mb-2">
                    Trigger: {activeRun.opalWorkflowSpec.trigger} → Output:{' '}
                    {activeRun.opalWorkflowSpec.outputTarget}
                  </div>
                  <ol className="space-y-1 text-xs text-slate-700 list-decimal list-inside">
                    {activeRun.opalWorkflowSpec.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              </section>

              {/* Ranked Commercial Opportunities */}
              {activeRun.opportunities.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Ranked Revenue Opportunities (Commercial Viability Matrix)
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {activeRun.opportunities.map((opp, idx) => {
                      const alreadyPromoted =
                        promotedTitles[opp.title] ||
                        state.opportunities.some((o) => o.title === opp.title);
                      return (
                        <div key={idx} className="p-5 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                              <div className="text-xs text-slate-500">
                                Rank #{idx + 1} · Difficulty: {opp.executionDifficulty} · Scalability:{' '}
                                {opp.scalability} · First Revenue: {opp.timeToFirstRevenue}
                              </div>
                              <h5 className="text-sm font-semibold text-slate-900 mt-1">{opp.title}</h5>
                            </div>
                            <button
                              type="button"
                              disabled={alreadyPromoted || busyAction !== null}
                              onClick={() => handlePromote(opp, activeRun.id)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                                alreadyPromoted
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-900 text-white hover:bg-slate-800'
                              }`}
                            >
                              {alreadyPromoted ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  In Revenue Pipeline
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  Promote to Pipeline
                                </>
                              )}
                            </button>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">{opp.description}</p>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 text-xs">
                            <div>
                              <span className="font-medium text-slate-700">Target Customer:</span>{' '}
                              <span className="text-slate-600">{opp.targetCustomer}</span>
                            </div>
                            <div>
                              <span className="font-medium text-slate-700">Customer Pain Point:</span>{' '}
                              <span className="text-slate-600">{opp.customerPainPoint}</span>
                            </div>
                            <div>
                              <span className="font-medium text-slate-700">Market Demand:</span>{' '}
                              <span className="text-slate-600">{opp.marketDemand}</span>
                            </div>
                            <div>
                              <span className="font-medium text-slate-700">Potential Revenue:</span>{' '}
                              <span className="text-slate-600">{opp.potentialRevenue}</span>
                            </div>
                            <div>
                              <span className="font-medium text-slate-700">Est. CAC:</span>{' '}
                              <span className="text-slate-600">{opp.costOfAcquisition}</span>
                            </div>
                            <div>
                              <span className="font-medium text-slate-700">Competition:</span>{' '}
                              <span className="text-slate-600">{opp.competition}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Competitor Insights Table */}
              {activeRun.competitors.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                    <h4 className="text-sm font-semibold text-slate-900">Competitor Intelligence</h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 px-4 font-medium">Competitor</th>
                          <th className="py-2.5 px-4 font-medium">Business Model</th>
                          <th className="py-2.5 px-4 font-medium">Pricing</th>
                          <th className="py-2.5 px-4 font-medium">Exploitable Gap</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {activeRun.competitors.map((comp, i) => (
                          <tr key={i} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4 font-semibold text-slate-900 align-top">
                              {comp.name}
                              <div className="font-normal text-slate-500 mt-0.5">{comp.positioning}</div>
                            </td>
                            <td className="py-3 px-4 text-slate-700 align-top">{comp.businessModel}</td>
                            <td className="py-3 px-4 text-slate-700 align-top font-mono">{comp.pricing}</td>
                            <td className="py-3 px-4 text-slate-700 align-top">{comp.weaknessOrGap}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Customer Segments & Emerging Trends */}
              {(activeRun.segments.length > 0 || activeRun.trends.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {activeRun.segments.length > 0 && (
                    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                        <h4 className="text-sm font-semibold text-slate-900">Target Customer Segments</h4>
                      </div>
                      <div className="divide-y divide-slate-200">
                        {activeRun.segments.map((seg, i) => (
                          <div key={i} className="p-4 space-y-1 text-xs">
                            <div className="font-semibold text-slate-900">{seg.segmentName}</div>
                            <div className="text-slate-600">Pain: {seg.painPoint}</div>
                            <div className="text-slate-500">
                              Trigger: {seg.buyingTrigger} · Channel: {seg.acquisitionChannel} · WTP:{' '}
                              {seg.estimatedWillingnessToPay}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {activeRun.trends.length > 0 && (
                    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                        <h4 className="text-sm font-semibold text-slate-900">Emerging Trends & Signals</h4>
                      </div>
                      <ul className="divide-y divide-slate-200">
                        {activeRun.trends.map((trend, i) => (
                          <li key={i} className="p-4 text-xs text-slate-700 flex items-start gap-2">
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span>{trend}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              )}

              {/* Verified Grounding Sources */}
              <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <h4 className="text-sm font-semibold text-slate-900">
                  Verified Google Search Citations ({activeRun.groundingSources.length})
                </h4>
                {activeRun.groundingNote && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-md px-3.5 py-2.5 text-xs">
                    {activeRun.groundingNote}
                  </div>
                )}
                {activeRun.groundingSources.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No external web citation links returned for this query.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeRun.groundingSources.map((src, i) => (
                      <a
                        key={i}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700"
                      >
                        <span className="truncate font-medium">{src.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

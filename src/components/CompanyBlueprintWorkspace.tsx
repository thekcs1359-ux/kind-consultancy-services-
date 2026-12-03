import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  FlaskConical,
  Inbox,
  Loader2,
  RotateCcw,
  Save,
  ShieldAlert,
} from 'lucide-react';
import type { ChecklistItem, CompanyOSState, CompanyProfile } from '../types/company';

interface CompanyBlueprintWorkspaceProps {
  state: CompanyOSState;
  onUpdateCompany: (updates: Partial<CompanyProfile>) => Promise<void>;
  onLoadRakeshPreset: () => Promise<void>;
  onResetWorkspace: () => Promise<void>;
  onConfigureIntegration: (id: string, webhookUrl: string) => Promise<void>;
  onTestIntegration: (id: string, webhookUrl?: string) => Promise<void>;
  onUpdateChecklist: (id: string, status: ChecklistItem['status']) => Promise<void>;
  onGenerateBriefing: (cadence: 'morning' | 'afternoon' | 'evening') => Promise<void>;
  onOpenSupport?: () => void;
  busyAction: string | null;
}

const RESPONSIBILITY_MATRIX = [
  {
    employee: 'Employee 1: AI Research Analyst',
    title: 'Head of Market Research & Business Intelligence',
    tool: 'Google Opal (Free Tier) + Integrated Google Search API',
    deliverables:
      'Top 5 opportunities, Top 5 competitor insights, Top 10 segments, emerging trends, 3 ranked revenue ideas.',
    reporting: 'Submits grounded findings & Opal specs to Gemini Central Brain.',
  },
  {
    employee: 'Employee 2: AI Customer Support Executive',
    title: 'Customer Relationship & Support Manager',
    tool: 'Activepieces + Centralized CRM Database',
    deliverables:
      'Incoming inquiry triage, urgency scoring, CRM history logging, draft email replies, follow-up reminders.',
    reporting: 'Routes sensitive/commercial drafts to CEO Approval Queue (never auto-sends).',
  },
  {
    employee: 'Employee 3: AI Graphic Designer',
    title: 'Creative Design & Visual Communication Specialist',
    tool: 'Napkin AI (Free Tier) + Live SVG Visual Studio',
    deliverables:
      'Flowcharts, infographics, social visual cards, product explainers, campaign prototypes.',
    reporting: 'Submits visuals to Gemini for quality review, then to CEO for final approval.',
  },
  {
    employee: 'Employee 4: AI Social Media Manager',
    title: 'Social Media Strategy & Community Growth Manager',
    tool: 'Activepieces Social Automation',
    deliverables:
      '3 daily trend-backed post proposals with captions, hashtags, platform targeting, and visual previews.',
    reporting: 'Sends 3 daily proposals to CEO Queue; dispatches to Activepieces only after approval.',
  },
];

export const CompanyBlueprintWorkspace: React.FC<CompanyBlueprintWorkspaceProps> = ({
  state,
  onUpdateCompany,
  onLoadRakeshPreset,
  onResetWorkspace,
  onConfigureIntegration,
  onTestIntegration,
  onUpdateChecklist,
  onGenerateBriefing,
  onOpenSupport,
  busyAction,
}) => {
  const [companyForm, setCompanyForm] = useState<CompanyProfile>(state.company);
  const [webhookInputs, setWebhookInputs] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    state.integrations.forEach((i) => {
      map[i.id] = i.webhookUrl || '';
    });
    return map;
  });
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedInbound, setCopiedInbound] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const inboundEmailEndpoint =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/activepieces/email`
      : '/api/webhooks/activepieces/email';

  const handleCopyInbound = async () => {
    await navigator.clipboard.writeText(inboundEmailEndpoint);
    setCopiedInbound(true);
    setTimeout(() => setCopiedInbound(false), 2000);
  };

  React.useEffect(() => {
    setCompanyForm(state.company);
  }, [state.company]);

  React.useEffect(() => {
    const map: Record<string, string> = {};
    state.integrations.forEach((i) => {
      map[i.id] = i.webhookUrl || '';
    });
    setWebhookInputs(map);
  }, [state.integrations]);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateCompany(companyForm);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleConfirmReset = async () => {
    await onResetWorkspace();
    setConfirmReset(false);
  };

  return (
    <div className="space-y-8">
      {/* 1. CEO Company Vision & Operating Policy */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            {state.company.logoUrl && (
              <div className="bg-white border border-slate-200 rounded-md p-1.5 shrink-0">
                <img
                  src={state.company.logoUrl}
                  alt={`${state.company.companyName} logo`}
                  className="h-10 w-auto object-contain"
                />
              </div>
            )}
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Company Strategy, Vision &amp; Communication Policy
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                All 4 AI employees and Gemini Central Brain align every search, brief, and proposal to these CEO-defined parameters.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Strategy Saved
              </span>
            )}
            {(state.company.companyName.toLowerCase().includes('amora') ||
              (state.company.websiteUrl || '').toLowerCase().includes('amoraexports')) && (
              <a
                href="/assets/aistudio/AMORA_EXPORTS_LLP_COMPANY_PROFILE_cdb8868b.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                View Profile PDF
              </a>
            )}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={onLoadRakeshPreset}
              className="px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              Load Client: Rakesh Ranjan (VP Pune/Mumbai)
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleConfirmReset}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 rounded-md hover:bg-rose-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 rounded-md hover:bg-rose-50 disabled:opacity-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Start Fresh
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveCompany} className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Company Name</label>
            <input
              type="text"
              value={companyForm.companyName}
              onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Tagline / Positioning Line</label>
            <input
              type="text"
              placeholder="e.g., Navigating Success Together"
              value={companyForm.tagline || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, tagline: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Target Industry / Market</label>
            <input
              type="text"
              value={companyForm.targetIndustry}
              onChange={(e) => setCompanyForm({ ...companyForm, targetIndustry: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Brand Logo Asset Path / URL</label>
            <input
              type="text"
              placeholder="/assets/aistudio/..."
              value={companyForm.logoUrl || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, logoUrl: e.target.value })}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Company Website</label>
            <input
              type="url"
              placeholder="https://www.company.com"
              value={companyForm.websiteUrl || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, websiteUrl: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Official Business Email</label>
            <input
              type="email"
              placeholder="contact@company.com"
              value={companyForm.contactEmail || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, contactEmail: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Official Mobile / WhatsApp Number</label>
            <input
              type="tel"
              placeholder="+91 8459998093"
              value={companyForm.contactPhone || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, contactPhone: e.target.value })}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Primary Operating Cities / Regions</label>
            <input
              type="text"
              placeholder="e.g., Pune & Mumbai, Maharashtra"
              value={companyForm.operatingCities || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, operatingCities: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Entity Type (e.g. Proprietorship / LLP)</label>
            <input
              type="text"
              placeholder="Proprietorship / LLP"
              value={companyForm.entityType || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, entityType: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">GST Number (GSTIN)</label>
            <input
              type="text"
              placeholder="27XXXXX0000X1Z5"
              value={companyForm.gstNumber || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, gstNumber: e.target.value })}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Current Bank Account Label</label>
            <input
              type="text"
              placeholder="e.g., HDFC Current A/C · Settlement Ready"
              value={companyForm.bankAccountLabel || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, bankAccountLabel: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Payment Link / UPI / Wire Note (Optional)</label>
            <input
              type="text"
              placeholder="e.g., Razorpay link, UPI ID, or SWIFT/NEFT note"
              value={companyForm.paymentLinkOrUpi || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, paymentLinkOrUpi: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Monthly Net Profit Target (₹ Excl. All Costs)</label>
            <input
              type="number"
              min={0}
              step={10000}
              value={companyForm.monthlyNetTargetInr ?? 200000}
              onChange={(e) =>
                setCompanyForm({ ...companyForm, monthlyNetTargetInr: Number(e.target.value || 0) })
              }
              className="w-full px-3 py-2 font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Paid Ad Guardrail Policy</label>
            <select
              value={companyForm.paidAdsUnlocked ? 'unlocked' : 'free_only'}
              onChange={(e) =>
                setCompanyForm({ ...companyForm, paidAdsUnlocked: e.target.value === 'unlocked' })
              }
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="free_only">₹0 Free Daily Run Only (Until Bank Surplus Verified)</option>
              <option value="unlocked">Paid Ad Budget Unlocked by CEO</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Company Vision & Objective</label>
            <textarea
              rows={2}
              value={companyForm.vision}
              onChange={(e) => setCompanyForm({ ...companyForm, vision: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Core Product / Service Offering</label>
            <textarea
              rows={2}
              value={companyForm.coreOffering}
              onChange={(e) => setCompanyForm({ ...companyForm, coreOffering: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Primary Revenue Goal</label>
            <textarea
              rows={2}
              value={companyForm.revenueGoal}
              onChange={(e) => setCompanyForm({ ...companyForm, revenueGoal: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">
              Approved Communication & Approval Policy
            </label>
            <input
              type="text"
              value={companyForm.communicationPolicy}
              onChange={(e) => setCompanyForm({ ...companyForm, communicationPolicy: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Company Strategy
            </button>
          </div>
        </form>
      </section>

      {/* 2. Integrations & Live Connection Testing (Operating Rules 9 & 14) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <h3 className="text-base font-semibold text-slate-900">
            Integrations & Live Connection Verification
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Operating Rule 9: Never claim an automation is working until it has been individually connected and tested.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {state.integrations.map((intItem) => {
            const urlVal = webhookInputs[intItem.id] ?? intItem.webhookUrl ?? '';
            const needsWebhook =
              intItem.id !== 'int-gemini-search' && intItem.id !== 'int-napkin-ai';
            const hasValidUrl = urlVal.trim().startsWith('http');
            const isTesting = busyAction === `test-${intItem.id}`;

            return (
              <div key={intItem.id} className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{intItem.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{intItem.requiredFor}</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {intItem.tested ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Tested & Verified
                      </span>
                    ) : intItem.configured ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                        <Clock className="w-4 h-4" />
                        Configured — Untested
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <ShieldAlert className="w-4 h-4 text-slate-400" />
                        Not Connected
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={busyAction !== null || (needsWebhook && !hasValidUrl)}
                      onClick={() => onTestIntegration(intItem.id, needsWebhook ? urlVal.trim() : undefined)}
                      title={
                        needsWebhook && !hasValidUrl
                          ? 'Paste an https:// webhook URL first to test outbound delivery'
                          : 'Run live connection test'
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isTesting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <FlaskConical className="w-3.5 h-3.5" />
                          {needsWebhook && !hasValidUrl ? 'Paste URL to Test' : 'Test Connection'}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {intItem.id === 'int-activepieces-email' && (
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="text-xs font-medium text-slate-800">
                        1. Inbound Email Endpoint (paste this URL inside Activepieces → HTTP POST)
                      </div>
                      {onOpenSupport && (
                        <button
                          type="button"
                          onClick={onOpenSupport}
                          className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                        >
                          <Inbox className="w-3.5 h-3.5" />
                          Or paste emails directly in Support &amp; CRM
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-xs font-mono bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 truncate">
                        {inboundEmailEndpoint}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyInbound}
                        className="px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white rounded-md hover:bg-slate-50 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedInbound ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedInbound ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )}

                {needsWebhook && (
                  <div className="space-y-1">
                    {intItem.id === 'int-activepieces-email' && (
                      <div className="text-xs font-medium text-slate-700">
                        2. Optional Outbound Reply Webhook URL (from Activepieces Webhook Trigger)
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={urlVal}
                        onChange={(e) =>
                          setWebhookInputs((prev) => ({ ...prev, [intItem.id]: e.target.value }))
                        }
                        placeholder="https://cloud.activepieces.com/api/v1/webhooks/..."
                        className="flex-1 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => onConfigureIntegration(intItem.id, urlVal)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                      >
                        Save Webhook
                      </button>
                    </div>
                  </div>
                )}

                <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                  {intItem.setupInstructions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>

                {intItem.lastTestResult && (
                  <div className="text-xs font-mono bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-700">
                    Last check: {intItem.lastTestResult}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Org Structure & 4-Employee Responsibility Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <h3 className="text-base font-semibold text-slate-900">
            Organizational Structure & Responsibility Matrix
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            CEO (Final Authority) → Gemini Central Brain (COO Coordinator) → 4 Specialized AI Employees
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Primary Tool</th>
                <th className="py-3 px-4 font-medium">Daily Deliverables</th>
                <th className="py-3 px-4 font-medium">Reporting & Gate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {RESPONSIBILITY_MATRIX.map((row) => (
                <tr key={row.employee} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 align-top">
                    <div className="font-semibold text-slate-900">{row.employee}</div>
                    <div className="text-slate-500 mt-0.5">{row.title}</div>
                  </td>
                  <td className="py-3 px-4 align-top text-slate-700 font-medium">{row.tool}</td>
                  <td className="py-3 px-4 align-top text-slate-600">{row.deliverables}</td>
                  <td className="py-3 px-4 align-top text-slate-600">{row.reporting}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. 10-Step Prioritized Implementation Checklist */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              10-Step Implementation Checklist
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Track operational rollout from architecture to verified first revenue sprint.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-700">
            {state.checklist.filter((c) => c.status === 'completed').length}/{state.checklist.length} Complete
          </span>
        </div>
        <div className="divide-y divide-slate-200">
          {state.checklist.map((step) => (
            <div
              key={step.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-slate-900">
                  <span className="font-mono text-slate-500 mr-2">
                    {String(step.stepNumber).padStart(2, '0')}.
                  </span>
                  {step.title}
                </div>
                <div className="text-xs text-slate-600">{step.description}</div>
                <div className="text-[11px] text-slate-500">{step.notes}</div>
              </div>

              <select
                value={step.status}
                onChange={(e) =>
                  onUpdateChecklist(step.id, e.target.value as ChecklistItem['status'])
                }
                className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 shrink-0 self-start sm:self-center"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Consolidated Executive Briefings Archive */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Daily Operating Cadence Briefings
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Morning Business Intelligence · Afternoon Execution · Evening Performance Review
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['morning', 'afternoon', 'evening'] as const).map((cad) => (
              <button
                key={cad}
                type="button"
                disabled={busyAction !== null}
                onClick={() => onGenerateBriefing(cad)}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white hover:bg-slate-50 capitalize cursor-pointer"
              >
                + {cad}
              </button>
            ))}
          </div>
        </div>

        {state.briefings.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">
            No briefings synthesized yet. Click + Morning, + Afternoon, or + Evening above to generate a live executive report from current persisted data.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {state.briefings.map((b) => (
              <div key={b.id} className="p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 capitalize">
                    {b.cadence} Executive Briefing
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {new Date(b.generatedAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{b.executiveNarrative}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div>
                    <div className="font-semibold text-slate-800 mb-1">Decisions Required</div>
                    <ul className="list-disc list-inside text-slate-600 space-y-0.5">
                      {b.decisionsRequired.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800 mb-1">Bottlenecks</div>
                    <ul className="list-disc list-inside text-slate-600 space-y-0.5">
                      {b.bottlenecks.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800 mb-1">Tomorrow’s Priorities</div>
                    <ul className="list-disc list-inside text-slate-600 space-y-0.5">
                      {b.prioritiesForTomorrow.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Rule 12 Transparent Activity & Decision Log */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <h3 className="text-sm font-semibold text-slate-900">
            Transparent Activity & Decision Log (Rule 12)
          </h3>
        </div>
        <div className="divide-y divide-slate-200 max-h-80 overflow-y-auto">
          {state.decisionLog.map((entry) => (
            <div key={entry.id} className="px-5 py-3 text-xs flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div className="space-y-0.5">
                <div>
                  <span className="font-semibold text-slate-900">{entry.actor}</span>
                  <span className="mx-1.5 text-slate-400">·</span>
                  <span className="font-medium text-slate-800">{entry.action}</span>
                </div>
                <div className="text-slate-600">{entry.details}</div>
                <div className="text-[11px] text-slate-500">{entry.ruleCompliance}</div>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                {new Date(entry.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

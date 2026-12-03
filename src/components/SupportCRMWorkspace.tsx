import React, { useState } from 'react';
import {
  Check,
  Copy,
  Inbox,
  Loader2,
  Mail,
  Send,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { CompanyOSState, PipelineStage } from '../types/company';

interface SupportCRMWorkspaceProps {
  state: CompanyOSState;
  onSubmitInquiry: (payload: {
    customerName: string;
    customerEmail: string;
    companyName: string;
    subject: string;
    message: string;
  }) => Promise<void>;
  onActionInquiry: (
    id: string,
    action: 'approve_send' | 'resolve' | 'update_draft',
    draftReply?: string
  ) => Promise<void>;
  onUpdateOpportunity: (
    id: string,
    updates: {
      pipelineStage?: PipelineStage;
      estimatedValueUsd?: number;
      realizedRevenueUsd?: number;
      nextAction?: string;
    }
  ) => Promise<void>;
  busyAction: string | null;
}

const PIPELINE_STAGES: { id: PipelineStage; label: string }[] = [
  { id: 'identified', label: '1. Opportunity Identified' },
  { id: 'target_customer', label: '2. Target Customer' },
  { id: 'lead_gen', label: '3. Lead Generation' },
  { id: 'engaged', label: '4. Customer Engagement' },
  { id: 'sales_convo', label: '5. Sales Conversation' },
  { id: 'converted', label: '6. Converted (Paid)' },
  { id: 'retained', label: '7. Retained Client' },
];

export const SupportCRMWorkspace: React.FC<SupportCRMWorkspaceProps> = ({
  state,
  onSubmitInquiry,
  onActionInquiry,
  onUpdateOpportunity,
  busyAction,
}) => {
  const [subTab, setSubTab] = useState<'inbox' | 'pipeline'>('inbox');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [editedDrafts, setEditedDrafts] = useState<Record<string, string>>({});
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const webhookEndpoint =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/activepieces/email`
      : '/api/webhooks/activepieces/email';

  const handleCopyWebhook = async () => {
    await navigator.clipboard.writeText(webhookEndpoint);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmitInquiry({
      customerName,
      customerEmail,
      companyName,
      subject,
      message,
    });
    setCustomerName('');
    setCustomerEmail('');
    setCompanyName('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('inbox')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'inbox' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Support Inbox & Approval Queue ({state.inquiries.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pipeline')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'pipeline' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Centralized Revenue Pipeline ({state.opportunities.length})
          </button>
        </div>

        <div className="text-xs text-slate-500 font-mono">
          {state.company.contactEmail
            ? `Business Email: ${state.company.contactEmail} · Activepieces + CRM`
            : 'Primary Tool: Activepieces + Centralized CRM'}
        </div>
      </div>

      {subTab === 'inbox' ? (
        <div className="space-y-6">
          {/* Activepieces Webhook Setup & Intake Tester */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Activepieces Inbound Email Trigger
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Connect Gmail/IMAP in Activepieces to POST new emails to this endpoint. Gemini automatically categorizes urgency, logs CRM history, and drafts replies for CEO approval.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-slate-700">Webhook POST Endpoint</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-slate-800 truncate">
                    {webhookEndpoint}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedWebhook ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedWebhook ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-md p-2.5 text-slate-600 overflow-x-auto">
{`{
  "fromName": "Alex Rivera",
  "fromEmail": "alex@acme.io",
  "company": "Acme Ops",
  "subject": "AI workflow automation quote",
  "body": "Looking to automate 400 weekly support tickets..."
}`}
                </pre>
              </div>

              <form onSubmit={handleCreate} className="pt-3 border-t border-slate-200 space-y-3">
                <div className="text-xs font-semibold text-slate-900">
                  Log / Test Customer Inquiry Intake
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Customer Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <input
                    type="email"
                    required
                    placeholder="customer@company.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Company (optional)"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Email Subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Paste customer email message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="w-full px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {busyAction === 'support-intake' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Triaging & Drafting Reply...
                    </>
                  ) : (
                    <>
                      <Mail className="w-3.5 h-3.5" />
                      Ingest & Triage Inquiry
                    </>
                  )}
                </button>
              </form>
            </section>

            {/* Inquiry List */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Customer Inquiries & Draft Replies
                </h3>
                <span className="text-xs text-slate-500">
                  CEO approval mandatory before sending
                </span>
              </div>

              {state.inquiries.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Inbox className="w-6 h-6 text-slate-400 mx-auto" />
                  <div className="text-sm font-semibold text-slate-900">No Inquiries Logged Yet</div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Connect Activepieces Gmail trigger or submit a test inquiry on the left to watch Employee 2 categorize, extract requirements, and draft a CEO-gated reply.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {state.inquiries.map((inq) => {
                    const draftText = editedDrafts[inq.id] ?? inq.draftReply;
                    return (
                      <div key={inq.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">{inq.customerName}</span>
                            <span>&lt;{inq.customerEmail}&gt;</span>
                            <span aria-hidden="true">·</span>
                            <span>{inq.company}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700 capitalize">
                              {inq.category.replace('_', ' ')} ({inq.urgency})
                            </span>
                          </div>
                          {inq.sensitiveOrFinancial && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Sensitive / Commercial Gate
                            </span>
                          )}
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-900">{inq.subject}</div>
                          <p className="text-xs text-slate-600 mt-1">{inq.message}</p>
                        </div>

                        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1">
                          <div>
                            <span className="font-medium text-slate-800">Extracted Requirements:</span>{' '}
                            {inq.extractedRequirements}
                          </div>
                          <div className="font-mono tabular-nums text-slate-500">
                            Follow-up reminder: {new Date(inq.followUpAt).toLocaleString()} · Status:{' '}
                            {inq.status.replace('_', ' ')}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-slate-700">
                            Prepared Draft Reply (Editable by CEO)
                          </label>
                          <textarea
                            rows={4}
                            value={draftText}
                            onChange={(e) =>
                              setEditedDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busyAction !== null || inq.status === 'approved_to_send' || inq.status === 'resolved'}
                            onClick={() => onActionInquiry(inq.id, 'approve_send', draftText)}
                            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Approve & Dispatch Reply
                          </button>
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => onActionInquiry(inq.id, 'update_draft', draftText)}
                            className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                          >
                            Save Draft Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyAction !== null || inq.status === 'resolved'}
                            onClick={() => onActionInquiry(inq.id, 'resolve', draftText)}
                            className="px-3 py-2 text-xs font-medium text-emerald-700 border border-emerald-300 rounded-md hover:bg-emerald-50 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Mark Resolved
                          </button>
                          <a
                            href={`mailto:${encodeURIComponent(inq.customerEmail)}?subject=${encodeURIComponent(`Re: ${inq.subject}`)}&body=${encodeURIComponent(draftText)}`}
                            className="px-3 py-2 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Open in Mail App
                          </a>
                        </div>

                        {/* Interaction History */}
                        <div className="pt-2 border-t border-slate-200 space-y-1">
                          <div className="text-[11px] font-medium text-slate-500">Interaction History</div>
                          {inq.interactions.map((log, i) => (
                            <div key={i} className="text-[11px] text-slate-600 flex items-baseline gap-2">
                              <span className="font-mono tabular-nums text-slate-400 shrink-0">
                                {new Date(log.timestamp).toLocaleTimeString()}
                              </span>
                              <span className="font-medium text-slate-700 shrink-0">{log.actor}:</span>
                              <span>{log.note}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        /* Centralized Revenue Pipeline */
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Continuous Revenue Pipeline (Research → Conversion → Retention)
              </h3>
              <p className="text-xs text-slate-500">
                Promote search-grounded opportunities from the Research Analyst workspace to track deal progression and realized revenue.
              </p>
            </div>
          </div>

          {state.opportunities.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <TrendingUp className="w-6 h-6 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-900">Revenue Pipeline Empty</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Run a search-grounded Research Analyst workflow and click “Promote to Pipeline” on the highest-potential opportunity to start tracking conversion to first paying customer.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-3 px-4 font-medium">Opportunity</th>
                    <th className="py-3 px-4 font-medium">Time to Revenue</th>
                    <th className="py-3 px-4 font-medium">Pipeline Stage</th>
                    <th className="py-3 px-4 font-medium text-right">Est. Value ($)</th>
                    <th className="py-3 px-4 font-medium text-right">Realized ($)</th>
                    <th className="py-3 px-4 font-medium">Next Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.opportunities.map((opp) => (
                    <tr key={opp.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 align-top max-w-xs">
                        <div className="font-semibold text-slate-900">{opp.title}</div>
                        <div className="text-slate-500 mt-0.5 line-clamp-2">{opp.customerPainPoint}</div>
                      </td>
                      <td className="py-3 px-4 align-top font-mono text-slate-700 whitespace-nowrap">
                        {opp.timeToFirstRevenue}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <select
                          value={opp.pipelineStage}
                          onChange={(e) =>
                            onUpdateOpportunity(opp.id, {
                              pipelineStage: e.target.value as PipelineStage,
                            })
                          }
                          className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-800"
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 align-top text-right">
                        <input
                          type="number"
                          min={0}
                          step={100}
                          defaultValue={opp.estimatedValueUsd}
                          onBlur={(e) =>
                            onUpdateOpportunity(opp.id, {
                              estimatedValueUsd: Number(e.target.value || 0),
                            })
                          }
                          className="w-24 text-right font-mono tabular-nums border border-slate-300 rounded px-2 py-1"
                        />
                      </td>
                      <td className="py-3 px-4 align-top text-right">
                        <input
                          type="number"
                          min={0}
                          step={100}
                          defaultValue={opp.realizedRevenueUsd}
                          onBlur={(e) =>
                            onUpdateOpportunity(opp.id, {
                              realizedRevenueUsd: Number(e.target.value || 0),
                            })
                          }
                          className="w-24 text-right font-mono tabular-nums border border-slate-300 rounded px-2 py-1"
                        />
                      </td>
                      <td className="py-3 px-4 align-top text-slate-700 max-w-xs">
                        {opp.nextAction}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

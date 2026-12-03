import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  Globe,
  Inbox,
  LayoutDashboard,
  Loader2,
  Megaphone,
  Menu,
  PenTool,
  Rocket,
  Search,
  X,
} from 'lucide-react';
import { ClientPitchWorkspace } from './components/ClientPitchWorkspace';
import { CompanyBlueprintWorkspace } from './components/CompanyBlueprintWorkspace';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { GraphicDesignerWorkspace } from './components/GraphicDesignerWorkspace';
import { GtmProfitWorkspace } from './components/GtmProfitWorkspace';
import { PublicKcsWebsite } from './components/PublicKcsWebsite';
import { ResearchAnalystWorkspace } from './components/ResearchAnalystWorkspace';
import { SocialMediaWorkspace } from './components/SocialMediaWorkspace';
import { SupportCRMWorkspace } from './components/SupportCRMWorkspace';
import { WebsiteStudioWorkspace } from './components/WebsiteStudioWorkspace';
import type {
  AdSlotPosition,
  ChecklistItem,
  ClientAdSlot,
  ClientSegmentCategory,
  CompanyOSState,
  CompanyProfile,
  DesignFormat,
  PipelineStage,
  ResearchActionRecommendation,
  ResearchWorkflowType,
  RevenueLedgerEntry,
  TaskStatus,
} from './types/company';

type ActiveTab =
  | 'dashboard'
  | 'pitches'
  | 'website'
  | 'gtm'
  | 'research'
  | 'support'
  | 'designer'
  | 'social'
  | 'blueprint';

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Executive Dashboard', shortLabel: 'CEO Command', icon: LayoutDashboard },
  { id: 'website', label: 'Website & Ad Slots', shortLabel: 'Live Site · Client Ads', icon: Globe },
  { id: 'pitches', label: 'Client Pitch & Quotes', shortLabel: 'Trust, Audits & INR Quotes', icon: Briefcase },
  { id: 'gtm', label: 'GTM & Free Ads', shortLabel: '₹0 Ads · ₹2L Goal', icon: Rocket },
  { id: 'research', label: 'Research Analyst', shortLabel: 'Employee 1 · Search', icon: Search },
  { id: 'support', label: 'Support & CRM', shortLabel: 'Employee 2 · Activepieces', icon: Inbox },
  { id: 'designer', label: 'Graphic Designer', shortLabel: 'Employee 3 · Napkin AI', icon: PenTool },
  { id: 'social', label: 'Social Media', shortLabel: 'LinkedIn · Meta · X', icon: Megaphone },
  { id: 'blueprint', label: 'Blueprint & Setup', shortLabel: 'Org, GST & Tests', icon: Building2 },
];

async function apiJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with HTTP ${res.status}`);
  }
  return data as T;
}

export default function App() {
  const [state, setState] = useState<CompanyOSState | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pendingDesignBrief, setPendingDesignBrief] = useState<string | undefined>(undefined);
  const isPublicSitePath =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/site') || window.location.search.includes('site=1'));
  const [previewPublicSite, setPreviewPublicSite] = useState<boolean>(isPublicSitePath);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 4000);
  };

  const loadState = useCallback(async () => {
    try {
      const data = await apiJson<CompanyOSState>('/api/state');
      setState(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const runAction = async <T,>(actionKey: string, fn: () => Promise<T>): Promise<T | null> => {
    setErrorMsg(null);
    setBusyAction(actionKey);
    try {
      return await fn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      return null;
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateCompany = async (updates: Partial<CompanyProfile>) => {
    await runAction('company-save', async () => {
      const next = await apiJson<CompanyOSState>('/api/company', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setState(next);
      showToast('Company vision and operating policy updated.');
    });
  };

  const handleLoadRakeshPreset = async () => {
    await runAction('load-rakesh-preset', async () => {
      const next = await apiJson<CompanyOSState>('/api/campaigns/load-client-preset', {
        method: 'POST',
      });
      setState(next);
      showToast('Loaded Rakesh Ranjan VP Placement Campaign (Pune & Mumbai).');
    });
  };

  const handleResetWorkspace = async () => {
    await runAction('reset-workspace', async () => {
      const next = await apiJson<CompanyOSState>('/api/reset', {
        method: 'POST',
      });
      setState(next);
      setPendingDesignBrief(undefined);
      showToast('Workspace reset cleanly. You are starting fresh.');
    });
  };

  const handleRunResearch = async (params: {
    workflowType: ResearchWorkflowType;
    query: string;
    targetMarket: string;
    referenceUrls: string[];
  }) => {
    await runAction('research-run', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/research/run', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      setState(res.state);
      showToast('Live search-grounded research completed and logged to Executive Dashboard.');
    });
  };

  const handlePromoteOpportunity = async (
    opportunity: ResearchActionRecommendation,
    sourceRunId: string,
    estimatedValueUsd: number
  ) => {
    await runAction('promote-opp', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/opportunities/promote', {
        method: 'POST',
        body: JSON.stringify({ opportunity, sourceRunId, estimatedValueUsd }),
      });
      setState(res.state);
      showToast(`Promoted "${opportunity.title}" to Revenue Pipeline.`);
    });
  };

  const handleUpdateOpportunity = async (
    id: string,
    updates: {
      pipelineStage?: PipelineStage;
      estimatedValueUsd?: number;
      realizedRevenueUsd?: number;
      nextAction?: string;
    }
  ) => {
    await runAction(`opp-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/opportunities/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setState(next);
    });
  };

  const handleSubmitInquiry = async (payload: {
    customerName: string;
    customerEmail: string;
    companyName: string;
    subject: string;
    message: string;
  }) => {
    await runAction('support-intake', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/support/inquiries', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState(res.state);
      showToast('Inquiry triaged by Customer Support and queued for CEO approval.');
    });
  };

  const handleActionInquiry = async (
    id: string,
    action: 'approve_send' | 'resolve' | 'update_draft',
    draftReply?: string
  ) => {
    await runAction(`inq-${id}`, async () => {
      const res = await apiJson<{ dispatchDetail: string; state: CompanyOSState }>(
        `/api/support/inquiries/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ action, draftReply }),
        }
      );
      setState(res.state);
      showToast(res.dispatchDetail || 'Customer inquiry updated.');
    });
  };

  const handleGenerateDesign = async (brief: string, format: DesignFormat) => {
    await runAction('design-generate', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/designer/generate', {
        method: 'POST',
        body: JSON.stringify({ brief, format }),
      });
      setState(res.state);
      showToast('Visual concept generated and submitted for CEO approval.');
    });
  };

  const handleApproveDesign = async (id: string, status: 'approved' | 'rejected') => {
    await runAction(`design-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/designer/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setState(next);
      showToast(`Design concept ${status}.`);
    });
  };

  const handleGenerateDailySocial = async (
    platformFocus: 'all_kcs' | 'balanced' | 'Meta' | 'Instagram' | 'LinkedIn' | 'X' = 'all_kcs'
  ) => {
    await runAction('social-generate', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/social/generate-daily', {
        method: 'POST',
        body: JSON.stringify({ platformFocus }),
      });
      setState(res.state);
      showToast('3 daily social proposals generated and held in CEO Approval Queue.');
    });
  };

  const handleActionSocial = async (
    id: string,
    action: 'approve' | 'reject' | 'edit',
    proposedCaption?: string
  ) => {
    await runAction(`social-${id}`, async () => {
      const res = await apiJson<{ dispatchNote: string; state: CompanyOSState }>(`/api/social/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, proposedCaption }),
      });
      setState(res.state);
      showToast(res.dispatchNote || 'Social proposal updated.');
    });
  };

  const handleUpdateTask = async (id: string, status: TaskStatus) => {
    await runAction(`task-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/dashboard/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setState(next);
    });
  };

  const handleGenerateBriefing = async (cadence: 'morning' | 'afternoon' | 'evening') => {
    await runAction(`briefing-${cadence}`, async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/brain/briefing', {
        method: 'POST',
        body: JSON.stringify({ cadence }),
      });
      setState(res.state);
      showToast(`Consolidated ${cadence} briefing synthesized by Gemini Central Brain.`);
    });
  };

  const handleSendMobileSummary = async () => {
    const res = await runAction('mobile-summary', async () => {
      return apiJson<{ deliveredExternally: boolean; message: string; summaryText: string }>(
        '/api/notifications/send-summary',
        { method: 'POST' }
      );
    });
    return (
      res || {
        deliveredExternally: false,
        message: 'Failed to generate summary.',
        summaryText: '',
      }
    );
  };

  const handleConfigureIntegration = async (id: string, webhookUrl: string) => {
    await runAction(`cfg-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/integrations/${id}/configure`, {
        method: 'POST',
        body: JSON.stringify({ webhookUrl }),
      });
      setState(next);
      showToast('Webhook saved. Run Test Connection to verify.');
    });
  };

  const handleTestIntegration = async (id: string, webhookUrl?: string) => {
    await runAction(`test-${id}`, async () => {
      const res = await apiJson<{ resultMsg: string; state: CompanyOSState }>(
        `/api/integrations/${id}/test`,
        {
          method: 'POST',
          body: JSON.stringify(webhookUrl ? { webhookUrl } : {}),
        }
      );
      setState(res.state);
      showToast(res.resultMsg);
    });
  };

  const handleUpdateChecklist = async (id: string, status: ChecklistItem['status']) => {
    await runAction(`chk-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/checklist/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setState(next);
    });
  };

  const handleGenerateGtm = async (params: {
    mode: 'free_daily' | 'paid_scaled';
    dailyBudgetInr: number;
    focusOffer?: string;
  }) => {
    await runAction('gtm-generate', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/gtm/generate-daily', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      setState(res.state);
      showToast('Gemini Brain generated today’s GTM & Free-Ad plan.');
    });
  };

  const handleActionGtm = async (id: string, status: 'approved' | 'executed' | 'rejected') => {
    await runAction(`gtm-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/gtm/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setState(next);
      showToast(`GTM campaign marked ${status}.`);
    });
  };

  const handleAddLedgerEntry = async (payload: {
    date: string;
    clientName: string;
    description: string;
    grossAmountInr: number;
    directCostInr: number;
    adSpendInr: number;
    gstAmountInr: number;
    settlementStatus: RevenueLedgerEntry['settlementStatus'];
    bankReference: string;
  }) => {
    await runAction('finance-add', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/finance/entries', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState(res.state);
      showToast('Ledger entry recorded toward ₹2,00,000/month net profit goal.');
    });
  };

  const handleUpdateLedgerEntry = async (
    id: string,
    updates: { settlementStatus?: RevenueLedgerEntry['settlementStatus']; bankReference?: string }
  ) => {
    await runAction(`finance-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/finance/entries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setState(next);
    });
  };

  const handleActivateAgencyMode = async () => {
    await runAction('agency-mode', async () => {
      const next = await apiJson<CompanyOSState>('/api/campaigns/load-agency-self-promo', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setState(next);
      showToast('Switched to Self-Promotion Marketing Agency mode cleanly.');
    });
  };

  const handleGeneratePitch = async (params: {
    segmentCategory: ClientSegmentCategory;
    personaRole: string;
    prospectName: string;
    prospectWebsiteOrProfile?: string;
    geography: string;
    notes?: string;
  }) => {
    await runAction('pitch-generate', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/pitches/generate', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      setState(res.state);
      showToast('Client Diagnostic Audit & 3-Tier INR Quotation generated for CEO approval.');
    });
  };

  const handleActionPitch = async (id: string, status: 'approved' | 'sent' | 'won' | 'rejected') => {
    await runAction(`pitch-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/pitches/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setState(next);
      showToast(`Client proposal marked ${status}.`);
    });
  };

  const handleCreateAdSlot = async (payload: {
    slotPosition: AdSlotPosition;
    clientName: string;
    industryOrCity: string;
    headline: string;
    offerCopy: string;
    ctaLabel: string;
    ctaUrlOrContact: string;
    creativeImageUrl?: string;
    monthlyFeeInr: number;
    publishImmediately: boolean;
  }) => {
    await runAction('ad-create', async () => {
      const res = await apiJson<{ state: CompanyOSState }>('/api/ad-slots', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState(res.state);
      showToast(
        payload.publishImmediately
          ? `Client Ad Slot for ${payload.clientName} is now LIVE on your website.`
          : `Client Ad Slot for ${payload.clientName} added to approval queue.`
      );
    });
  };

  const handleUpdateAdSlot = async (id: string, updates: Partial<ClientAdSlot>) => {
    await runAction(`ad-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/ad-slots/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setState(next);
      showToast('Client Ad Slot updated.');
    });
  };

  const handleDeleteAdSlot = async (id: string) => {
    await runAction(`ad-del-${id}`, async () => {
      const next = await apiJson<CompanyOSState>(`/api/ad-slots/${id}`, {
        method: 'DELETE',
      });
      setState(next);
      showToast('Client Ad Slot removed.');
    });
  };

  const handleTrackAdClick = async (slotId: string) => {
    const res = await apiJson<{ ok: boolean; adSlots: ClientAdSlot[] }>(`/api/ad-slots/${slotId}/track-click`, {
      method: 'POST',
    }).catch(() => null);
    if (res?.adSlots) {
      setState((prev) => (prev ? { ...prev, adSlots: res.adSlots } : prev));
    }
  };

  const handleSubmitPublicInquiry = async (payload: {
    name: string;
    email: string;
    phoneOrCompany: string;
    interestType: string;
    message: string;
  }) => {
    await apiJson<{ ok: boolean }>('/api/public/inquiry', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await loadState();
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  if (!state) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 max-w-md w-full space-y-3 text-center">
          {errorMsg ? (
            <>
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
              <div className="text-sm font-semibold text-slate-900">Unable to Load Operating System</div>
              <p className="text-xs text-slate-600">{errorMsg}</p>
              <button
                type="button"
                onClick={loadState}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                Retry
              </button>
            </>
          ) : (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-slate-700 mx-auto" />
              <div className="text-sm font-medium text-slate-700">Loading Meridian Ops...</div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (previewPublicSite) {
    return (
      <PublicKcsWebsite
        state={state}
        onTrackAdClick={handleTrackAdClick}
        onSubmitPublicInquiry={handleSubmitPublicInquiry}
        onBackToOS={isPublicSitePath ? undefined : () => setPreviewPublicSite(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-14 px-5 flex items-center border-b border-slate-200">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Meridian Ops
          </span>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{item.label}</div>
                  <div
                    className={`text-[11px] truncate ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {item.shortLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs space-y-2">
          {state.company.logoUrl && (
            <div className="bg-white border border-slate-200 rounded p-2 flex items-center justify-center">
              <img
                src={state.company.logoUrl}
                alt={`${state.company.companyName} logo`}
                className="max-h-10 w-auto object-contain"
              />
            </div>
          )}
          <div className="font-semibold text-slate-900 truncate">{state.company.companyName}</div>
          {state.company.tagline && (
            <div className="text-[11px] text-slate-500 truncate">{state.company.tagline}</div>
          )}
          <div className="text-slate-500 truncate">Role: Founder &amp; CEO</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold text-slate-900">Meridian Ops</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-md text-left cursor-pointer ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="text-sm font-medium">{item.label}</div>
                      <div className={`text-xs ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        {item.shortLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Header Contract */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-2 -ml-2 text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 truncate">
              <span className="hidden sm:inline">{state.company.companyName} / </span>
              <span className="font-semibold text-slate-900">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewPublicSite(true)}
              className="px-3 py-2 text-xs font-medium text-slate-800 border border-slate-300 bg-white rounded-md hover:bg-slate-50 whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-teal-700" />
              Live Website
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('research')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              New Research Run
            </button>
          </div>
        </header>

        {/* Feedback Alerts */}
        {(errorMsg || toastMsg) && (
          <div className="px-4 sm:px-6 pt-4 max-w-6xl w-full mx-auto space-y-2">
            {errorMsg && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 text-rose-900 rounded-md px-4 py-3 text-xs flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="text-rose-700 hover:text-rose-900 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {toastMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-md px-4 py-2.5 text-xs flex items-center justify-between gap-3">
                <span>{toastMsg}</span>
                <button
                  type="button"
                  onClick={() => setToastMsg(null)}
                  className="text-emerald-700 hover:text-emerald-900 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Active Workspace View */}
        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <ExecutiveDashboard
              state={state}
              onUpdateTask={handleUpdateTask}
              onApproveSocial={(id, action) => handleActionSocial(id, action)}
              onApproveInquiry={(id, action) => handleActionInquiry(id, action)}
              onApproveDesign={handleApproveDesign}
              onApproveGtm={(id, status) => handleActionGtm(id, status)}
              onApprovePitch={(id, status) => handleActionPitch(id, status)}
              onGenerateBriefing={handleGenerateBriefing}
              onSendMobileSummary={handleSendMobileSummary}
              onNavigate={handleSelectTab}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'website' && (
            <WebsiteStudioWorkspace
              state={state}
              onCreateAdSlot={handleCreateAdSlot}
              onUpdateAdSlot={handleUpdateAdSlot}
              onDeleteAdSlot={handleDeleteAdSlot}
              onPreviewLiveSite={() => setPreviewPublicSite(true)}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'pitches' && (
            <ClientPitchWorkspace
              state={state}
              onGeneratePitch={handleGeneratePitch}
              onActionPitch={handleActionPitch}
              onActivateAgencyMode={handleActivateAgencyMode}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'gtm' && (
            <GtmProfitWorkspace
              state={state}
              onGenerateGtm={handleGenerateGtm}
              onActionGtm={handleActionGtm}
              onAddLedgerEntry={handleAddLedgerEntry}
              onUpdateLedgerEntry={handleUpdateLedgerEntry}
              onTogglePaidUnlock={handleUpdateCompany}
              onOpenBlueprint={() => handleSelectTab('blueprint')}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'research' && (
            <ResearchAnalystWorkspace
              state={state}
              onRunResearch={handleRunResearch}
              onPromoteOpportunity={handlePromoteOpportunity}
              onLoadRakeshPreset={handleLoadRakeshPreset}
              onCreateDesignFromBrief={(brief) => {
                setPendingDesignBrief(brief);
                handleSelectTab('designer');
              }}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'support' && (
            <SupportCRMWorkspace
              state={state}
              onSubmitInquiry={handleSubmitInquiry}
              onActionInquiry={handleActionInquiry}
              onUpdateOpportunity={handleUpdateOpportunity}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'designer' && (
            <GraphicDesignerWorkspace
              state={state}
              initialBrief={pendingDesignBrief}
              onGenerateDesign={handleGenerateDesign}
              onApproveDesign={handleApproveDesign}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'social' && (
            <SocialMediaWorkspace
              state={state}
              onGenerateDaily={handleGenerateDailySocial}
              onActionPost={handleActionSocial}
              busyAction={busyAction}
            />
          )}

          {activeTab === 'blueprint' && (
            <CompanyBlueprintWorkspace
              state={state}
              onUpdateCompany={handleUpdateCompany}
              onLoadRakeshPreset={handleLoadRakeshPreset}
              onResetWorkspace={handleResetWorkspace}
              onConfigureIntegration={handleConfigureIntegration}
              onTestIntegration={handleTestIntegration}
              onUpdateChecklist={handleUpdateChecklist}
              onGenerateBriefing={handleGenerateBriefing}
              onOpenSupport={() => handleSelectTab('support')}
              busyAction={busyAction}
            />
          )}
        </main>
      </div>
    </div>
  );
}

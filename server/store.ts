import fs from 'fs/promises';
import path from 'path';
import type { CompanyOSState } from '../src/types/company.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'company-store.json');

function createInitialState(): CompanyOSState {
  const now = new Date().toISOString();
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');

  return {
    company: {
      companyName: 'Kind Consultancy Services (KCS)',
      logoUrl: '/assets/aistudio/Screenshot_2025-07-17_130040_e184b405.png',
      tagline: 'Navigating Success Together',
      websiteUrl: 'https://www.thekcs.in',
      contactEmail: 'accounts@thekcs.in',
      contactPhone: '+91 8459998093',
      operatingCities: 'Pune & Mumbai, Maharashtra',
      entityType: 'Proprietorship / Consultancy',
      gstNumber: '',
      bankAccountLabel: 'Current Account Configured',
      paymentLinkOrUpi: '',
      monthlyNetTargetInr: 200000,
      paidAdsUnlocked: false,
      adUnlockBankThresholdInr: 50000,
      vision:
        'Establish Kind Consultancy Services (KCS) as a premier AI-powered Marketing, Market Intelligence & GTM Growth Agency—earning client trust through live custom market/competitor diagnostics, zero fake claims, and measurable revenue outcomes.',
      targetIndustry:
        '1) Individuals (CXO/Executive Job Search Branding) · 2) Self-Employed (Entrepreneurs, Actors, Lawyers, Doctors, Teachers) · 3) Corporates & MSMEs (Finance, Insurance, Tech, FMCG)',
      coreOffering:
        'End-to-End Marketing & GTM Advisory: Live Market/Geography & Competitor Audits, Executive & Professional Brand Positioning, Client Ad Slot Placements, Daily Social Growth (LinkedIn, Meta, X), and Inbound CRM Execution.',
      revenueGoal:
        'Generate ₹2,00,000/month net revenue (excluding all costs) deposited into Current Bank Account.',
      communicationPolicy:
        'CEO approval is mandatory before sending any client quotation, sensitive/financial message, or outbound social communication.',
      updatedAt: now,
    },
    dashboardItems: [
      {
        id: 'task-init-1',
        priority: 1,
        title: 'Review Company Vision & Target Market',
        description: 'Confirm company vision, target industry, and core offering so the Research Analyst runs grounded market searches against your exact commercial focus.',
        assignedEmployee: 'brain',
        deadlineOrNextAction: 'Update Company Profile or run first Morning Research Sweep',
        status: 'pending',
        ceoApprovalRequired: true,
        category: 'Strategy',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-init-2',
        priority: 5,
        title: 'Run Initial Search-Grounded Market Sweep',
        description: 'Execute Research Analyst Workflow 6 (Full Morning Sweep) via integrated Google Search grounding to surface real opportunities, competitors, and target segments.',
        assignedEmployee: 'research',
        deadlineOrNextAction: 'Open Research Analyst tab and run live search workflow',
        status: 'pending',
        ceoApprovalRequired: false,
        category: 'Market Research',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-init-3',
        priority: 5,
        title: 'Connect & Test External Automation Webhooks',
        description: 'Configure Activepieces webhook URL and mobile notification webhook (Telegram/Email) in Integrations before enabling automated distribution.',
        assignedEmployee: 'brain',
        deadlineOrNextAction: 'Test each workflow individually per Operating Rule 9',
        status: 'pending',
        ceoApprovalRequired: true,
        category: 'Operations',
        createdAt: now,
        updatedAt: now,
      },
    ],
    researchRuns: [],
    opportunities: [],
    inquiries: [],
    designs: [],
    socialProposals: [],
    gtmCampaigns: [],
    clientPitches: [],
    adSlots: [],
    ledgerEntries: [],
    briefings: [],
    integrations: [
      {
        id: 'int-gemini-search',
        name: 'Integrated Search API (Gemini Search Grounding)',
        tool: 'Google Search Grounding',
        category: 'research',
        requiredFor: 'Employee 1: AI Research Analyst (live market, competitor, trend & lead discovery)',
        freeTierAvailable: true,
        configured: hasGeminiKey,
        tested: false,
        webhookUrl: '',
        setupInstructions: [
          'Uses server-side @google/genai SDK with Google Search grounding tool enabled.',
          'Returns verified web groundingChunks URLs alongside structured opportunity analysis.',
          'Click "Test Connection" to verify live search grounding response.',
        ],
      },
      {
        id: 'int-google-opal',
        name: 'Automated Research Pipeline (Built-In / Optional Scheduler)',
        tool: 'Built-In Gemini Workflow (or External Webhook)',
        category: 'research',
        requiredFor: 'Employee 1: Repeatable research pipelines (Google Opal was retired Nov 17, 2026)',
        freeTierAvailable: true,
        configured: false,
        tested: false,
        webhookUrl: '',
        setupInstructions: [
          'Note: Google Opal (opal.google) was shut down by Google on Nov 17, 2026 — you do not need an Opal account.',
          'Employee 1 runs the full multi-step research pipeline directly inside the Research Analyst tab using your live Gemini Search API.',
          'Optional: Only paste a webhook URL below if you want to bridge an external scheduler (such as Activepieces Schedule or Google Apps Script).',
        ],
      },
      {
        id: 'int-activepieces-email',
        name: 'Activepieces Email & CRM Trigger',
        tool: 'Activepieces',
        category: 'automation',
        requiredFor: 'Employee 2: Incoming email monitoring, categorization & CRM sync',
        freeTierAvailable: true,
        configured: false,
        tested: false,
        webhookUrl: '',
        setupInstructions: [
          'In Activepieces (free tier), create a Flow: Trigger = New Email (Gmail/IMAP) -> Action = HTTP POST to this server at /api/webhooks/activepieces/email.',
          'Optionally paste an Activepieces Outbound Reply Webhook URL below to dispatch CEO-approved email replies.',
          'Run a test ping before activating live inbox automation.',
        ],
      },
      {
        id: 'int-activepieces-social',
        name: 'Activepieces Social Publishing Flow',
        tool: 'Activepieces',
        category: 'automation',
        requiredFor: 'Employee 4: Scheduled publishing of CEO-approved social media posts',
        freeTierAvailable: true,
        configured: false,
        tested: false,
        webhookUrl: '',
        setupInstructions: [
          'In Activepieces, create a Flow: Trigger = Webhook -> Branches by platform (LinkedIn, X, Instagram) -> Create Post.',
          'Paste the Activepieces Webhook URL below. Posts only dispatch after explicit CEO approval.',
        ],
      },
      {
        id: 'int-napkin-ai',
        name: 'Napkin AI / Visual Studio',
        tool: 'Napkin AI',
        category: 'design',
        requiredFor: 'Employee 3: Rapid flowcharts, infographics, and visual explainers',
        freeTierAvailable: true,
        configured: true,
        tested: false,
        webhookUrl: '',
        setupInstructions: [
          'Built-in SVG Visual Studio renders instant exportable flowcharts, infographics, and social cards.',
          'Each generated concept also produces a structured Napkin AI prompt ready to paste into napkin.ai (free tier).',
        ],
      },
      {
        id: 'int-mobile-notify',
        name: 'Mobile Command Notifications (Telegram / Webhook)',
        tool: 'Telegram / Activepieces Webhook',
        category: 'notification',
        requiredFor: 'Section 9: Instant phone alerts for urgent leads, 3 daily posts, and CEO briefings',
        freeTierAvailable: true,
        configured: false,
        tested: false,
        webhookUrl: '',
        setupInstructions: [
          'Create an Activepieces Flow (Webhook -> Telegram Bot / WhatsApp / Email) or Slack/Discord/ntfy webhook URL.',
          'Paste the webhook URL below and click "Test Connection" to confirm delivery to your phone.',
        ],
      },
    ],
    checklist: [
      {
        id: 'step-1',
        stepNumber: 1,
        title: 'Design Complete Organizational Structure',
        description: 'CEO (Final Authority) -> Gemini Central Brain (COO) -> 4 Specialized AI Employees.',
        owner: 'brain',
        status: 'completed',
        notes: 'Defined in Architecture Blueprint & active across all routing modules.',
      },
      {
        id: 'step-2',
        stepNumber: 2,
        title: 'Create Responsibility Matrix for All 4 Employees',
        description: 'Non-overlapping deliverables, primary tools, and reporting cadence per employee.',
        owner: 'brain',
        status: 'completed',
        notes: 'Mapped to Research Analyst, Customer Support, Graphic Designer, and Social Media Manager.',
      },
      {
        id: 'step-3',
        stepNumber: 3,
        title: 'Set Up Research Analyst Workflows with Integrated Search APIs',
        description: 'Live Google Search grounding via Gemini + Google Opal repeatable workflow specs.',
        owner: 'research',
        status: 'in_progress',
        notes: 'Live Search API wired; execute first market sweep and verify Opal spec.',
      },
      {
        id: 'step-4',
        stepNumber: 4,
        title: 'Configure Activepieces & Napkin AI Workflows',
        description: 'Email triage webhook, social publishing webhook, and visual concept brief pipeline.',
        owner: 'support',
        status: 'in_progress',
        notes: 'Server webhooks and SVG/Napkin studio built; connect external Activepieces URLs.',
      },
      {
        id: 'step-5',
        stepNumber: 5,
        title: 'Deploy Centralized Customer & Lead Database (CRM)',
        description: 'Unified interaction history, opportunity scoring, and 9-stage revenue pipeline.',
        owner: 'support',
        status: 'completed',
        notes: 'Persistent server-side store active with zero fabricated records.',
      },
      {
        id: 'step-6',
        stepNumber: 6,
        title: 'Launch CEO Daily Executive Dashboard (Priority 1–5)',
        description: 'Mobile-scannable Priority 1–5 command view with approval controls.',
        owner: 'brain',
        status: 'completed',
        notes: 'Live on primary Executive Dashboard route.',
      },
      {
        id: 'step-7',
        stepNumber: 7,
        title: 'Activate 3-Post Daily Social Media Approval Workflow',
        description: 'Generate 3 trend-backed posts daily with mandatory CEO approval before dispatch.',
        owner: 'social',
        status: 'in_progress',
        notes: 'Proposal generator and CEO approval gate active; connect Activepieces social webhook.',
      },
      {
        id: 'step-8',
        stepNumber: 8,
        title: 'Establish Daily Reporting & Mobile Notification System',
        description: 'Morning / Afternoon / Evening executive briefings + mobile webhook dispatch.',
        owner: 'brain',
        status: 'in_progress',
        notes: 'Briefing synthesizer active; connect & test phone notification webhook.',
      },
      {
        id: 'step-9',
        stepNumber: 9,
        title: 'Test Each Workflow Individually Before Activating',
        description: 'Run live integration checks and verify real HTTP responses per Operating Rule 9.',
        owner: 'brain',
        status: 'pending',
        notes: 'Use Integrations & System Test panel to validate each endpoint.',
      },
      {
        id: 'step-10',
        stepNumber: 10,
        title: 'Execute First Revenue Sprint',
        description: 'Promote top search-grounded opportunity to CRM and close first paying customer.',
        owner: 'research',
        status: 'pending',
        notes: 'Awaiting first grounded research run and CEO selection.',
      },
    ],
    decisionLog: [
      {
        id: 'log-init-1',
        timestamp: now,
        actor: 'Gemini Brain',
        action: 'Operating System Initialized',
        details: 'Initialized Meridian Ops with zero fabricated leads, zero fabricated revenue, and active Operating Rules 1–14.',
        ruleCompliance: 'Rule 10 & Rule 14 compliant — no synthetic metrics; untested integrations explicitly marked Not Connected.',
      },
    ],
  };
}

let writeLock: Promise<void> = Promise.resolve();

export async function readState(): Promise<CompanyOSState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as CompanyOSState;
    let changed = false;

    if (!Array.isArray(parsed.gtmCampaigns)) {
      parsed.gtmCampaigns = [];
      changed = true;
    }
    if (!Array.isArray(parsed.clientPitches)) {
      parsed.clientPitches = [];
      changed = true;
    }
    if (!Array.isArray(parsed.adSlots)) {
      parsed.adSlots = [];
      changed = true;
    }
    if (!Array.isArray(parsed.ledgerEntries)) {
      parsed.ledgerEntries = [];
      changed = true;
    }
    if (typeof parsed.company.monthlyNetTargetInr !== 'number') {
      parsed.company.monthlyNetTargetInr = 200000;
      changed = true;
    }
    if (typeof parsed.company.paidAdsUnlocked !== 'boolean') {
      parsed.company.paidAdsUnlocked = false;
      changed = true;
    }
    if (typeof parsed.company.adUnlockBankThresholdInr !== 'number') {
      parsed.company.adUnlockBankThresholdInr = 50000;
      changed = true;
    }
    if (!parsed.company.gstNumber && parsed.company.companyName.toLowerCase().includes('amora')) {
      parsed.company.gstNumber = '27ACPFA0624H1ZH';
      parsed.company.entityType = parsed.company.entityType || 'LLP / Proprietorship Setup';
      parsed.company.bankAccountLabel = parsed.company.bankAccountLabel || 'Current Account Ready';
      changed = true;
    }

    const opalInt = parsed.integrations?.find((i) => i.id === 'int-google-opal');
    if (opalInt && opalInt.name === 'Google Opal Research Workflows') {
      opalInt.name = 'Automated Research Pipeline (Built-In / Optional Scheduler)';
      opalInt.tool = 'Built-In Gemini Workflow (or External Webhook)';
      opalInt.requiredFor = 'Employee 1: Repeatable research pipelines (Google Opal was retired Nov 17, 2026)';
      opalInt.setupInstructions = [
        'Note: Google Opal (opal.google) was shut down by Google on Nov 17, 2026 — you do not need an Opal account.',
        'Employee 1 runs the full multi-step research pipeline directly inside the Research Analyst tab using your live Gemini Search API.',
        'Optional: Only paste a webhook URL below if you want to bridge an external scheduler (such as Activepieces Schedule or Google Apps Script).',
      ];
      changed = true;
    }

    if (changed) {
      await writeState(parsed);
    }
    return parsed;
  } catch {
    const initial = createInitialState();
    await writeState(initial);
    return initial;
  }
}

export async function writeState(nextState: CompanyOSState): Promise<void> {
  writeLock = writeLock.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${STORE_PATH}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(nextState, null, 2), 'utf-8');
    await fs.rename(tmpPath, STORE_PATH);
  });
  await writeLock;
}

export async function mutateState(
  updater: (draft: CompanyOSState) => CompanyOSState | void
): Promise<CompanyOSState> {
  const current = await readState();
  const cloned = JSON.parse(JSON.stringify(current)) as CompanyOSState;
  const result = updater(cloned);
  const finalState = result ?? cloned;
  await writeState(finalState);
  return finalState;
}

export async function resetState(): Promise<CompanyOSState> {
  const fresh = createInitialState();
  await writeState(fresh);
  return fresh;
}

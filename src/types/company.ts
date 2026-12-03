export type EmployeeId = 'brain' | 'research' | 'support' | 'designer' | 'social';

export type PriorityLevel = 1 | 2 | 3 | 4 | 5;

export type TaskStatus =
  | 'pending'
  | 'awaiting_approval'
  | 'approved'
  | 'rejected'
  | 'in_progress'
  | 'completed';

export type ResearchWorkflowType =
  | 'opportunities'
  | 'competitors'
  | 'segments'
  | 'trends'
  | 'revenue_ideas'
  | 'morning_sweep';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ResearchActionRecommendation {
  title: string;
  description: string;
  marketDemand: string;
  customerPainPoint: string;
  competition: string;
  potentialRevenue: string;
  costOfAcquisition: string;
  executionDifficulty: 'Low' | 'Medium' | 'High';
  timeToFirstRevenue: string;
  scalability: 'Low' | 'Medium' | 'High';
  targetCustomer: string;
}

export interface ResearchCompetitorInsight {
  name: string;
  businessModel: string;
  pricing: string;
  positioning: string;
  weaknessOrGap: string;
}

export interface ResearchSegment {
  segmentName: string;
  painPoint: string;
  buyingTrigger: string;
  acquisitionChannel: string;
  estimatedWillingnessToPay: string;
}

export interface ResearchRun {
  id: string;
  workflowType: ResearchWorkflowType;
  query: string;
  targetMarket: string;
  createdAt: string;
  executiveSummary: string;
  opportunities: ResearchActionRecommendation[];
  competitors: ResearchCompetitorInsight[];
  segments: ResearchSegment[];
  trends: string[];
  groundingSources: GroundingSource[];
  groundingNote?: string;
  opalWorkflowSpec: {
    workflowName: string;
    trigger: string;
    steps: string[];
    outputTarget: string;
  };
}

export type PipelineStage =
  | 'identified'
  | 'target_customer'
  | 'lead_gen'
  | 'engaged'
  | 'sales_convo'
  | 'converted'
  | 'retained';

export interface RevenueOpportunity {
  id: string;
  title: string;
  sourceRunId?: string;
  marketDemand: string;
  customerPainPoint: string;
  competition: string;
  potentialRevenue: string;
  costOfAcquisition: string;
  executionDifficulty: 'Low' | 'Medium' | 'High';
  timeToFirstRevenue: string;
  scalability: 'Low' | 'Medium' | 'High';
  pipelineStage: PipelineStage;
  estimatedValueUsd: number;
  realizedRevenueUsd: number;
  nextAction: string;
  createdAt: string;
}

export interface CustomerInteraction {
  timestamp: string;
  actor: string;
  note: string;
}

export interface CustomerInquiry {
  id: string;
  customerName: string;
  customerEmail: string;
  company: string;
  subject: string;
  message: string;
  category: 'sales_lead' | 'complaint' | 'support' | 'partnership' | 'billing' | 'general';
  urgency: 'critical' | 'high' | 'normal' | 'low';
  extractedRequirements: string;
  salesOpportunityDetected: boolean;
  draftReply: string;
  sensitiveOrFinancial: boolean;
  status: 'new' | 'draft_ready' | 'approved_to_send' | 'sent' | 'resolved';
  followUpAt: string;
  interactions: CustomerInteraction[];
  createdAt: string;
}

export type DesignFormat = 'flowchart' | 'infographic' | 'social_visual' | 'product_explainer';

export interface DesignNode {
  id: string;
  label: string;
  detail: string;
  metric?: string;
}

export interface DesignConcept {
  id: string;
  title: string;
  format: DesignFormat;
  brief: string;
  napkinPrompt: string;
  headline: string;
  subheadline: string;
  nodes: DesignNode[];
  geminiReviewNotes: string;
  status: 'draft' | 'awaiting_approval' | 'approved' | 'rejected';
  createdAt: string;
}

export interface SocialPostProposal {
  id: string;
  batchDate: string;
  topicAndTrend: string;
  whyWorthPublishing: string;
  targetAudience: string;
  businessObjective: string;
  proposedCaption: string;
  suggestedHashtags: string[];
  visualHeadline: string;
  visualSubtext: string;
  visualConceptId?: string;
  recommendedPlatform: 'LinkedIn' | 'X' | 'Instagram' | 'Facebook' | 'Threads';
  expectedBenefit: string;
  status: 'draft' | 'awaiting_approval' | 'approved' | 'scheduled' | 'rejected';
  activepiecesDispatched: boolean;
  dispatchNote?: string;
  createdAt: string;
}

export interface DashboardItem {
  id: string;
  priority: PriorityLevel;
  title: string;
  description: string;
  assignedEmployee: EmployeeId;
  deadlineOrNextAction: string;
  status: TaskStatus;
  ceoApprovalRequired: boolean;
  category: string;
  linkedEntityType?: 'research' | 'opportunity' | 'inquiry' | 'design' | 'social' | 'briefing' | 'gtm' | 'pitch';
  linkedEntityId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GtmFreeChannelPlay {
  channelName: string;
  channelType: 'free_listing' | 'organic_social' | 'direct_outreach' | 'partner_network' | 'paid_scaled';
  costInr: number;
  targetAudience: string;
  dailyAction: string;
  adOrOutreachCopy: string;
  ctaWithPaymentPath: string;
}

export interface GtmDailyCampaign {
  id: string;
  campaignDate: string;
  mode: 'free_daily' | 'paid_scaled';
  title: string;
  unitEconomicsToTarget: string;
  targetOffer: string;
  dailyBudgetInr: number;
  funnelStages: {
    stageName: string;
    mechanism: string;
    conversionGoal: string;
  }[];
  channelPlays: GtmFreeChannelPlay[];
  geminiCooNotes: string;
  status: 'awaiting_approval' | 'approved' | 'executed' | 'rejected';
  createdAt: string;
}

export interface RevenueLedgerEntry {
  id: string;
  date: string;
  clientName: string;
  description: string;
  grossAmountInr: number;
  directCostInr: number;
  adSpendInr: number;
  gstAmountInr: number;
  netProfitInr: number;
  settlementStatus: 'invoiced' | 'payment_received' | 'settled_in_bank';
  bankReference?: string;
  createdAt: string;
}

export type ClientSegmentCategory = 'individual_job_search' | 'self_employed' | 'corporate_msme';

export interface ClientQuotationTier {
  tierName: string;
  bestFor: string;
  feeInr: number;
  gstNote: string;
  deliverablesCovered: string[];
  timeline: string;
  paymentTerms: string;
}

export interface ClientPitchProposal {
  id: string;
  segmentCategory: ClientSegmentCategory;
  personaRole: string;
  prospectName: string;
  prospectWebsiteOrProfile?: string;
  geography: string;
  trustWithoutCredentialsStrategy: string[];
  offeringsCovered: string[];
  geographyAndTargetCustomerAnalysis: string;
  competitionAnalysis: string;
  quotationTiers: ClientQuotationTier[];
  outreachEmailSubject: string;
  outreachEmailBody: string;
  whatsappHook: string;
  groundingSources: GroundingSource[];
  groundingNote?: string;
  status: 'awaiting_approval' | 'approved' | 'sent' | 'won' | 'rejected';
  createdAt: string;
}

export type AdSlotPosition = 'hero_banner' | 'featured_directory' | 'sidebar_spotlight';

export interface ClientAdSlot {
  id: string;
  slotPosition: AdSlotPosition;
  clientName: string;
  industryOrCity: string;
  headline: string;
  offerCopy: string;
  ctaLabel: string;
  ctaUrlOrContact: string;
  creativeImageUrl?: string;
  monthlyFeeInr: number;
  status: 'awaiting_approval' | 'live' | 'paused';
  clicksCount: number;
  createdAt: string;
}

export interface ExecutiveBriefing {
  id: string;
  cadence: 'morning' | 'afternoon' | 'evening';
  generatedAt: string;
  workCompleted: string[];
  newLeadsCount: number;
  revenueOpportunitiesDiscovered: string[];
  customerInteractionsSummary: string;
  marketingPerformanceSummary: string;
  tasksNotCompleted: string[];
  bottlenecks: string[];
  decisionsRequired: string[];
  prioritiesForTomorrow: string[];
  executiveNarrative: string;
}

export interface IntegrationChannel {
  id: string;
  name: string;
  tool: string;
  category: 'research' | 'automation' | 'design' | 'notification';
  requiredFor: string;
  freeTierAvailable: boolean;
  configured: boolean;
  tested: boolean;
  webhookUrl: string;
  lastTestedAt?: string;
  lastTestResult?: string;
  setupInstructions: string[];
}

export interface ChecklistItem {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  owner: EmployeeId;
  status: 'completed' | 'in_progress' | 'pending';
  notes: string;
}

export interface DecisionLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  ruleCompliance: string;
}

export interface CompanyProfile {
  companyName: string;
  logoUrl?: string;
  tagline?: string;
  websiteUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  operatingCities?: string;
  entityType?: string;
  gstNumber?: string;
  bankAccountLabel?: string;
  paymentLinkOrUpi?: string;
  monthlyNetTargetInr?: number;
  paidAdsUnlocked?: boolean;
  adUnlockBankThresholdInr?: number;
  vision: string;
  targetIndustry: string;
  coreOffering: string;
  revenueGoal: string;
  communicationPolicy: string;
  updatedAt: string;
}

export interface CompanyOSState {
  company: CompanyProfile;
  dashboardItems: DashboardItem[];
  researchRuns: ResearchRun[];
  opportunities: RevenueOpportunity[];
  inquiries: CustomerInquiry[];
  designs: DesignConcept[];
  socialProposals: SocialPostProposal[];
  gtmCampaigns: GtmDailyCampaign[];
  clientPitches: ClientPitchProposal[];
  adSlots: ClientAdSlot[];
  ledgerEntries: RevenueLedgerEntry[];
  briefings: ExecutiveBriefing[];
  integrations: IntegrationChannel[];
  checklist: ChecklistItem[];
  decisionLog: DecisionLogEntry[];
}

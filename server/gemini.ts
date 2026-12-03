import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ClientPitchProposal,
  ClientSegmentCategory,
  CompanyOSState,
  CompanyProfile,
  CustomerInquiry,
  DesignConcept,
  DesignFormat,
  ExecutiveBriefing,
  GroundingSource,
  GtmDailyCampaign,
  ResearchRun,
  ResearchWorkflowType,
  SocialPostProposal,
} from '../src/types/company.ts';

export class GeminiApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'GeminiApiError';
    this.statusCode = statusCode;
  }
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiApiError(
      'GEMINI_API_KEY is not configured. Open Settings > Secrets in AI Studio to set your API key.',
      400
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseErrorInfo(err: unknown): { status: number; rawMessage: string; isQuota: boolean } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  let status = (err as any)?.status || (err as any)?.code || 500;

  if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('quota')) {
    status = 429;
  } else if (rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')) {
    status = 403;
  } else if (rawMessage.includes('400') || rawMessage.includes('API_KEY_INVALID')) {
    status = 400;
  } else if (rawMessage.includes('404') || rawMessage.includes('NOT_FOUND')) {
    status = 404;
  } else if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
    status = 503;
  }

  return {
    status: Number(status) || 500,
    rawMessage,
    isQuota: status === 429,
  };
}

function toFriendlyError(err: unknown): GeminiApiError {
  if (err instanceof GeminiApiError) return err;
  const { status, rawMessage, isQuota } = parseErrorInfo(err);
  if (isQuota) {
    return new GeminiApiError(
      'Gemini API quota exceeded (429 RESOURCE_EXHAUSTED). Wait 60 seconds if you hit a per-minute rate limit, or open Settings > Secrets in AI Studio to attach a billing-enabled API key for higher quota.',
      429
    );
  }
  if (status === 403 || status === 400) {
    return new GeminiApiError(
      'Gemini API key error. Verify your API key in Settings > Secrets in AI Studio.',
      status
    );
  }
  return new GeminiApiError(rawMessage, status);
}

async function generateWithFallback(
  ai: GoogleGenAI,
  request: {
    contents: string;
    config?: Record<string, any>;
    primaryModel?: string;
  }
): Promise<any> {
  const primaryModel = request.primaryModel || 'gemini-4-hydrogen';
  const attempts: { model: string; delayMs: number; stripThinking: boolean }[] =
    primaryModel === 'gemini-3.1-flash-lite'
      ? [{ model: 'gemini-3.1-flash-lite', delayMs: 0, stripThinking: true }]
      : [
          { model: primaryModel, delayMs: 0, stripThinking: false },
          { model: 'gemini-3.1-flash-lite', delayMs: 300, stripThinking: true },
        ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    const config = { ...(request.config || {}) };
    if (attempt.stripThinking) {
      delete config.thinkingConfig;
    }

    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents: request.contents,
        config,
      });
    } catch (err) {
      lastError = err;
      const { status } = parseErrorInfo(err);
      // Only retry/fallback on rate limit (429), transient unavailable (503), or unsupported model (404)
      if (status !== 429 && status !== 503 && status !== 404) {
        throw toFriendlyError(err);
      }
    }
  }

  throw toFriendlyError(lastError);
}

function extractGroundingSources(response: any): GroundingSource[] {
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title || uri;
    if (typeof uri === 'string' && uri.startsWith('http') && !seen.has(uri)) {
      seen.add(uri);
      sources.push({ title: String(title || uri), uri });
    }
  }
  return sources;
}

function extractJsonObject(text: string): any | null {
  const trimmed = text.trim();
  // Try fenced ```json ... ``` first
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function testSearchGrounding(): Promise<{ ok: boolean; detail: string; sources: GroundingSource[] }> {
  const ai = getClient();
  const response = await generateWithFallback(ai, {
    contents:
      'What are the top B2B AI automation market trends right now? Give a 2-sentence verified summary.',
    config: {
      tools: [{ googleSearch: {} }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });
  const sources = extractGroundingSources(response);
  const text = (response.text || '').trim();
  if (!text) {
    throw new GeminiApiError('Gemini returned an empty response during search grounding test.', 500);
  }
  return {
    ok: true,
    detail: `Verified live search response (${sources.length} web citations): ${text.slice(0, 180)}`,
    sources,
  };
}

const WORKFLOW_INSTRUCTIONS: Record<ResearchWorkflowType, string> = {
  opportunities:
    'Identify the Top 5 profitable, near-term business opportunities that can generate a first paying customer quickly without heavy upfront capital.',
  competitors:
    'Analyze the Top 5 direct or adjacent competitors in this space, their business model, pricing tiers, positioning, and exploitable gaps.',
  segments:
    'Identify up to 10 high-intent potential customer segments or prospect archetypes with pain point, buying trigger, channel, and willingness to pay.',
  trends:
    'Research emerging market developments, demand shifts, keyword/buyer behavior signals, and partnership opportunities happening right now.',
  revenue_ideas:
    'Propose 3 concrete, actionable revenue-generating offers ranked from fastest time-to-first-revenue to highest scale.',
  morning_sweep:
    'Execute a Morning Business Intelligence Sweep covering top opportunities, key competitor pricing/positioning insights, target customer segments, and emerging trends.',
};

export async function runResearchWorkflow(params: {
  company: CompanyProfile;
  workflowType: ResearchWorkflowType;
  query: string;
  targetMarket: string;
  referenceUrls?: string[];
}): Promise<ResearchRun> {
  const ai = getClient();
  const { company, workflowType, query, targetMarket, referenceUrls } = params;
  const workflowGoal = WORKFLOW_INSTRUCTIONS[workflowType];

  const tools: any[] = [{ googleSearch: {} }];
  const cleanUrls = (referenceUrls || [])
    .map((u) => u.trim())
    .filter((u) => u.startsWith('http'))
    .slice(0, 10);
  if (cleanUrls.length > 0) {
    tools.push({ urlContext: {} });
  }

  // Single-call search-grounded research returning fenced JSON directly (cuts quota usage by 50%)
  const searchPrompt = [
    `You are Employee #1: AI Research Analyst for ${company.companyName}.`,
    `Vision: ${company.vision}`,
    `Core Offering: ${company.coreOffering}`,
    `Revenue Goal: ${company.revenueGoal}`,
    `Target Market: ${targetMarket || company.targetIndustry}`,
    `Research Query: ${query}`,
    `Objective: ${workflowGoal}`,
    cleanUrls.length > 0 ? `Reference URLs to inspect: ${cleanUrls.join(', ')}` : '',
    `RULES: Use Google Search to gather real, current market facts, competitor pricing, real companies, and verified demand signals. Never fabricate numbers, leads, or fake competitors.`,
    `OUTPUT FORMAT: Return ONLY a valid JSON object wrapped in \`\`\`json ... \`\`\` with this exact structure:
{
  "executiveSummary": "string (concise grounded summary)",
  "opportunities": [
    {
      "title": "string",
      "description": "string",
      "marketDemand": "string",
      "customerPainPoint": "string",
      "competition": "string",
      "potentialRevenue": "string",
      "costOfAcquisition": "string",
      "executionDifficulty": "Low | Medium | High",
      "timeToFirstRevenue": "string",
      "scalability": "Low | Medium | High",
      "targetCustomer": "string"
    }
  ],
  "competitors": [
    {
      "name": "string",
      "businessModel": "string",
      "pricing": "string",
      "positioning": "string",
      "weaknessOrGap": "string"
    }
  ],
  "segments": [
    {
      "segmentName": "string",
      "painPoint": "string",
      "buyingTrigger": "string",
      "acquisitionChannel": "string",
      "estimatedWillingnessToPay": "string"
    }
  ],
  "trends": ["string"],
  "opalWorkflowSpec": {
    "workflowName": "string",
    "trigger": "string",
    "steps": ["string"],
    "outputTarget": "string"
  }
}`,
  ]
    .filter(Boolean)
    .join('\n');

  const researchResponseSchema = {
    type: Type.OBJECT,
    properties: {
      executiveSummary: { type: Type.STRING },
      opportunities: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            marketDemand: { type: Type.STRING },
            customerPainPoint: { type: Type.STRING },
            competition: { type: Type.STRING },
            potentialRevenue: { type: Type.STRING },
            costOfAcquisition: { type: Type.STRING },
            executionDifficulty: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
            timeToFirstRevenue: { type: Type.STRING },
            scalability: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
            targetCustomer: { type: Type.STRING },
          },
          required: [
            'title',
            'description',
            'marketDemand',
            'customerPainPoint',
            'competition',
            'potentialRevenue',
            'costOfAcquisition',
            'executionDifficulty',
            'timeToFirstRevenue',
            'scalability',
            'targetCustomer',
          ],
        },
      },
      competitors: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            businessModel: { type: Type.STRING },
            pricing: { type: Type.STRING },
            positioning: { type: Type.STRING },
            weaknessOrGap: { type: Type.STRING },
          },
          required: ['name', 'businessModel', 'pricing', 'positioning', 'weaknessOrGap'],
        },
      },
      segments: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            segmentName: { type: Type.STRING },
            painPoint: { type: Type.STRING },
            buyingTrigger: { type: Type.STRING },
            acquisitionChannel: { type: Type.STRING },
            estimatedWillingnessToPay: { type: Type.STRING },
          },
          required: [
            'segmentName',
            'painPoint',
            'buyingTrigger',
            'acquisitionChannel',
            'estimatedWillingnessToPay',
          ],
        },
      },
      trends: { type: Type.ARRAY, items: { type: Type.STRING } },
      opalWorkflowSpec: {
        type: Type.OBJECT,
        properties: {
          workflowName: { type: Type.STRING },
          trigger: { type: Type.STRING },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          outputTarget: { type: Type.STRING },
        },
        required: ['workflowName', 'trigger', 'steps', 'outputTarget'],
      },
    },
    required: ['executiveSummary', 'opportunities', 'competitors', 'segments', 'trends', 'opalWorkflowSpec'],
  };

  let rawResearchText = '';
  let groundingSources: GroundingSource[] = [];
  let groundingNote: string | undefined;
  let parsed: any = null;

  try {
    const groundedResponse = await generateWithFallback(ai, {
      contents: searchPrompt,
      config: {
        tools,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    rawResearchText = (groundedResponse.text || '').trim();
    groundingSources = extractGroundingSources(groundedResponse);
    if (rawResearchText) {
      parsed = extractJsonObject(rawResearchText);
    }
  } catch (err) {
    const { status } = parseErrorInfo(err);
    if (status !== 429) {
      throw toFriendlyError(err);
    }
    // Live Google Search Grounding hit 429 quota on the free-tier key.
    // Fall back transparently to Gemini strategic analysis without fabricating web citations.
    groundingNote =
      'Live Google Search grounding returned 429 quota exceeded on your current API key. This report uses Gemini strategic analysis without live web citations; attach a billing-enabled key in Settings > Secrets for live search citations.';
    const fallbackPrompt = [
      `You are Employee #1: AI Research Analyst for ${company.companyName}.`,
      `Vision: ${company.vision}`,
      `Core Offering: ${company.coreOffering}`,
      `Revenue Goal: ${company.revenueGoal}`,
      `Target Market: ${targetMarket || company.targetIndustry}`,
      `Research Query: ${query}`,
      `Objective: ${workflowGoal}`,
      `CRITICAL RULE: Live web search is unavailable for this run. Do NOT fabricate live job URLs, fake statistics, or invented revenue numbers. Provide grounded industry analysis, established Tier-1 employers/competitors, and clear verification steps.`,
    ].join('\n');

    const fallbackResp = await generateWithFallback(ai, {
      primaryModel: 'gemini-3.1-flash-lite',
      contents: fallbackPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: researchResponseSchema,
      },
    });
    rawResearchText = (fallbackResp.text || '').trim();
    parsed = JSON.parse(rawResearchText || '{}');
  }

  if (!rawResearchText) {
    throw new GeminiApiError('Research Analyst query returned empty findings.', 500);
  }

  // Only invoke a lightweight structuring fallback if the search-grounded call returned prose instead of JSON
  if (!parsed) {
    const structureResponse = await generateWithFallback(ai, {
      primaryModel: 'gemini-3.1-flash-lite',
      contents: `Convert this research brief into strict JSON matching the schema without inventing any new facts:\n\n${rawResearchText}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: researchResponseSchema,
      },
    });
    parsed = JSON.parse((structureResponse.text || '{}').trim());
  }

  return {
    id: `res-${Date.now()}`,
    workflowType,
    query,
    targetMarket: targetMarket || company.targetIndustry,
    createdAt: new Date().toISOString(),
    executiveSummary: parsed.executiveSummary || rawResearchText.slice(0, 500),
    opportunities: Array.isArray(parsed.opportunities) ? parsed.opportunities : [],
    competitors: Array.isArray(parsed.competitors) ? parsed.competitors : [],
    segments: Array.isArray(parsed.segments) ? parsed.segments : [],
    trends: Array.isArray(parsed.trends) ? parsed.trends : [],
    groundingSources,
    groundingNote,
    opalWorkflowSpec: parsed.opalWorkflowSpec || {
      workflowName: `Opal Research Pipeline — ${workflowType}`,
      trigger: 'Daily Morning Schedule (07:30 Local)',
      steps: [
        'Input company vision & target market parameters',
        'Execute Google Search grounded query node',
        'Extract competitor pricing & buyer pain points',
        'Rank opportunities by time-to-first-revenue and CAC',
        'POST structured deliverable to Central Brain Executive Dashboard',
      ],
      outputTarget: 'Central Brain (Gemini COO) -> CEO Morning Briefing',
    },
  };
}

export async function triageCustomerInquiry(
  company: CompanyProfile,
  input: {
    customerName: string;
    customerEmail: string;
    companyName: string;
    subject: string;
    message: string;
  }
): Promise<Omit<CustomerInquiry, 'id' | 'interactions' | 'createdAt'>> {
  const ai = getClient();
  const prompt = [
    `You are Employee #2: AI Customer Support Executive for ${company.companyName}.`,
    `Core Offering: ${company.coreOffering}`,
    `Communication Policy: ${company.communicationPolicy}`,
    `Analyze this incoming email/inquiry, extract requirements, detect if it's a sales lead, flag sensitiveOrFinancial=true if it involves pricing commitments, contracts, refunds, complaints, or legal/financial terms, and draft a concise, professional reply for CEO approval.`,
    `Customer Name: ${input.customerName}`,
    `Customer Email: ${input.customerEmail}`,
    `Customer Company: ${input.companyName || 'Unknown'}`,
    `Subject: ${input.subject}`,
    `Message:\n${input.message}`,
  ].join('\n');

  const response = await generateWithFallback(ai, {
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: ['sales_lead', 'complaint', 'support', 'partnership', 'billing', 'general'],
          },
          urgency: { type: Type.STRING, enum: ['critical', 'high', 'normal', 'low'] },
          extractedRequirements: { type: Type.STRING },
          salesOpportunityDetected: { type: Type.BOOLEAN },
          draftReply: { type: Type.STRING },
          sensitiveOrFinancial: { type: Type.BOOLEAN },
          suggestedFollowUpHours: { type: Type.INTEGER },
        },
        required: [
          'category',
          'urgency',
          'extractedRequirements',
          'salesOpportunityDetected',
          'draftReply',
          'sensitiveOrFinancial',
          'suggestedFollowUpHours',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim());
  const followUpDate = new Date(
    Date.now() + Math.max(2, Number(parsed.suggestedFollowUpHours || 24)) * 3600 * 1000
  ).toISOString();

  return {
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    company: input.companyName || 'Independent',
    subject: input.subject,
    message: input.message,
    category: parsed.category || 'general',
    urgency: parsed.urgency || 'normal',
    extractedRequirements: parsed.extractedRequirements || input.message.slice(0, 140),
    salesOpportunityDetected: Boolean(parsed.salesOpportunityDetected),
    draftReply: parsed.draftReply || '',
    sensitiveOrFinancial: Boolean(parsed.sensitiveOrFinancial),
    status: 'draft_ready',
    followUpAt: followUpDate,
  };
}

export async function generateDesignConcept(
  company: CompanyProfile,
  brief: string,
  format: DesignFormat
): Promise<DesignConcept> {
  const ai = getClient();
  const prompt = [
    `You are Employee #3: AI Graphic Designer (Napkin AI & Visual Communication Specialist) for ${company.companyName}.`,
    `Company Vision: ${company.vision}`,
    `Format Requested: ${format}`,
    `Creative Brief: ${brief}`,
    `Produce a structured visual layout with 4 to 6 crisp nodes (steps, stats, or visual blocks) suitable for rendering as an executive SVG diagram/infographic, plus a ready-to-paste Napkin AI prompt and Gemini COO quality review notes.`,
  ].join('\n');

  const response = await generateWithFallback(ai, {
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          headline: { type: Type.STRING },
          subheadline: { type: Type.STRING },
          napkinPrompt: { type: Type.STRING },
          geminiReviewNotes: { type: Type.STRING },
          nodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                label: { type: Type.STRING },
                detail: { type: Type.STRING },
                metric: { type: Type.STRING },
              },
              required: ['id', 'label', 'detail'],
            },
          },
        },
        required: ['title', 'headline', 'subheadline', 'napkinPrompt', 'geminiReviewNotes', 'nodes'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim());

  return {
    id: `des-${Date.now()}`,
    title: parsed.title || 'Visual Concept',
    format,
    brief,
    napkinPrompt: parsed.napkinPrompt || brief,
    headline: parsed.headline || 'Visual Strategy',
    subheadline: parsed.subheadline || company.companyName,
    nodes: Array.isArray(parsed.nodes) ? parsed.nodes.slice(0, 6) : [],
    geminiReviewNotes: parsed.geminiReviewNotes || 'Reviewed for clarity and commercial alignment.',
    status: 'awaiting_approval',
    createdAt: new Date().toISOString(),
  };
}

export async function generateDailySocialProposals(
  company: CompanyProfile,
  recentResearch: ResearchRun[],
  platformFocus: 'all_kcs' | 'balanced' | 'Meta' | 'Instagram' | 'LinkedIn' | 'X' = 'all_kcs'
): Promise<SocialPostProposal[]> {
  const ai = getClient();
  const researchContext =
    recentResearch.length > 0
      ? recentResearch
          .slice(0, 2)
          .map(
            (r) =>
              `Query: ${r.query}\nSummary: ${r.executiveSummary}\nTrends: ${r.trends.join('; ')}\nTop Opportunities: ${r.opportunities
                .slice(0, 3)
                .map((o) => o.title)
                .join('; ')}`
          )
          .join('\n\n')
      : 'No live research runs recorded yet — base proposals strictly on Company Vision, Operating Cities, Contact Info, and Core Offering, and note this in whyWorthPublishing.';

  const focusInstruction =
    platformFocus === 'all_kcs'
      ? `PLATFORM MIX (MANDATORY): Generate EXACTLY 3 posts covering ALL THREE major networks for ${company.companyName}: Post #1 MUST be "LinkedIn" (targeting Corporates, MSMEs & CXO Job Seekers), Post #2 MUST be "Instagram" or "Facebook" (Meta visual/authority post targeting Self-Employed Professionals & Local Businesses in ${company.operatingCities || 'Pune & Mumbai'}), and Post #3 MUST be "X" (concise sharp insight hook driving DM/audit inquiries to ${company.websiteUrl || 'website'} & ${company.contactPhone || ''}).`
      : platformFocus === 'Meta'
      ? `PLATFORM FOCUS: Generate ALL 3 proposals for Meta platforms — mix "Instagram" and "Facebook" cleanly for local business owners, doctors, lawyers, actors, teachers, and consumers in ${company.operatingCities || 'Pune & Mumbai'}.`
      : platformFocus === 'Instagram'
      ? `PLATFORM FOCUS: Generate ALL 3 proposals specifically for Instagram Business (recommendedPlatform MUST be "Instagram"), formatted with strong visual carousel/reel hooks, buyer trust signals, and clean Instagram-ready formatting.`
      : platformFocus === 'LinkedIn'
      ? `PLATFORM FOCUS: Generate ALL 3 proposals specifically for LinkedIn (recommendedPlatform MUST be "LinkedIn"), formatted for B2B executive, MSME, and career decision-makers.`
      : platformFocus === 'X'
      ? `PLATFORM FOCUS: Generate ALL 3 proposals specifically for X (recommendedPlatform MUST be "X"), formatted as crisp high-signal posts under 280 chars (or short thread hooks) with clear CTAs.`
      : `Choose the best recommendedPlatform (LinkedIn, X, Instagram, Facebook, or Threads) per post.`;

  const prompt = [
    `You are Employee #4: AI Social Media Manager working with the Graphic Designer for ${company.companyName}${company.tagline ? ` (${company.tagline})` : ''}.`,
    `Contact & Presence: Website: ${company.websiteUrl || 'Not set'} | Cities: ${company.operatingCities || 'India'} | Email: ${company.contactEmail || ''} | Phone/WhatsApp: ${company.contactPhone || ''}`,
    `Vision: ${company.vision}`,
    `Core Offering: ${company.coreOffering}`,
    `Target Industry: ${company.targetIndustry}`,
    `Recent Grounded Research:\n${researchContext}`,
    `Generate EXACTLY THREE high-potential social media post proposals for today's CEO approval queue.`,
    focusInstruction,
    `Do not fabricate metrics or past engagement stats. Each proposal must include: topicAndTrend, whyWorthPublishing, targetAudience, businessObjective, proposedCaption, suggestedHashtags (3-5), visualHeadline, visualSubtext, recommendedPlatform (LinkedIn, X, Instagram, Facebook, or Threads), and expectedBenefit.`,
  ].join('\n\n');

  const response = await generateWithFallback(ai, {
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          proposals: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                topicAndTrend: { type: Type.STRING },
                whyWorthPublishing: { type: Type.STRING },
                targetAudience: { type: Type.STRING },
                businessObjective: { type: Type.STRING },
                proposedCaption: { type: Type.STRING },
                suggestedHashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                visualHeadline: { type: Type.STRING },
                visualSubtext: { type: Type.STRING },
                recommendedPlatform: {
                  type: Type.STRING,
                  enum: ['LinkedIn', 'X', 'Instagram', 'Facebook', 'Threads'],
                },
                expectedBenefit: { type: Type.STRING },
              },
              required: [
                'topicAndTrend',
                'whyWorthPublishing',
                'targetAudience',
                'businessObjective',
                'proposedCaption',
                'suggestedHashtags',
                'visualHeadline',
                'visualSubtext',
                'recommendedPlatform',
                'expectedBenefit',
              ],
            },
          },
        },
        required: ['proposals'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim());
  const batchDate = new Date().toISOString().slice(0, 10);
  const items: any[] = Array.isArray(parsed.proposals) ? parsed.proposals.slice(0, 3) : [];

  return items.map((item, idx) => ({
    id: `soc-${Date.now()}-${idx + 1}`,
    batchDate,
    topicAndTrend: item.topicAndTrend,
    whyWorthPublishing: item.whyWorthPublishing,
    targetAudience: item.targetAudience,
    businessObjective: item.businessObjective,
    proposedCaption: item.proposedCaption,
    suggestedHashtags: Array.isArray(item.suggestedHashtags) ? item.suggestedHashtags : [],
    visualHeadline: item.visualHeadline,
    visualSubtext: item.visualSubtext,
    recommendedPlatform: item.recommendedPlatform || 'LinkedIn',
    expectedBenefit: item.expectedBenefit,
    status: 'awaiting_approval',
    activepiecesDispatched: false,
    createdAt: new Date().toISOString(),
  }));
}

export async function synthesizeExecutiveBriefing(
  state: CompanyOSState,
  cadence: 'morning' | 'afternoon' | 'evening'
): Promise<ExecutiveBriefing> {
  const ai = getClient();

  const snapshot = {
    company: state.company,
    researchRunsCount: state.researchRuns.length,
    latestResearchSummaries: state.researchRuns.slice(0, 3).map((r) => ({
      query: r.query,
      summary: r.executiveSummary,
      topOpportunities: r.opportunities.slice(0, 3).map((o) => o.title),
    })),
    opportunitiesInPipeline: state.opportunities.map((o) => ({
      title: o.title,
      stage: o.pipelineStage,
      estimatedValueUsd: o.estimatedValueUsd,
      realizedRevenueUsd: o.realizedRevenueUsd,
    })),
    inquiries: state.inquiries.map((i) => ({
      customerName: i.customerName,
      category: i.category,
      urgency: i.urgency,
      status: i.status,
      salesOpportunityDetected: i.salesOpportunityDetected,
    })),
    socialProposals: state.socialProposals.map((s) => ({
      platform: s.recommendedPlatform,
      topic: s.topicAndTrend,
      status: s.status,
      dispatched: s.activepiecesDispatched,
    })),
    designsCount: state.designs.length,
    gtmCampaignsCount: state.gtmCampaigns.length,
    monthlyNetTargetInr: state.company.monthlyNetTargetInr ?? 200000,
    paidAdsUnlocked: Boolean(state.company.paidAdsUnlocked),
    settledInBankNetProfitInr: state.ledgerEntries
      .filter((l) => l.settlementStatus === 'settled_in_bank')
      .reduce((sum, l) => sum + (l.netProfitInr || 0), 0),
    pendingApprovals: state.dashboardItems.filter(
      (d) => d.ceoApprovalRequired && d.status !== 'approved' && d.status !== 'completed'
    ).length,
    untestedIntegrations: state.integrations.filter((i) => !i.tested).map((i) => i.name),
  };

  const prompt = [
    `You are Gemini, Chief Intelligence Officer and Central Brain (COO) of ${state.company.companyName}.`,
    `Generate the consolidated ${cadence.toUpperCase()} EXECUTIVE BRIEFING for the Founder & CEO based STRICTLY on the live operational snapshot below.`,
    `CRITICAL RULE: Never fabricate leads, revenue, or metrics. If counts are zero, state clearly that 0 exist and recommend the exact next concrete action. Track progress against the CEO's net revenue target (INR) after all costs and free-first promotion status.`,
    `Snapshot:\n${JSON.stringify(snapshot, null, 2)}`,
  ].join('\n\n');

  const response = await generateWithFallback(ai, {
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          workCompleted: { type: Type.ARRAY, items: { type: Type.STRING } },
          newLeadsCount: { type: Type.INTEGER },
          revenueOpportunitiesDiscovered: { type: Type.ARRAY, items: { type: Type.STRING } },
          customerInteractionsSummary: { type: Type.STRING },
          marketingPerformanceSummary: { type: Type.STRING },
          tasksNotCompleted: { type: Type.ARRAY, items: { type: Type.STRING } },
          bottlenecks: { type: Type.ARRAY, items: { type: Type.STRING } },
          decisionsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
          prioritiesForTomorrow: { type: Type.ARRAY, items: { type: Type.STRING } },
          executiveNarrative: { type: Type.STRING },
        },
        required: [
          'workCompleted',
          'newLeadsCount',
          'revenueOpportunitiesDiscovered',
          'customerInteractionsSummary',
          'marketingPerformanceSummary',
          'tasksNotCompleted',
          'bottlenecks',
          'decisionsRequired',
          'prioritiesForTomorrow',
          'executiveNarrative',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim());

  return {
    id: `brief-${Date.now()}`,
    cadence,
    generatedAt: new Date().toISOString(),
    workCompleted: parsed.workCompleted || [],
    newLeadsCount: Number(parsed.newLeadsCount || 0),
    revenueOpportunitiesDiscovered: parsed.revenueOpportunitiesDiscovered || [],
    customerInteractionsSummary: parsed.customerInteractionsSummary || 'No customer inquiries logged yet.',
    marketingPerformanceSummary: parsed.marketingPerformanceSummary || 'No social posts dispatched yet.',
    tasksNotCompleted: parsed.tasksNotCompleted || [],
    bottlenecks: parsed.bottlenecks || [],
    decisionsRequired: parsed.decisionsRequired || [],
    prioritiesForTomorrow: parsed.prioritiesForTomorrow || [],
    executiveNarrative: parsed.executiveNarrative || '',
  };
}

export async function generateGtmDailyCampaign(params: {
  company: CompanyProfile;
  recentResearch: ResearchRun[];
  settledNetProfitInr: number;
  mode: 'free_daily' | 'paid_scaled';
  dailyBudgetInr: number;
  focusOffer?: string;
}): Promise<GtmDailyCampaign> {
  const ai = getClient();
  const { company, recentResearch, settledNetProfitInr, mode, dailyBudgetInr, focusOffer } = params;
  const targetNet = company.monthlyNetTargetInr || 200000;

  const researchSummary =
    recentResearch.length > 0
      ? recentResearch
          .slice(0, 2)
          .map(
            (r) =>
              `Query: ${r.query}\nSummary: ${r.executiveSummary}\nTop Opportunities: ${r.opportunities
                .slice(0, 3)
                .map((o) => `${o.title} (${o.targetCustomer})`)
                .join('; ')}`
          )
          .join('\n\n')
      : 'No live research runs logged yet — base targeting strictly on the Company Profile, Website Domain, GST readiness, and Core Offering.';

  const budgetConstraint =
    mode === 'free_daily'
      ? `STRICT CONSTRAINT: Mode is FREE DAILY AD & GTM RUN (Budget = ₹0 / Rs 0). Every single channelPlay MUST have costInr = 0 and use strictly free organic/B2B listing/direct outreach/Google Business/LinkedIn/Instagram/WhatsApp/Trade Directory promotion channels requiring ZERO paid ad spend.`
      : `Mode is PAID SCALED GTM funded from Current Bank Account surplus (Daily Budget = ₹${dailyBudgetInr}). Ensure total costInr across channelPlays sums cleanly to <= ₹${dailyBudgetInr} and includes strict stop-loss/ROI guardrails.`;

  const prompt = [
    `You are Gemini Central Brain (Chief Operating Officer & GTM Director) for ${company.companyName}.`,
    `Entity & Financial Setup: ${company.entityType || 'Proprietorship / LLP'} | Domain: ${company.websiteUrl || 'Configured'} | Business Email: ${company.contactEmail || 'Configured'} | Mobile/WhatsApp: ${company.contactPhone || 'Configured'} | Operating Cities: ${company.operatingCities || 'India'} | GSTIN: ${company.gstNumber || 'Registered / In Setup'} | Settlement: ${company.bankAccountLabel || 'Current Bank Account'}${company.paymentLinkOrUpi ? ` (${company.paymentLinkOrUpi})` : ''}`,
    `Core Offering: ${company.coreOffering}`,
    `Target Market: ${company.targetIndustry}`,
    `CEO Financial Objective: Generate ₹${targetNet.toLocaleString('en-IN')}/month NET revenue (excluding all COGS, taxes, and marketing costs) actually transferred into the Current Bank Account. Currently verified settled net profit in bank: ₹${settledNetProfitInr.toLocaleString('en-IN')}.`,
    focusOffer ? `CEO Requested Campaign Focus: ${focusOffer}` : '',
    `Research Context:\n${researchSummary}`,
    budgetConstraint,
    `Build today's complete Go-To-Market Funnel & Daily Promotion Plan:
1. unitEconomicsToTarget: Exact transparent arithmetic in INR showing average order/deal size, gross margin after product/delivery cost, and how many monthly deals are needed to net ₹${targetNet.toLocaleString('en-IN')}/month into the bank account (label estimates clearly as target math, never claimed past results).
2. funnelStages: 4 concrete sequential stages (1. Free Discovery / Ad Hook, 2. Inquiry / RFQ Capture to ${company.contactEmail || 'inbox'} & Website, 3. CEO-Approved Commercial Quote & GST Invoice, 4. Bank Transfer / Current Account Settlement).
3. channelPlays: Exactly 4 ready-to-execute daily free promotion plays (or budgeted plays if paid_scaled) with ready-to-paste adOrOutreachCopy and clear CTA driving buyers to request a quote or pay into the Current Account.`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await generateWithFallback(ai, {
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          targetOffer: { type: Type.STRING },
          unitEconomicsToTarget: { type: Type.STRING },
          geminiCooNotes: { type: Type.STRING },
          funnelStages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stageName: { type: Type.STRING },
                mechanism: { type: Type.STRING },
                conversionGoal: { type: Type.STRING },
              },
              required: ['stageName', 'mechanism', 'conversionGoal'],
            },
          },
          channelPlays: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                channelName: { type: Type.STRING },
                channelType: {
                  type: Type.STRING,
                  enum: ['free_listing', 'organic_social', 'direct_outreach', 'partner_network', 'paid_scaled'],
                },
                costInr: { type: Type.NUMBER },
                targetAudience: { type: Type.STRING },
                dailyAction: { type: Type.STRING },
                adOrOutreachCopy: { type: Type.STRING },
                ctaWithPaymentPath: { type: Type.STRING },
              },
              required: [
                'channelName',
                'channelType',
                'costInr',
                'targetAudience',
                'dailyAction',
                'adOrOutreachCopy',
                'ctaWithPaymentPath',
              ],
            },
          },
        },
        required: ['title', 'targetOffer', 'unitEconomicsToTarget', 'geminiCooNotes', 'funnelStages', 'channelPlays'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim());
  const rawPlays: any[] = Array.isArray(parsed.channelPlays) ? parsed.channelPlays.slice(0, 4) : [];

  return {
    id: `gtm-${Date.now()}`,
    campaignDate: new Date().toISOString().slice(0, 10),
    mode,
    title: parsed.title || `Daily ${mode === 'free_daily' ? '₹0 Free' : 'Scaled'} GTM Campaign`,
    unitEconomicsToTarget: parsed.unitEconomicsToTarget || '',
    targetOffer: parsed.targetOffer || focusOffer || company.coreOffering.slice(0, 140),
    dailyBudgetInr: mode === 'free_daily' ? 0 : dailyBudgetInr,
    funnelStages: Array.isArray(parsed.funnelStages) ? parsed.funnelStages.slice(0, 5) : [],
    channelPlays: rawPlays.map((p) => ({
      channelName: p.channelName || 'Organic Channel',
      channelType: p.channelType || (mode === 'free_daily' ? 'free_listing' : 'paid_scaled'),
      costInr: mode === 'free_daily' ? 0 : Number(p.costInr || 0),
      targetAudience: p.targetAudience || company.targetIndustry,
      dailyAction: p.dailyAction || '',
      adOrOutreachCopy: p.adOrOutreachCopy || '',
      ctaWithPaymentPath: p.ctaWithPaymentPath || '',
    })),
    geminiCooNotes:
      parsed.geminiCooNotes ||
      `All outreach and quotes hold for CEO sign-off before sending; payments route to ${company.bankAccountLabel || 'Current Account'}.`,
    status: 'awaiting_approval',
    createdAt: new Date().toISOString(),
  };
}

const pitchResponseSchema = {
  type: Type.OBJECT,
  properties: {
    trustWithoutCredentialsStrategy: { type: Type.ARRAY, items: { type: Type.STRING } },
    offeringsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
    geographyAndTargetCustomerAnalysis: { type: Type.STRING },
    competitionAnalysis: { type: Type.STRING },
    quotationTiers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tierName: { type: Type.STRING },
          bestFor: { type: Type.STRING },
          feeInr: { type: Type.NUMBER },
          gstNote: { type: Type.STRING },
          deliverablesCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
          timeline: { type: Type.STRING },
          paymentTerms: { type: Type.STRING },
        },
        required: ['tierName', 'bestFor', 'feeInr', 'gstNote', 'deliverablesCovered', 'timeline', 'paymentTerms'],
      },
    },
    outreachEmailSubject: { type: Type.STRING },
    outreachEmailBody: { type: Type.STRING },
    whatsappHook: { type: Type.STRING },
  },
  required: [
    'trustWithoutCredentialsStrategy',
    'offeringsCovered',
    'geographyAndTargetCustomerAnalysis',
    'competitionAnalysis',
    'quotationTiers',
    'outreachEmailSubject',
    'outreachEmailBody',
    'whatsappHook',
  ],
};

export async function generateClientPitchProposal(params: {
  company: CompanyProfile;
  segmentCategory: ClientSegmentCategory;
  personaRole: string;
  prospectName: string;
  prospectWebsiteOrProfile?: string;
  geography: string;
  notes?: string;
}): Promise<ClientPitchProposal> {
  const ai = getClient();
  const {
    company,
    segmentCategory,
    personaRole,
    prospectName,
    prospectWebsiteOrProfile,
    geography,
    notes,
  } = params;

  const tools: any[] = [{ googleSearch: {} }];
  const cleanUrl = (prospectWebsiteOrProfile || '').trim();
  if (cleanUrl.startsWith('http')) {
    tools.push({ urlContext: {} });
  }

  const segmentLabel =
    segmentCategory === 'individual_job_search'
      ? 'Individual Career & Executive Job Search Positioning'
      : segmentCategory === 'self_employed'
      ? 'Self-Employed / Independent Professional (Founder, Actor, Lawyer, Doctor, Teacher)'
      : 'Corporate / Enterprise / MSME (Finance, Insurance, Technology, FMCG, Manufacturing)';

  const prompt = [
    `You are Gemini Central Brain acting as Managing Partner of ${company.companyName}, a world-class AI-powered Marketing, Market Intelligence & GTM Firm.`,
    `Our Verified Infrastructure: ${company.entityType || 'Proprietorship / LLP'} | Domain: ${company.websiteUrl || 'Configured'} | Email: ${company.contactEmail || 'Configured'} | Mobile/WhatsApp: ${company.contactPhone || 'Configured'} | Home Cities: ${company.operatingCities || 'India'} | GSTIN: ${company.gstNumber || 'Registered'} | Settlement: ${company.bankAccountLabel || 'Current Bank Account'}.`,
    `Our Core Capabilities: ${company.coreOffering}`,
    `Honest Positioning Constraint: Our agency is newly launching in the market and has NO legacy client logos or fake past testimonials yet. NEVER fabricate fake client names, fake past ROI percentages, or fake awards.`,
    `PROSPECT BRIEF:`,
    `- Category: ${segmentLabel}`,
    `- Specific Persona / Sector: ${personaRole}`,
    `- Prospect / Target Name: ${prospectName}`,
    cleanUrl ? `- Website / Profile URL: ${cleanUrl}` : '',
    `- Geography: ${geography}`,
    notes ? `- Extra Context: ${notes}` : '',
    `TASK: Use Google Search to inspect real market demand, target customer behavior, and active competitors in "${geography}" for "${personaRole}" (${prospectName}). Then output ONLY a valid JSON object wrapped in \`\`\`json ... \`\`\` containing:
1. "trustWithoutCredentialsStrategy": 4 concrete mechanisms by which our brand-new firm earns instant executive trust without claiming fake credentials (e.g., delivering this live bespoke Market/Competitor Audit free upfront, verified GSTIN + Current Account invoicing, Risk-Reversal Pilot Sprint, full daily CEO-transparent reporting).
2. "offeringsCovered": 5–6 exact marketing & GTM deliverables our agency covers for this persona (across Market & Competitor Research, Positioning & Visual Identity, Daily Social/PR Growth, Lead Funnel & CRM Follow-up).
3. "geographyAndTargetCustomerAnalysis": Deep, realistic analysis of their buyers/employers/patients/clients in ${geography}, buying triggers, and acquisition channels.
4. "competitionAnalysis": Real competitive landscape and positioning gaps in ${geography} for ${personaRole}.
5. "quotationTiers": Exactly 3 commercial tiers in INR tailored to ${segmentLabel} (Tier 1: Low-Risk Pilot / Diagnostic Sprint; Tier 2: Monthly Growth Engine; Tier 3: Full-Stack Scale Retainer). Each object inside "quotationTiers" MUST use these exact JSON keys:
   - "tierName" (string)
   - "bestFor" (string — ideal buyer profile for this tier)
   - "feeInr" (plain numeric integer in INR, e.g., 15000, with NO "₹" symbol or text)
   - "gstNote" (string, e.g., "+ 18% GST via GST Tax Invoice")
   - "deliverablesCovered" (array of strings)
   - "timeline" (string)
   - "paymentTerms" (string mentioning Current Bank Account settlement)
6. "outreachEmailSubject", "outreachEmailBody", and "whatsappHook": High-craft, respectful, world-class agency pitch leading with the free custom diagnostic we built for them.`,
  ]
    .filter(Boolean)
    .join('\n');

  let rawText = '';
  let parsed: any = null;
  let groundingSources: GroundingSource[] = [];
  let groundingNote: string | undefined;

  try {
    const groundedResponse = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    rawText = (groundedResponse.text || '').trim();
    groundingSources = extractGroundingSources(groundedResponse);
    if (rawText) {
      parsed = extractJsonObject(rawText);
    }
  } catch (err) {
    const { status } = parseErrorInfo(err);
    if (status !== 429) {
      throw toFriendlyError(err);
    }
    groundingNote =
      'Live Google Search quota reached (429); generated structured strategic audit & INR quotation without live web citations.';
    const fallbackResp = await generateWithFallback(ai, {
      primaryModel: 'gemini-3.1-flash-lite',
      contents: `${prompt}\nDo NOT invent live URLs or fake statistics.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: pitchResponseSchema,
      },
    });
    rawText = (fallbackResp.text || '').trim();
    parsed = JSON.parse(rawText || '{}');
  }

  if (!parsed && rawText) {
    const structured = await generateWithFallback(ai, {
      primaryModel: 'gemini-3.1-flash-lite',
      contents: `Convert this agency proposal into strict JSON matching the schema without inventing facts:\n\n${rawText}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: pitchResponseSchema,
      },
    });
    parsed = JSON.parse((structured.text || '{}').trim());
  }

  const rawTiers: any[] = Array.isArray(parsed?.quotationTiers) ? parsed.quotationTiers : [];
  const normalizedTiers = rawTiers.map((t, idx) => {
    const rawFee = t?.feeInr ?? t?.feeINR ?? t?.priceInr ?? t?.price ?? t?.fee ?? 0;
    const numericFee =
      typeof rawFee === 'number'
        ? rawFee
        : Number(String(rawFee).replace(/[^0-9.]/g, '')) || 0;
    return {
      tierName: String(t?.tierName || `Tier ${idx + 1}`),
      bestFor: String(t?.bestFor || `${personaRole} in ${geography}`),
      feeInr: numericFee,
      gstNote: String(t?.gstNote || '+ 18% GST via GST Tax Invoice'),
      deliverablesCovered: Array.isArray(t?.deliverablesCovered)
        ? t.deliverablesCovered.map((d: any) => String(d))
        : [],
      timeline: String(t?.timeline || 'Monthly / Sprint'),
      paymentTerms: String(
        t?.paymentTerms || `Advance via Current Bank Account (${company.bankAccountLabel || 'NEFT / RTGS / UPI'})`
      ),
    };
  });

  return {
    id: `pitch-${Date.now()}`,
    segmentCategory,
    personaRole,
    prospectName,
    prospectWebsiteOrProfile: cleanUrl || undefined,
    geography,
    trustWithoutCredentialsStrategy: Array.isArray(parsed?.trustWithoutCredentialsStrategy)
      ? parsed.trustWithoutCredentialsStrategy.map((s: any) => String(s))
      : [],
    offeringsCovered: Array.isArray(parsed?.offeringsCovered)
      ? parsed.offeringsCovered.map((s: any) => String(s))
      : [],
    geographyAndTargetCustomerAnalysis: String(parsed?.geographyAndTargetCustomerAnalysis || ''),
    competitionAnalysis: String(parsed?.competitionAnalysis || ''),
    quotationTiers: normalizedTiers,
    outreachEmailSubject: String(parsed?.outreachEmailSubject || `Custom Growth & Market Audit for ${prospectName}`),
    outreachEmailBody: String(parsed?.outreachEmailBody || ''),
    whatsappHook: String(parsed?.whatsappHook || ''),
    groundingSources,
    groundingNote,
    status: 'awaiting_approval',
    createdAt: new Date().toISOString(),
  };
}

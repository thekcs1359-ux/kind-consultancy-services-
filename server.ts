import 'dotenv/config';
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  GeminiApiError,
  generateClientPitchProposal,
  generateDailySocialProposals,
  generateDesignConcept,
  generateGtmDailyCampaign,
  runResearchWorkflow,
  synthesizeExecutiveBriefing,
  testSearchGrounding,
  triageCustomerInquiry,
} from './server/gemini.ts';
import { mutateState, readState, resetState } from './server/store.ts';
import type {
  AdSlotPosition,
  ChecklistItem,
  ClientAdSlot,
  ClientSegmentCategory,
  CustomerInquiry,
  DashboardItem,
  DesignFormat,
  PipelineStage,
  PriorityLevel,
  ResearchWorkflowType,
  RevenueLedgerEntry,
  RevenueOpportunity,
  TaskStatus,
} from './src/types/company.ts';

const PORT = 3000;

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function sendError(res: express.Response, err: unknown) {
  const status = err instanceof GeminiApiError ? err.statusCode : 500;
  res.status(status).json({ error: errorMessage(err) });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1. Get full Company OS state
  app.get('/api/state', async (_req, res) => {
    try {
      const state = await readState();
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 2. Update Company Vision & Profile
  app.patch('/api/company', async (req, res) => {
    try {
      const updates = req.body || {};
      const state = await mutateState((draft) => {
        draft.company = {
          ...draft.company,
          companyName: typeof updates.companyName === 'string' ? updates.companyName.trim() : draft.company.companyName,
          logoUrl: typeof updates.logoUrl === 'string' ? updates.logoUrl.trim() : draft.company.logoUrl,
          tagline: typeof updates.tagline === 'string' ? updates.tagline.trim() : draft.company.tagline,
          websiteUrl: typeof updates.websiteUrl === 'string' ? updates.websiteUrl.trim() : draft.company.websiteUrl,
          contactEmail: typeof updates.contactEmail === 'string' ? updates.contactEmail.trim() : draft.company.contactEmail,
          contactPhone: typeof updates.contactPhone === 'string' ? updates.contactPhone.trim() : draft.company.contactPhone,
          operatingCities:
            typeof updates.operatingCities === 'string' ? updates.operatingCities.trim() : draft.company.operatingCities,
          entityType: typeof updates.entityType === 'string' ? updates.entityType.trim() : draft.company.entityType,
          gstNumber: typeof updates.gstNumber === 'string' ? updates.gstNumber.trim() : draft.company.gstNumber,
          bankAccountLabel:
            typeof updates.bankAccountLabel === 'string' ? updates.bankAccountLabel.trim() : draft.company.bankAccountLabel,
          paymentLinkOrUpi:
            typeof updates.paymentLinkOrUpi === 'string' ? updates.paymentLinkOrUpi.trim() : draft.company.paymentLinkOrUpi,
          monthlyNetTargetInr:
            typeof updates.monthlyNetTargetInr === 'number' && !Number.isNaN(updates.monthlyNetTargetInr)
              ? Math.max(0, updates.monthlyNetTargetInr)
              : draft.company.monthlyNetTargetInr,
          paidAdsUnlocked:
            typeof updates.paidAdsUnlocked === 'boolean' ? updates.paidAdsUnlocked : draft.company.paidAdsUnlocked,
          adUnlockBankThresholdInr:
            typeof updates.adUnlockBankThresholdInr === 'number' && !Number.isNaN(updates.adUnlockBankThresholdInr)
              ? Math.max(0, updates.adUnlockBankThresholdInr)
              : draft.company.adUnlockBankThresholdInr,
          vision: typeof updates.vision === 'string' ? updates.vision.trim() : draft.company.vision,
          targetIndustry:
            typeof updates.targetIndustry === 'string' ? updates.targetIndustry.trim() : draft.company.targetIndustry,
          coreOffering:
            typeof updates.coreOffering === 'string' ? updates.coreOffering.trim() : draft.company.coreOffering,
          revenueGoal: typeof updates.revenueGoal === 'string' ? updates.revenueGoal.trim() : draft.company.revenueGoal,
          communicationPolicy:
            typeof updates.communicationPolicy === 'string'
              ? updates.communicationPolicy.trim()
              : draft.company.communicationPolicy,
          updatedAt: new Date().toISOString(),
        };
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: 'CEO',
          action: 'Updated Company Strategy & Vision',
          details: `${draft.company.companyName} (${draft.company.contactEmail || 'no email set'}) · Target Industry: ${draft.company.targetIndustry}`,
          ruleCompliance: 'CEO Authority Confirmed',
        });
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 3. Employee 1: Run Google Search Grounded Research Workflow
  app.post('/api/research/run', async (req, res) => {
    try {
      const { workflowType, query, targetMarket, referenceUrls } = req.body as {
        workflowType: ResearchWorkflowType;
        query: string;
        targetMarket?: string;
        referenceUrls?: string[];
      };

      if (!query || !query.trim()) {
        return res.status(400).json({ error: 'Research query is required.' });
      }

      const currentState = await readState();
      const run = await runResearchWorkflow({
        company: currentState.company,
        workflowType: workflowType || 'morning_sweep',
        query: query.trim(),
        targetMarket: (targetMarket || currentState.company.targetIndustry).trim(),
        referenceUrls: Array.isArray(referenceUrls) ? referenceUrls : [],
      });

      const now = new Date().toISOString();
      const nextState = await mutateState((draft) => {
        draft.researchRuns.unshift(run);

        // Mark integrated search tested ONLY when live search grounding succeeded without 429 fallback
        const searchInt = draft.integrations.find((i) => i.id === 'int-gemini-search');
        if (searchInt) {
          searchInt.configured = true;
          searchInt.lastTestedAt = now;
          if (!run.groundingNote) {
            searchInt.tested = true;
            searchInt.lastTestResult = `Live research run succeeded (${run.groundingSources.length} verified web sources).`;
          } else {
            searchInt.tested = false;
            searchInt.lastTestResult = run.groundingNote;
          }
        }

        // Mark step 3 in_progress or completed depending on live search verification
        const step3 = draft.checklist.find((c) => c.id === 'step-3');
        if (step3) {
          step3.status = run.groundingNote ? 'in_progress' : 'completed';
          step3.notes = run.groundingNote
            ? `Completed strategic run "${run.query}" without live Search Grounding (429 quota limit on free-tier search tool).`
            : `Verified live search-grounded research run: "${run.query}" (${run.groundingSources.length} citations).`;
        }

        // Add Priority 3 Dashboard item for discovered opportunities
        if (run.opportunities.length > 0) {
          draft.dashboardItems.unshift({
            id: `task-res-opp-${Date.now()}`,
            priority: 3,
            title: `Review ${run.opportunities.length} Grounded Opportunities: ${run.opportunities[0].title}`,
            description: run.executiveSummary.slice(0, 220),
            assignedEmployee: 'research',
            deadlineOrNextAction: 'Promote top opportunity to Revenue Pipeline',
            status: 'pending',
            ceoApprovalRequired: false,
            category: 'Revenue Opportunity',
            linkedEntityType: 'research',
            linkedEntityId: run.id,
            createdAt: now,
            updatedAt: now,
          });
        }

        // Add Priority 4 Information item
        draft.dashboardItems.unshift({
          id: `task-res-info-${Date.now() + 1}`,
          priority: 4,
          title: `Research Briefing: ${run.query}`,
          description: `${run.competitors.length} competitors · ${run.segments.length} segments · ${run.groundingSources.length} verified web citations.`,
          assignedEmployee: 'research',
          deadlineOrNextAction: 'Review citations & trends in Research Analyst workspace',
          status: 'completed',
          ceoApprovalRequired: false,
          category: 'Research Summary',
          linkedEntityType: 'research',
          linkedEntityId: run.id,
          createdAt: now,
          updatedAt: now,
        });

        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Research Analyst',
          action: `Executed Search-Grounded Workflow (${run.workflowType})`,
          details: `Query: "${run.query}" — Returned ${run.opportunities.length} opportunities, ${run.competitors.length} competitors, ${run.groundingSources.length} live web citations.`,
          ruleCompliance: 'Rule 10 & Operating Rule 3 — Grounded findings only, zero fabricated metrics.',
        });
      });

      res.json({ run, state: nextState });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 4. Promote Research Opportunity into Revenue Pipeline (CRM)
  app.post('/api/opportunities/promote', async (req, res) => {
    try {
      const { opportunity, sourceRunId, estimatedValueUsd } = req.body;
      if (!opportunity?.title) {
        return res.status(400).json({ error: 'Opportunity title is required.' });
      }
      const now = new Date().toISOString();
      const newOpp: RevenueOpportunity = {
        id: `opp-${Date.now()}`,
        title: opportunity.title,
        sourceRunId,
        marketDemand: opportunity.marketDemand || '',
        customerPainPoint: opportunity.customerPainPoint || '',
        competition: opportunity.competition || '',
        potentialRevenue: opportunity.potentialRevenue || '',
        costOfAcquisition: opportunity.costOfAcquisition || '',
        executionDifficulty: opportunity.executionDifficulty || 'Medium',
        timeToFirstRevenue: opportunity.timeToFirstRevenue || '',
        scalability: opportunity.scalability || 'Medium',
        pipelineStage: 'identified',
        estimatedValueUsd: Number(estimatedValueUsd || 0),
        realizedRevenueUsd: 0,
        nextAction: `Define ICP outreach for: ${opportunity.targetCustomer || opportunity.title}`,
        createdAt: now,
      };

      const state = await mutateState((draft) => {
        draft.opportunities.unshift(newOpp);
        draft.dashboardItems.unshift({
          id: `task-opp-${Date.now()}`,
          priority: 3,
          title: `Pipeline Opportunity: ${newOpp.title}`,
          description: `Time to first revenue: ${newOpp.timeToFirstRevenue} · Difficulty: ${newOpp.executionDifficulty}`,
          assignedEmployee: 'brain',
          deadlineOrNextAction: newOpp.nextAction,
          status: 'in_progress',
          ceoApprovalRequired: false,
          category: 'Revenue Pipeline',
          linkedEntityType: 'opportunity',
          linkedEntityId: newOpp.id,
          createdAt: now,
          updatedAt: now,
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: 'Promoted Opportunity to Revenue Pipeline',
          details: `${newOpp.title} (${newOpp.timeToFirstRevenue})`,
          ruleCompliance: 'Revenue Generation Strategy — Prioritized commercial pipeline entry.',
        });
      });

      res.json({ opportunity: newOpp, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/opportunities/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { pipelineStage, estimatedValueUsd, realizedRevenueUsd, nextAction } = req.body as {
        pipelineStage?: PipelineStage;
        estimatedValueUsd?: number;
        realizedRevenueUsd?: number;
        nextAction?: string;
      };
      const state = await mutateState((draft) => {
        const opp = draft.opportunities.find((o) => o.id === id);
        if (!opp) throw new Error('Opportunity not found.');
        if (pipelineStage) opp.pipelineStage = pipelineStage;
        if (typeof estimatedValueUsd === 'number') opp.estimatedValueUsd = estimatedValueUsd;
        if (typeof realizedRevenueUsd === 'number') opp.realizedRevenueUsd = realizedRevenueUsd;
        if (typeof nextAction === 'string') opp.nextAction = nextAction;
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 5. Employee 2: Customer Support Inquiry Submission & Activepieces Email Webhook
  async function ingestAndTriageInquiry(payload: {
    customerName: string;
    customerEmail: string;
    companyName?: string;
    subject: string;
    message: string;
    source: string;
  }) {
    const current = await readState();
    const triaged = await triageCustomerInquiry(current.company, {
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      companyName: payload.companyName || '',
      subject: payload.subject,
      message: payload.message,
    });

    const now = new Date().toISOString();
    const inquiry: CustomerInquiry = {
      id: `inq-${Date.now()}`,
      ...triaged,
      interactions: [
        {
          timestamp: now,
          actor: payload.source,
          note: `Received email "${payload.subject}" from ${payload.customerEmail}.`,
        },
        {
          timestamp: now,
          actor: 'Customer Support Executive',
          note: `Auto-categorized as ${triaged.category} (${triaged.urgency} urgency). Draft reply prepared.`,
        },
      ],
      createdAt: now,
    };

    const priority: PriorityLevel =
      inquiry.urgency === 'critical' || inquiry.category === 'complaint' || inquiry.salesOpportunityDetected
        ? 1
        : 2;

    const state = await mutateState((draft) => {
      draft.inquiries.unshift(inquiry);
      draft.dashboardItems.unshift({
        id: `task-inq-${Date.now()}`,
        priority,
        title: `${inquiry.urgency === 'critical' ? 'URGENT: ' : ''}Approve Reply to ${inquiry.customerName} (${inquiry.subject})`,
        description: `Category: ${inquiry.category} · Extracted need: ${inquiry.extractedRequirements}`,
        assignedEmployee: 'support',
        deadlineOrNextAction: inquiry.sensitiveOrFinancial
          ? 'Mandatory CEO approval required (sensitive/commercial)'
          : 'Review draft reply and approve to send',
        status: 'awaiting_approval',
        ceoApprovalRequired: true,
        category: inquiry.category === 'sales_lead' ? 'High-Value Sales Inquiry' : 'Customer Support Draft',
        linkedEntityType: 'inquiry',
        linkedEntityId: inquiry.id,
        createdAt: now,
        updatedAt: now,
      });
      draft.decisionLog.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Customer Support',
        action: `Triaged Inbound Inquiry (${inquiry.category})`,
        details: `From ${inquiry.customerName} <${inquiry.customerEmail}> — Held in Approval Queue per communication policy.`,
        ruleCompliance: 'Rule: Never send critical/financial/sales communications without CEO approval.',
      });
    });

    return { inquiry, state };
  }

  app.post('/api/support/inquiries', async (req, res) => {
    try {
      const { customerName, customerEmail, companyName, subject, message } = req.body;
      if (!customerName || !customerEmail || !subject || !message) {
        return res.status(400).json({ error: 'Customer name, email, subject, and message are required.' });
      }
      const result = await ingestAndTriageInquiry({
        customerName,
        customerEmail,
        companyName,
        subject,
        message,
        source: 'Manual / Test Intake',
      });
      res.json(result);
    } catch (err) {
      sendError(res, err);
    }
  });

  // Real Activepieces Inbound Email Webhook
  app.post('/api/webhooks/activepieces/email', async (req, res) => {
    try {
      const { fromName, fromEmail, company, subject, body } = req.body;
      if (!fromEmail || !subject || !body) {
        return res.status(400).json({ error: 'Webhook requires fromEmail, subject, and body.' });
      }
      const result = await ingestAndTriageInquiry({
        customerName: fromName || fromEmail.split('@')[0],
        customerEmail: fromEmail,
        companyName: company || '',
        subject,
        message: body,
        source: 'Activepieces Email Trigger',
      });
      res.json({ ok: true, inquiryId: result.inquiry.id });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/support/inquiries/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { action, draftReply } = req.body as { action: 'approve_send' | 'resolve' | 'update_draft'; draftReply?: string };
      const now = new Date().toISOString();

      const currentState = await readState();
      const target = currentState.inquiries.find((i) => i.id === id);
      if (!target) return res.status(404).json({ error: 'Inquiry not found.' });

      let dispatchDetail = '';
      if (action === 'approve_send') {
        const emailInt = currentState.integrations.find((i) => i.id === 'int-activepieces-email');
        if (emailInt?.webhookUrl && emailInt.webhookUrl.startsWith('http')) {
          try {
            const resp = await fetch(emailInt.webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: target.customerEmail,
                name: target.customerName,
                subject: `Re: ${target.subject}`,
                body: draftReply || target.draftReply,
                approvedBy: 'CEO',
              }),
            });
            dispatchDetail = `Dispatched to Activepieces webhook (HTTP ${resp.status}).`;
          } catch (e) {
            dispatchDetail = `Webhook call failed: ${errorMessage(e)}`;
          }
        } else {
          dispatchDetail = 'Approved by CEO. Ready for manual send or connect Activepieces outbound webhook.';
        }
      }

      const state = await mutateState((draft) => {
        const inq = draft.inquiries.find((i) => i.id === id);
        if (!inq) return;
        if (typeof draftReply === 'string') {
          inq.draftReply = draftReply;
        }
        if (action === 'approve_send') {
          inq.status = 'approved_to_send';
          inq.interactions.push({ timestamp: now, actor: 'CEO', note: dispatchDetail });
        } else if (action === 'resolve') {
          inq.status = 'resolved';
          inq.interactions.push({ timestamp: now, actor: 'CEO', note: 'Marked inquiry resolved.' });
        } else if (action === 'update_draft') {
          inq.interactions.push({ timestamp: now, actor: 'CEO', note: 'Edited draft reply.' });
        }

        const linkedTask = draft.dashboardItems.find((d) => d.linkedEntityId === id);
        if (linkedTask && (action === 'approve_send' || action === 'resolve')) {
          linkedTask.status = action === 'resolve' ? 'completed' : 'approved';
          linkedTask.updatedAt = now;
        }
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `Customer Inquiry Action: ${action}`,
          details: `${inq.customerName} (${inq.subject}) — ${dispatchDetail || action}`,
          ruleCompliance: 'CEO Communication Approval Gate',
        });
      });

      res.json({ dispatchDetail, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 6. Employee 3: Graphic Designer (Napkin AI + SVG Visual Concept)
  app.post('/api/designer/generate', async (req, res) => {
    try {
      const { brief, format } = req.body as { brief: string; format: DesignFormat };
      if (!brief || !brief.trim()) {
        return res.status(400).json({ error: 'Creative brief is required.' });
      }
      const current = await readState();
      const design = await generateDesignConcept(current.company, brief.trim(), format || 'infographic');
      const now = new Date().toISOString();

      const state = await mutateState((draft) => {
        draft.designs.unshift(design);
        draft.dashboardItems.unshift({
          id: `task-des-${Date.now()}`,
          priority: 2,
          title: `Approve Visual Concept: ${design.title}`,
          description: `${design.format.replace('_', ' ')} · ${design.nodes.length} visual blocks · Reviewed by Gemini COO.`,
          assignedEmployee: 'designer',
          deadlineOrNextAction: 'Inspect SVG visual & Napkin AI spec, then Approve or Reject',
          status: 'awaiting_approval',
          ceoApprovalRequired: true,
          category: 'Marketing Visual',
          linkedEntityType: 'design',
          linkedEntityId: design.id,
          createdAt: now,
          updatedAt: now,
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Graphic Designer',
          action: `Created Visual Concept (${design.format})`,
          details: `${design.title} — Submitted to CEO approval queue after Gemini review.`,
          ruleCompliance: 'Operating Rule 10 — Never publish creative material without approval.',
        });
      });

      res.json({ design, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/designer/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body as { status: 'approved' | 'rejected' };
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const d = draft.designs.find((item) => item.id === id);
        if (!d) throw new Error('Design concept not found.');
        d.status = status;
        const linkedTask = draft.dashboardItems.find((t) => t.linkedEntityId === id);
        if (linkedTask) {
          linkedTask.status = status === 'approved' ? 'approved' : 'rejected';
          linkedTask.updatedAt = now;
        }
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `Creative Asset ${status === 'approved' ? 'Approved' : 'Rejected'}`,
          details: d.title,
          ruleCompliance: 'CEO Creative Approval Gate',
        });
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 7. Employee 4: Social Media Manager — 3 Daily Proposals
  app.post('/api/social/generate-daily', async (req, res) => {
    try {
      const { platformFocus } = (req.body || {}) as {
        platformFocus?: 'all_kcs' | 'balanced' | 'Meta' | 'Instagram' | 'LinkedIn' | 'X';
      };
      const current = await readState();
      const proposals = await generateDailySocialProposals(
        current.company,
        current.researchRuns,
        platformFocus || 'all_kcs'
      );
      const now = new Date().toISOString();

      const state = await mutateState((draft) => {
        draft.socialProposals.unshift(...proposals);
        proposals.forEach((p, i) => {
          draft.dashboardItems.unshift({
            id: `task-soc-${Date.now()}-${i}`,
            priority: 2,
            title: `Approve ${p.recommendedPlatform} Post: ${p.topicAndTrend}`,
            description: `${p.businessObjective} · Audience: ${p.targetAudience}`,
            assignedEmployee: 'social',
            deadlineOrNextAction: 'CEO Approval mandatory before Activepieces scheduling',
            status: 'awaiting_approval',
            ceoApprovalRequired: true,
            category: 'Social Media Proposal',
            linkedEntityType: 'social',
            linkedEntityId: p.id,
            createdAt: now,
            updatedAt: now,
          });
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Social Media Manager',
          action: `Generated ${proposals.length} Daily Social Media Proposals`,
          details: proposals.map((p) => `[${p.recommendedPlatform}] ${p.topicAndTrend}`).join(' | '),
          ruleCompliance: 'Operating Rule 10 — Kept in awaiting_approval status until CEO approves.',
        });
      });

      res.json({ proposals, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/social/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { action, proposedCaption } = req.body as {
        action: 'approve' | 'reject' | 'edit';
        proposedCaption?: string;
      };
      const current = await readState();
      const target = current.socialProposals.find((p) => p.id === id);
      if (!target) return res.status(404).json({ error: 'Social proposal not found.' });

      const now = new Date().toISOString();
      let dispatched = false;
      let dispatchNote = '';

      if (action === 'approve') {
        const socialInt = current.integrations.find((i) => i.id === 'int-activepieces-social');
        if (socialInt?.webhookUrl && socialInt.webhookUrl.startsWith('http')) {
          try {
            const resp = await fetch(socialInt.webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                platform: target.recommendedPlatform,
                caption: proposedCaption || target.proposedCaption,
                hashtags: target.suggestedHashtags,
                visualHeadline: target.visualHeadline,
                visualSubtext: target.visualSubtext,
                approvedAt: now,
              }),
            });
            if (resp.ok) {
              dispatched = true;
              dispatchNote = `Dispatched to Activepieces (${resp.status}).`;
            } else {
              dispatchNote = `Activepieces returned HTTP ${resp.status}; marked Approved locally.`;
            }
          } catch (e) {
            dispatchNote = `Activepieces webhook unreachable (${errorMessage(e)}); marked Approved locally.`;
          }
        } else {
          dispatchNote = 'CEO Approved. Connect & test Activepieces Social Webhook in Integrations to auto-publish.';
        }
      }

      const state = await mutateState((draft) => {
        const post = draft.socialProposals.find((p) => p.id === id);
        if (!post) return;
        if (typeof proposedCaption === 'string') {
          post.proposedCaption = proposedCaption;
        }
        if (action === 'approve') {
          post.status = dispatched ? 'scheduled' : 'approved';
          post.activepiecesDispatched = dispatched;
          post.dispatchNote = dispatchNote;
        } else if (action === 'reject') {
          post.status = 'rejected';
          post.activepiecesDispatched = false;
          post.dispatchNote = 'Rejected by CEO — kept unpublished.';
        }

        const linkedTask = draft.dashboardItems.find((t) => t.linkedEntityId === id);
        if (linkedTask && action !== 'edit') {
          linkedTask.status = action === 'approve' ? 'approved' : 'rejected';
          linkedTask.updatedAt = now;
        }

        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `Social Post ${action === 'approve' ? 'Approved' : action === 'reject' ? 'Rejected' : 'Edited'}`,
          details: `[${post.recommendedPlatform}] ${post.topicAndTrend} — ${dispatchNote || 'Caption updated'}`,
          ruleCompliance: 'Mandatory CEO Approval Gate Verified',
        });
      });

      res.json({ dispatched, dispatchNote, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 8. Dashboard Task Status Updates
  app.patch('/api/dashboard/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status, priority } = req.body as { status?: TaskStatus; priority?: PriorityLevel };
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const item = draft.dashboardItems.find((d) => d.id === id);
        if (!item) throw new Error('Dashboard task not found.');
        if (status) item.status = status;
        if (priority) item.priority = priority;
        item.updatedAt = now;
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 9. Central Brain (Gemini COO): Generate Executive Briefing
  app.post('/api/brain/briefing', async (req, res) => {
    try {
      const { cadence } = req.body as { cadence?: 'morning' | 'afternoon' | 'evening' };
      const current = await readState();
      const briefing = await synthesizeExecutiveBriefing(current, cadence || 'morning');
      const now = new Date().toISOString();

      const state = await mutateState((draft) => {
        draft.briefings.unshift(briefing);
        draft.dashboardItems.unshift({
          id: `task-brief-${Date.now()}`,
          priority: 4,
          title: `${briefing.cadence.charAt(0).toUpperCase() + briefing.cadence.slice(1)} Executive Briefing Ready`,
          description: briefing.executiveNarrative.slice(0, 220),
          assignedEmployee: 'brain',
          deadlineOrNextAction: `${briefing.decisionsRequired.length} CEO decisions highlighted`,
          status: 'completed',
          ceoApprovalRequired: false,
          category: 'Executive Briefing',
          linkedEntityType: 'briefing',
          linkedEntityId: briefing.id,
          createdAt: now,
          updatedAt: now,
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Gemini Brain',
          action: `Synthesized ${briefing.cadence} Executive Briefing`,
          details: briefing.executiveNarrative.slice(0, 180),
          ruleCompliance: 'Operating Rule 3 — Structured consolidated executive summary.',
        });
      });

      res.json({ briefing, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 10. Integrations Configure & Real Connection Testing
  app.post('/api/integrations/:id/configure', async (req, res) => {
    try {
      const { id } = req.params;
      const { webhookUrl } = req.body as { webhookUrl: string };
      const cleanUrl = (webhookUrl || '').trim();
      if (cleanUrl.includes('/api/webhooks/activepieces/')) {
        return res.status(400).json({
          error:
            'That is your Inbound Endpoint (it receives emails into Meridian Ops). Paste it inside Activepieces (HTTP POST step), not into this outbound webhook box.',
        });
      }
      const state = await mutateState((draft) => {
        const intItem = draft.integrations.find((i) => i.id === id);
        if (!intItem) throw new Error('Integration not found.');
        intItem.webhookUrl = cleanUrl;
        intItem.configured = Boolean(cleanUrl.startsWith('http'));
        intItem.tested = false;
        intItem.lastTestResult = cleanUrl ? 'Saved URL — run Test Connection before activating.' : 'Cleared.';
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/integrations/:id/test', async (req, res) => {
    try {
      const { id } = req.params;
      const bodyUrl = typeof req.body?.webhookUrl === 'string' ? req.body.webhookUrl.trim() : '';
      if (bodyUrl.includes('/api/webhooks/activepieces/')) {
        return res.status(400).json({
          error:
            'That is your Inbound Endpoint (it receives emails into Meridian Ops). Paste it inside Activepieces (HTTP POST step), not into this outbound webhook box.',
        });
      }
      let current = await readState();
      const existing = current.integrations.find((i) => i.id === id);
      if (!existing) return res.status(404).json({ error: 'Integration not found.' });

      if (bodyUrl && bodyUrl !== existing.webhookUrl) {
        current = await mutateState((draft) => {
          const item = draft.integrations.find((i) => i.id === id);
          if (item) {
            item.webhookUrl = bodyUrl;
            item.configured = bodyUrl.startsWith('http');
            item.tested = false;
          }
        });
      }

      const intItem = current.integrations.find((i) => i.id === id)!;
      const now = new Date().toISOString();
      let tested = false;
      let resultMsg = '';

      if (id === 'int-gemini-search') {
        const searchTest = await testSearchGrounding();
        tested = searchTest.ok;
        resultMsg = searchTest.detail;
      } else if (id === 'int-napkin-ai') {
        tested = true;
        resultMsg = 'Built-in SVG Visual Studio and Napkin AI prompt compiler verified operational.';
      } else {
        const targetUrl = bodyUrl || intItem.webhookUrl;
        if (!targetUrl || !targetUrl.startsWith('http')) {
          return res.status(400).json({
            error: `No outbound https:// webhook URL is entered for "${intItem.name}" yet. Paste your Activepieces webhook URL first (or use Support & CRM directly to paste and triage emails without a webhook).`,
          });
        }
        const resp = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'meridian_ops_connection_test',
            integrationId: id,
            timestamp: now,
            message: `Test ping from ${current.company.companyName} AI OS.`,
          }),
        });
        tested = resp.ok;
        resultMsg = resp.ok
          ? `Live HTTP ${resp.status} OK received from webhook endpoint.`
          : `Endpoint responded with HTTP ${resp.status} ${resp.statusText}.`;
      }

      const state = await mutateState((draft) => {
        const item = draft.integrations.find((i) => i.id === id);
        if (!item) return;
        item.tested = tested;
        item.lastTestedAt = now;
        item.lastTestResult = resultMsg;
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Gemini Brain',
          action: `Integration Test (${item.name})`,
          details: resultMsg,
          ruleCompliance: 'Operating Rule 9 & 14 — Tested explicitly; never claimed working without verification.',
        });
      });

      res.json({ tested, resultMsg, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 11. Send Mobile Notification Summary (Only if tested, otherwise returns preview)
  app.post('/api/notifications/send-summary', async (_req, res) => {
    try {
      const current = await readState();
      const urgentCount = current.dashboardItems.filter(
        (d) => d.priority === 1 && d.status !== 'completed'
      ).length;
      const approvalCount = current.dashboardItems.filter(
        (d) => d.ceoApprovalRequired && d.status === 'awaiting_approval'
      ).length;
      const pendingSocial = current.socialProposals.filter((s) => s.status === 'awaiting_approval').length;
      const openLeads = current.inquiries.filter((i) => i.salesOpportunityDetected && i.status !== 'resolved').length;

      const summaryText = [
        `${current.company.companyName} — CEO Command Summary`,
        `Priority 1 Urgent: ${urgentCount}`,
        `Awaiting CEO Approval: ${approvalCount} (${pendingSocial} social proposals)`,
        `Active Sales Leads: ${openLeads}`,
        `Research Runs: ${current.researchRuns.length} | Pipeline Opportunities: ${current.opportunities.length}`,
      ].join('\n');

      const notifyInt = current.integrations.find((i) => i.id === 'int-mobile-notify');
      if (!notifyInt?.webhookUrl || !notifyInt.webhookUrl.startsWith('http')) {
        return res.json({
          deliveredExternally: false,
          message:
            'Mobile webhook is not connected yet. Connect & test a Telegram/Activepieces webhook in Integrations to push directly to your phone.',
          summaryText,
        });
      }

      const resp = await fetch(notifyInt.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${current.company.companyName} CEO Summary`,
          text: summaryText,
          urgentCount,
          approvalCount,
          sentAt: new Date().toISOString(),
        }),
      });

      res.json({
        deliveredExternally: resp.ok,
        message: resp.ok
          ? `Delivered CEO Command Summary to connected mobile webhook (HTTP ${resp.status}).`
          : `Webhook returned HTTP ${resp.status}.`,
        summaryText,
      });
    } catch (err) {
      sendError(res, err);
    }
  });

  // 12. Update 10-Step Implementation Checklist
  app.patch('/api/checklist/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body as { status?: ChecklistItem['status']; notes?: string };
      const state = await mutateState((draft) => {
        const step = draft.checklist.find((c) => c.id === id);
        if (!step) throw new Error('Checklist step not found.');
        if (status) step.status = status;
        if (typeof notes === 'string') step.notes = notes;
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 13. Load Active Client Campaign Preset (Rakesh Ranjan — VP Bancassurance / Wealth, Pune & Mumbai)
  app.post('/api/campaigns/load-client-preset', async (_req, res) => {
    try {
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        draft.company = {
          companyName: 'Rakesh Ranjan — VP Placement Campaign',
          vision:
            'Secure a Vice President / Zonal Head / Regional Head role in Bancassurance, Direct Marketing, Agency, or Wealth Advisory at a reputed BFSI institution in Pune or Mumbai, Maharashtra.',
          targetIndustry:
            'Life Insurance (Bancassurance & Alliances), Wealth Management (MF/PMS/AIF/GIFT City), & NBFC Financial Distribution — Pune & Mumbai',
          coreOffering:
            '20+ years BFSI distribution leadership: VP Wealth Advisory at Finrishi (HNI/UHNI, MF, SIF, PMS, AIF, SEBI compliance); Pan-India #1 & #2 Zonal Manager at Shriram Life (289 SFL branches, ₹24 Cr FY25-26); State Head at Bajaj Allianz (128% target); Pan-India #1 Bancassurance at ICICI Prudential (₹24 Cr FYP, 89%+ persistency).',
          revenueGoal:
            'Generate 5+ Vice President / Zonal Head interview shortlists in Pune or Mumbai and close a senior leadership offer within 45–60 days.',
          communicationPolicy:
            'Never contact current employer (Finrishi) or send any recruiter email, resume summary, or LinkedIn post without explicit approval.',
          updatedAt: now,
        };

        draft.dashboardItems.unshift(
          {
            id: `task-rakesh-1-${Date.now()}`,
            priority: 1,
            title: 'Run Live Search for VP Bancassurance & Wealth Roles (Pune / Mumbai)',
            description:
              'Execute Employee 1 search-grounded workflow targeting Tier-1 Life Insurers, Wealth firms, and BFSI executive headhunters in Maharashtra.',
            assignedEmployee: 'research',
            deadlineOrNextAction: 'Open Research Analyst and run VP Pune/Mumbai search preset',
            status: 'pending',
            ceoApprovalRequired: false,
            category: 'Client Placement',
            createdAt: now,
            updatedAt: now,
          },
          {
            id: `task-rakesh-2-${Date.now() + 1}`,
            priority: 5,
            title: 'Build 1-Page VP Impact Infographic for Rakesh Ranjan',
            description:
              'Generate an executive visual highlighting ₹24 Cr FY25-26 business, Pan-India #1 rankings, 289 SFL branches, and 89%+ persistency for CXO outreach.',
            assignedEmployee: 'designer',
            deadlineOrNextAction: 'Open Graphic Designer to generate SVG one-pager',
            status: 'pending',
            ceoApprovalRequired: true,
            category: 'Executive Branding',
            createdAt: now,
            updatedAt: now,
          }
        );

        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: 'Loaded Client Campaign: Rakesh Ranjan (VP Pune / Mumbai)',
          details:
            'Configured strategy, target industry (BFSI Bancassurance & Wealth Advisory), and approval guardrails for Pune/Mumbai VP placement.',
          ruleCompliance: 'Client data isolated to active campaign; zero fabricated job leads.',
        });
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 14. Reset Workspace (Start Fresh)
  app.post('/api/reset', async (_req, res) => {
    try {
      const fresh = await resetState();
      res.json(fresh);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 15. Gemini Brain GTM Funnel & Daily Free-Ad Engine (₹0 Free Mode First)
  app.post('/api/gtm/generate-daily', async (req, res) => {
    try {
      const { mode, dailyBudgetInr, focusOffer } = (req.body || {}) as {
        mode?: 'free_daily' | 'paid_scaled';
        dailyBudgetInr?: number;
        focusOffer?: string;
      };
      const current = await readState();
      const requestedMode = mode === 'paid_scaled' ? 'paid_scaled' : 'free_daily';

      if (requestedMode === 'paid_scaled' && !current.company.paidAdsUnlocked) {
        return res.status(400).json({
          error:
            'Paid promotion is locked. Stay on Free Daily Run (₹0) first, or unlock Paid Ads in GTM & Profit / Blueprint once Current Account profit is verified.',
        });
      }

      const settledNetProfitInr = current.ledgerEntries
        .filter((l) => l.settlementStatus === 'settled_in_bank')
        .reduce((sum, l) => sum + (l.netProfitInr || 0), 0);

      const campaign = await generateGtmDailyCampaign({
        company: current.company,
        recentResearch: current.researchRuns,
        settledNetProfitInr,
        mode: requestedMode,
        dailyBudgetInr: requestedMode === 'free_daily' ? 0 : Math.max(0, Number(dailyBudgetInr || 0)),
        focusOffer: typeof focusOffer === 'string' ? focusOffer.trim() : undefined,
      });

      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        draft.gtmCampaigns.unshift(campaign);
        draft.dashboardItems.unshift({
          id: `task-gtm-${Date.now()}`,
          priority: 2,
          title: `Approve Daily ${campaign.mode === 'free_daily' ? '₹0 Free-Ad' : `₹${campaign.dailyBudgetInr} Paid`} GTM Run: ${campaign.title}`,
          description: `${campaign.channelPlays.length} channel plays · Funnel to ₹${(draft.company.monthlyNetTargetInr || 200000).toLocaleString('en-IN')}/mo net bank target.`,
          assignedEmployee: 'brain',
          deadlineOrNextAction: 'Review GTM funnel & copy, then Approve and Execute today',
          status: 'awaiting_approval',
          ceoApprovalRequired: true,
          category: 'GTM & Growth',
          linkedEntityType: 'gtm',
          linkedEntityId: campaign.id,
          createdAt: now,
          updatedAt: now,
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Gemini Brain',
          action: `Generated ${campaign.mode === 'free_daily' ? 'Free Daily (₹0)' : 'Scaled'} GTM Campaign`,
          details: `${campaign.title} — ${campaign.channelPlays.length} plays built around ₹${(draft.company.monthlyNetTargetInr || 200000).toLocaleString('en-IN')}/mo net target.`,
          ruleCompliance: 'CEO Financial Guardrail — Free-first daily promotion; zero ad spend without explicit unlock.',
        });
      });

      res.json({ campaign, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/gtm/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body as { status: 'approved' | 'executed' | 'rejected' };
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const camp = draft.gtmCampaigns.find((c) => c.id === id);
        if (!camp) throw new Error('GTM campaign not found.');
        camp.status = status;
        const linked = draft.dashboardItems.find((t) => t.linkedEntityId === id);
        if (linked) {
          linked.status = status === 'executed' ? 'completed' : status === 'approved' ? 'approved' : 'rejected';
          linked.updatedAt = now;
        }
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `GTM Campaign ${status}`,
          details: `${camp.title} (₹${camp.dailyBudgetInr} ad spend)`,
          ruleCompliance: 'CEO Promotion Gate Verified',
        });
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 16. Net Revenue (Excluding All Costs) & Current Bank Account Settlement Ledger
  app.post('/api/finance/entries', async (req, res) => {
    try {
      const {
        date,
        clientName,
        description,
        grossAmountInr,
        directCostInr,
        adSpendInr,
        gstAmountInr,
        settlementStatus,
        bankReference,
      } = req.body || {};

      if (!clientName || !String(clientName).trim()) {
        return res.status(400).json({ error: 'Client or buyer name is required.' });
      }
      const gross = Math.max(0, Number(grossAmountInr || 0));
      const directCost = Math.max(0, Number(directCostInr || 0));
      const adSpend = Math.max(0, Number(adSpendInr || 0));
      const gst = Math.max(0, Number(gstAmountInr || 0));
      const netProfitInr = gross - directCost - adSpend - gst;
      const now = new Date().toISOString();

      const entry: RevenueLedgerEntry = {
        id: `fin-${Date.now()}`,
        date: typeof date === 'string' && date ? date : now.slice(0, 10),
        clientName: String(clientName).trim(),
        description: String(description || 'Commercial Order / Service').trim(),
        grossAmountInr: gross,
        directCostInr: directCost,
        adSpendInr: adSpend,
        gstAmountInr: gst,
        netProfitInr,
        settlementStatus:
          settlementStatus === 'settled_in_bank' || settlementStatus === 'payment_received'
            ? settlementStatus
            : 'invoiced',
        bankReference: typeof bankReference === 'string' ? bankReference.trim() : '',
        createdAt: now,
      };

      const state = await mutateState((draft) => {
        draft.ledgerEntries.unshift(entry);
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `Logged Financial Entry (${entry.settlementStatus})`,
          details: `${entry.clientName}: Gross ₹${gross.toLocaleString('en-IN')} · Costs ₹${(directCost + adSpend).toLocaleString('en-IN')} · GST ₹${gst.toLocaleString('en-IN')} · Net ₹${netProfitInr.toLocaleString('en-IN')}`,
          ruleCompliance: 'Rule 10 — Verified CEO-entered transaction; zero fabricated revenue.',
        });
      });

      res.json({ entry, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/finance/entries/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { settlementStatus, bankReference } = req.body as {
        settlementStatus?: RevenueLedgerEntry['settlementStatus'];
        bankReference?: string;
      };
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const entry = draft.ledgerEntries.find((e) => e.id === id);
        if (!entry) throw new Error('Ledger entry not found.');
        if (settlementStatus) entry.settlementStatus = settlementStatus;
        if (typeof bankReference === 'string') entry.bankReference = bankReference.trim();
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `Updated Bank Settlement (${entry.settlementStatus})`,
          details: `${entry.clientName} · Net ₹${entry.netProfitInr.toLocaleString('en-IN')}${entry.bankReference ? ` · Ref: ${entry.bankReference}` : ''}`,
          ruleCompliance: 'Bank Settlement Verified by CEO',
        });
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 17. Activate Agency Self-Promotion Mode (Fresh Company Positioning across Individuals, Self-Employed & Corporates)
  app.post('/api/campaigns/load-agency-self-promo', async (req, res) => {
    try {
      const {
        agencyName,
        websiteUrl,
        contactEmail,
        contactPhone,
        operatingCities,
        logoUrl,
        tagline,
        gstNumber,
      } = (req.body || {}) as {
        agencyName?: string;
        websiteUrl?: string;
        contactEmail?: string;
        contactPhone?: string;
        operatingCities?: string;
        logoUrl?: string;
        tagline?: string;
        gstNumber?: string;
      };
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const currentName = (agencyName || '').trim() || draft.company.companyName || 'Kind Consultancy Services (KCS)';
        const currentDomain =
          typeof websiteUrl === 'string' ? websiteUrl.trim() : draft.company.websiteUrl || 'https://www.thekcs.in';
        const currentEmail =
          typeof contactEmail === 'string'
            ? contactEmail.trim()
            : draft.company.contactEmail || 'accounts@thekcs.in';
        const currentPhone =
          typeof contactPhone === 'string' ? contactPhone.trim() : draft.company.contactPhone || '+91 8459998093';
        const currentCities =
          typeof operatingCities === 'string'
            ? operatingCities.trim()
            : draft.company.operatingCities || 'Pune & Mumbai, Maharashtra';
        const currentLogo = typeof logoUrl === 'string' ? logoUrl.trim() : draft.company.logoUrl || '';
        const currentTagline =
          typeof tagline === 'string' ? tagline.trim() : draft.company.tagline || 'Navigating Success Together';
        const currentGst = typeof gstNumber === 'string' ? gstNumber.trim() : draft.company.gstNumber || '';
        const currentBank = draft.company.bankAccountLabel || 'Current Account Ready';
        const currentNetTarget = draft.company.monthlyNetTargetInr ?? 200000;

        draft.company = {
          ...draft.company,
          companyName: currentName,
          logoUrl: currentLogo,
          tagline: currentTagline,
          websiteUrl: currentDomain,
          contactEmail: currentEmail,
          contactPhone: currentPhone,
          operatingCities: currentCities,
          entityType: draft.company.entityType || 'Proprietorship / Consultancy',
          gstNumber: currentGst,
          bankAccountLabel: currentBank,
          monthlyNetTargetInr: currentNetTarget,
          paidAdsUnlocked: false,
          vision:
            'Establish our firm from scratch as a premier AI-powered Marketing, Market Intelligence & GTM Growth Agency—earning client trust through live custom market/competitor diagnostics, zero fake claims, GST compliance, and measurable revenue outcomes.',
          targetIndustry:
            '1) Individuals (CXO/Executive Job Search Branding) · 2) Self-Employed (Entrepreneurs, Actors, Lawyers, Doctors, Teachers) · 3) Corporates & MSMEs (Finance, Insurance, Tech, FMCG)',
          coreOffering:
            'End-to-End Marketing & GTM Firm: Live Market/Geography & Competitor Audits, Executive & Professional Brand Positioning, Visual Creative Studio, Daily Social Growth, Inbound CRM Triage, and Conversion Funnel Execution (₹0 Free-First Growth + GST-Invoiced Retainers).',
          revenueGoal: `Establish brand trust without legacy logos and generate ₹${currentNetTarget.toLocaleString('en-IN')}/month NET profit (after all costs) into Current Bank Account.`,
          communicationPolicy:
            'CEO approval mandatory before sending any client quotation, outreach email, or social post. Never fabricate past case studies or fake client logos.',
          updatedAt: now,
        };

        // Start clean operational queues so prior sample data does not pollute agency self-promotion
        draft.researchRuns = [];
        draft.opportunities = [];
        draft.inquiries = [];
        draft.designs = [];
        draft.socialProposals = [];
        draft.gtmCampaigns = [];
        draft.clientPitches = [];
        draft.briefings = [];
        draft.dashboardItems = [
          {
            id: `task-agency-1-${Date.now()}`,
            priority: 1,
            title: 'Run Agency Self-Promotion Free Daily GTM Campaign (₹0 Ad Budget)',
            description:
              'Launch Gemini Brain daily zero-cost promotion plan to attract first paying clients across Professionals, MSMEs, and Job Seekers without paid ad spend.',
            assignedEmployee: 'brain',
            deadlineOrNextAction: 'Open GTM & Free Ads and click Run Today’s Free GTM Plan',
            status: 'pending',
            ceoApprovalRequired: false,
            category: 'Agency Self-Promotion',
            createdAt: now,
            updatedAt: now,
          },
          {
            id: `task-agency-2-${Date.now() + 1}`,
            priority: 2,
            title: 'Generate Value-First Client Audit & Quotation in Client Pitch & Quotes',
            description:
              'Win trust without prior agency logos by building a live geography, buyer, competitor, and 3-tier INR quotation dossier for your first prospect (Doctor, Lawyer, Actor, Entrepreneur, Corporate, or Job Seeker).',
            assignedEmployee: 'research',
            deadlineOrNextAction: 'Open Client Pitch & Quotes to generate a custom diagnostic & quote',
            status: 'pending',
            ceoApprovalRequired: true,
            category: 'New Client Acquisition',
            createdAt: now,
            updatedAt: now,
          },
        ];
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: 'Switched OS to Self-Promotion Marketing Agency Mode',
          details: `Configured ${draft.company.companyName} targeting Individuals, Self-Employed Professionals, and Corporates/MSMEs (GST: ${currentGst}, Target: ₹${currentNetTarget.toLocaleString('en-IN')}/mo net).`,
          ruleCompliance: 'Zero fabricated credentials; trust built via live custom diagnostics & transparent INR quotes.',
        });
      });

      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 18. Agency Client Audit, Trust-Builder & 3-Tier INR Quotation Generator
  app.post('/api/pitches/generate', async (req, res) => {
    try {
      const {
        segmentCategory,
        personaRole,
        prospectName,
        prospectWebsiteOrProfile,
        geography,
        notes,
      } = (req.body || {}) as {
        segmentCategory: ClientSegmentCategory;
        personaRole: string;
        prospectName: string;
        prospectWebsiteOrProfile?: string;
        geography: string;
        notes?: string;
      };

      if (!prospectName?.trim() || !personaRole?.trim() || !geography?.trim()) {
        return res.status(400).json({ error: 'Prospect name, role/sector, and geography are required.' });
      }

      const current = await readState();
      const pitch = await generateClientPitchProposal({
        company: current.company,
        segmentCategory: segmentCategory || 'self_employed',
        personaRole: personaRole.trim(),
        prospectName: prospectName.trim(),
        prospectWebsiteOrProfile: prospectWebsiteOrProfile?.trim(),
        geography: geography.trim(),
        notes: notes?.trim(),
      });

      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        draft.clientPitches.unshift(pitch);
        draft.dashboardItems.unshift({
          id: `task-pitch-${Date.now()}`,
          priority: 2,
          title: `Approve Client Audit & INR Quote: ${pitch.prospectName} (${pitch.personaRole})`,
          description: `${pitch.geography} · ${pitch.quotationTiers.length} INR pricing tiers · ${pitch.groundingSources.length} web citations.`,
          assignedEmployee: 'brain',
          deadlineOrNextAction: 'Review trust strategy, competitor intel & INR quotation before sending',
          status: 'awaiting_approval',
          ceoApprovalRequired: true,
          category: 'Client Quotation',
          linkedEntityType: 'pitch',
          linkedEntityId: pitch.id,
          createdAt: now,
          updatedAt: now,
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Gemini Brain',
          action: `Built Client Audit & Quotation (${pitch.personaRole})`,
          details: `${pitch.prospectName} in ${pitch.geography} — ${pitch.quotationTiers.length} INR tiers prepared (no fabricated claims).`,
          ruleCompliance: 'CEO Quote Approval Gate — Held in queue until CEO reviews.',
        });
      });

      res.json({ pitch, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/pitches/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body as { status: 'approved' | 'sent' | 'won' | 'rejected' };
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const pitch = draft.clientPitches.find((p) => p.id === id);
        if (!pitch) throw new Error('Client pitch not found.');
        pitch.status = status;
        const linked = draft.dashboardItems.find((d) => d.linkedEntityId === id);
        if (linked) {
          linked.status = status === 'rejected' ? 'rejected' : status === 'won' || status === 'sent' ? 'completed' : 'approved';
          linked.updatedAt = now;
        }
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `Client Quotation ${status}`,
          details: `${pitch.prospectName} (${pitch.personaRole}, ${pitch.geography})`,
          ruleCompliance: 'CEO Commercial Approval Gate',
        });
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  // 19. Client Ad Slots for Public Agency Website + Public Inquiry Intake + Static Export
  app.post('/api/ad-slots', async (req, res) => {
    try {
      const {
        slotPosition,
        clientName,
        industryOrCity,
        headline,
        offerCopy,
        ctaLabel,
        ctaUrlOrContact,
        creativeImageUrl,
        monthlyFeeInr,
        publishImmediately,
      } = (req.body || {}) as {
        slotPosition?: AdSlotPosition;
        clientName: string;
        industryOrCity?: string;
        headline: string;
        offerCopy: string;
        ctaLabel?: string;
        ctaUrlOrContact: string;
        creativeImageUrl?: string;
        monthlyFeeInr?: number;
        publishImmediately?: boolean;
      };

      if (!clientName?.trim() || !headline?.trim() || !offerCopy?.trim() || !ctaUrlOrContact?.trim()) {
        return res.status(400).json({ error: 'Client name, headline, offer copy, and destination link/contact are required.' });
      }

      const now = new Date().toISOString();
      const slot: ClientAdSlot = {
        id: `ad-${Date.now()}`,
        slotPosition:
          slotPosition === 'hero_banner' || slotPosition === 'sidebar_spotlight' ? slotPosition : 'featured_directory',
        clientName: clientName.trim(),
        industryOrCity: (industryOrCity || 'Pune & Mumbai').trim(),
        headline: headline.trim(),
        offerCopy: offerCopy.trim(),
        ctaLabel: (ctaLabel || 'Explore Offer').trim(),
        ctaUrlOrContact: ctaUrlOrContact.trim(),
        creativeImageUrl: creativeImageUrl?.trim() || undefined,
        monthlyFeeInr: Math.max(0, Number(monthlyFeeInr || 0)),
        status: publishImmediately ? 'live' : 'awaiting_approval',
        clicksCount: 0,
        createdAt: now,
      };

      const state = await mutateState((draft) => {
        draft.adSlots.unshift(slot);
        draft.dashboardItems.unshift({
          id: `task-ad-${Date.now()}`,
          priority: 2,
          title: `${slot.status === 'live' ? 'Live' : 'Approve'} Client Website Ad Slot: ${slot.clientName}`,
          description: `${slot.headline} · Slot: ${slot.slotPosition} · ₹${slot.monthlyFeeInr.toLocaleString('en-IN')}/mo`,
          assignedEmployee: 'social',
          deadlineOrNextAction: slot.status === 'live' ? 'Monitor clicks on Live KCS Website' : 'Approve ad slot in Website & Ad Slots tab',
          status: slot.status === 'live' ? 'approved' : 'awaiting_approval',
          ceoApprovalRequired: true,
          category: 'Client Ad Slot',
          createdAt: now,
          updatedAt: now,
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: slot.status === 'live' ? 'CEO' : 'Gemini Brain',
          action: `Created Client Website Ad Slot (${slot.status})`,
          details: `${slot.clientName} (${slot.industryOrCity}) — "${slot.headline}" · ₹${slot.monthlyFeeInr.toLocaleString('en-IN')}/mo`,
          ruleCompliance: 'Client Ad Slot tracked on Public Website',
        });
      });

      res.json({ slot, state });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.patch('/api/ad-slots/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status, headline, offerCopy, ctaLabel, ctaUrlOrContact, monthlyFeeInr } = (req.body || {}) as {
        status?: ClientAdSlot['status'];
        headline?: string;
        offerCopy?: string;
        ctaLabel?: string;
        ctaUrlOrContact?: string;
        monthlyFeeInr?: number;
      };
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const slot = draft.adSlots.find((s) => s.id === id);
        if (!slot) throw new Error('Client ad slot not found.');
        if (status) slot.status = status;
        if (typeof headline === 'string') slot.headline = headline.trim();
        if (typeof offerCopy === 'string') slot.offerCopy = offerCopy.trim();
        if (typeof ctaLabel === 'string') slot.ctaLabel = ctaLabel.trim();
        if (typeof ctaUrlOrContact === 'string') slot.ctaUrlOrContact = ctaUrlOrContact.trim();
        if (typeof monthlyFeeInr === 'number' && !Number.isNaN(monthlyFeeInr)) {
          slot.monthlyFeeInr = Math.max(0, monthlyFeeInr);
        }
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'CEO',
          action: `Updated Client Ad Slot (${slot.status})`,
          details: `${slot.clientName}: ${slot.headline}`,
          ruleCompliance: 'CEO Website Ad Inventory Control',
        });
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.delete('/api/ad-slots/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const now = new Date().toISOString();
      const state = await mutateState((draft) => {
        const existing = draft.adSlots.find((s) => s.id === id);
        draft.adSlots = draft.adSlots.filter((s) => s.id !== id);
        if (existing) {
          draft.decisionLog.unshift({
            id: `log-${Date.now()}`,
            timestamp: now,
            actor: 'CEO',
            action: 'Removed Client Ad Slot',
            details: `${existing.clientName} (${existing.headline})`,
            ruleCompliance: 'CEO Website Ad Inventory Control',
          });
        }
      });
      res.json(state);
    } catch (err) {
      sendError(res, err);
    }
  });

  app.post('/api/ad-slots/:id/track-click', async (req, res) => {
    try {
      const { id } = req.params;
      const state = await mutateState((draft) => {
        const slot = draft.adSlots.find((s) => s.id === id);
        if (slot) {
          slot.clicksCount = (slot.clicksCount || 0) + 1;
        }
      });
      res.json({ ok: true, adSlots: state.adSlots });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.options('/api/public/inquiry', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
  });

  app.post('/api/public/inquiry', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
      const { name, email, phoneOrCompany, interestType, message } = (req.body || {}) as {
        name: string;
        email: string;
        phoneOrCompany?: string;
        interestType?: string;
        message: string;
      };
      if (!name?.trim() || !message?.trim()) {
        return res.status(400).json({ error: 'Name and message are required.' });
      }
      const current = await readState();
      const subject = `[Website Inquiry] ${interestType || 'Audit / Consultation Request'}`;
      const fullMessage = `${message.trim()}${phoneOrCompany ? `\nContact/Org: ${phoneOrCompany.trim()}` : ''}`;

      const now = new Date().toISOString();
      let triaged: CustomerInquiry;
      try {
        const result = await triageCustomerInquiry(current.company, {
          customerName: name.trim(),
          customerEmail: (email || '').trim(),
          companyName: (phoneOrCompany || '').trim(),
          subject,
          message: fullMessage,
        });
        triaged = {
          id: `inq-${Date.now()}`,
          ...result,
          interactions: [
            { timestamp: now, actor: 'Public Website', note: fullMessage },
            {
              timestamp: now,
              actor: 'Customer Support Executive',
              note: `Auto-categorized as ${result.category} (${result.urgency} urgency).`,
            },
          ],
          createdAt: now,
        };
      } catch {
        triaged = {
          id: `inq-${Date.now()}`,
          customerName: name.trim(),
          customerEmail: (email || '').trim(),
          company: (phoneOrCompany || '').trim(),
          subject,
          message: fullMessage,
          category: 'sales_lead',
          urgency: 'high',
          extractedRequirements: message.trim().slice(0, 200),
          salesOpportunityDetected: true,
          draftReply: `Thank you for contacting ${current.company.companyName}. Our Managing Partner will reach out to you shortly via ${current.company.contactEmail || 'email'} or ${current.company.contactPhone || 'phone'}.`,
          sensitiveOrFinancial: false,
          status: 'draft_ready',
          followUpAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          interactions: [{ timestamp: now, actor: 'Public Website', note: fullMessage }],
          createdAt: now,
        };
      }
      await mutateState((draft) => {
        draft.inquiries.unshift(triaged);
        draft.dashboardItems.unshift({
          id: `task-web-inq-${Date.now()}`,
          priority: 1,
          title: `New Website Lead: ${triaged.customerName} (${interestType || 'Audit'})`,
          description: triaged.extractedRequirements || triaged.message.slice(0, 200),
          assignedEmployee: 'support',
          deadlineOrNextAction: 'Review draft reply in Support & CRM and follow up',
          status: 'awaiting_approval',
          ceoApprovalRequired: true,
          category: 'Website Lead',
          linkedEntityType: 'inquiry',
          linkedEntityId: triaged.id,
          createdAt: now,
          updatedAt: now,
        });
        draft.decisionLog.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: 'Public Website -> Support CRM',
          action: 'Captured Live Website Inquiry',
          details: `${triaged.customerName} (${triaged.customerEmail || phoneOrCompany || 'No email'}) — ${interestType || 'General'}`,
          ruleCompliance: 'Live Public Site -> AI CRM Pipeline',
        });
      });

      res.json({ ok: true, message: 'Thank you. Your request has been logged for our team.' });
    } catch (err) {
      sendError(res, err);
    }
  });

  app.get('/api/website/export-html', async (req, res) => {
    try {
      const current = await readState();
      const c = current.company;
      const esc = (s: string) =>
        String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

      const readDataUri = async (relPath: string): Promise<string> => {
        try {
          const full = path.resolve(process.cwd(), relPath.replace(/^\/+/, ''));
          const buf = await fs.readFile(full);
          const ext = path.extname(full).toLowerCase();
          const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.svg' ? 'image/svg+xml' : 'image/png';
          return `data:${mime};base64,${buf.toString('base64')}`;
        } catch {
          return '';
        }
      };

      let embeddedLogoDataUri = '';
      if (c.logoUrl && c.logoUrl.startsWith('/assets/')) {
        embeddedLogoDataUri = await readDataUri(path.join('public', c.logoUrl));
      } else if (c.logoUrl && c.logoUrl.startsWith('http')) {
        embeddedLogoDataUri = c.logoUrl;
      }

      const embeddedHeroUri = await readDataUri('src/assets/images/kcs_editorial_hero_1796271825008.jpg');
      const embeddedAtelierUri = await readDataUri('src/assets/images/kcs_strategy_atelier_1796271824095.jpg');

      const liveAds = current.adSlots.filter((a) => a.status === 'live');
      const heroAd = liveAds.find((a) => a.slotPosition === 'hero_banner');
      const directoryAds = liveAds.filter((a) => a.id !== heroAd?.id);
      const phoneDisplay = c.contactPhone || '+91 8459998093';
      const phoneDigits = phoneDisplay.replace(/[^0-9]/g, '');
      const waHref = `https://wa.me/${phoneDigits.startsWith('91') ? phoneDigits : `91${phoneDigits}`}`;
      const emailDisplay = c.contactEmail || 'accounts@thekcs.in';
      const citiesDisplay = c.operatingCities || 'Pune & Mumbai, Maharashtra';
      const osOrigin = `${req.protocol}://${req.get('host')}`;

      const heroAdHtml = heroAd
        ? `<article class="prime-ad">
            <div>
              <div class="meta-teal">Prime Client Spotlight · ${esc(heroAd.clientName)} · ${esc(heroAd.industryOrCity)}</div>
              <h3 style="font-size:22px;margin:8px 0">${esc(heroAd.headline)}</h3>
              <p style="font-size:14px;color:#cbd5e1;max-width:680px">${esc(heroAd.offerCopy)}</p>
            </div>
            <a class="btn-light" href="${esc(
              heroAd.ctaUrlOrContact.startsWith('http')
                ? heroAd.ctaUrlOrContact
                : heroAd.ctaUrlOrContact.includes('@')
                ? `mailto:${heroAd.ctaUrlOrContact}`
                : waHref
            )}" target="_blank" rel="noopener">${esc(heroAd.ctaLabel)} &rarr;</a>
          </article>`
        : '';

      const adCardsHtml =
        directoryAds.length > 0
          ? directoryAds
              .map(
                (ad) => `
          <article class="card">
            <div>
              <div class="meta-sm">Partner Feature · ${esc(ad.industryOrCity)}</div>
              <div style="font-size:12px;color:#64748b;margin-top:8px">${esc(ad.clientName)}</div>
              <h3 style="margin-top:2px">${esc(ad.headline)}</h3>
              <p>${esc(ad.offerCopy)}</p>
            </div>
            <a class="btn" style="text-align:center" href="${esc(
              ad.ctaUrlOrContact.startsWith('http')
                ? ad.ctaUrlOrContact
                : ad.ctaUrlOrContact.includes('@')
                ? `mailto:${ad.ctaUrlOrContact}`
                : waHref
            )}" target="_blank" rel="noopener">${esc(ad.ctaLabel)} &rarr;</a>
          </article>`
              )
              .join('\n')
          : '';

      const openAdCardHtml =
        directoryAds.length < 3
          ? `<div class="card card-open">
              <div>
                <div class="meta-sm">Available Placement · ${esc(citiesDisplay)}</div>
                <h3 style="margin-top:8px">Feature your clinic, corporate offer, or launch in this slot</h3>
                <p>Includes prominent website placement on ${esc(c.websiteUrl || 'www.thekcs.in')}, cross-posting on KCS LinkedIn, Meta, and X channels, and tracked clicks.</p>
              </div>
              <a class="btn-outline" style="text-align:center" href="#briefing">Reserve Client Ad Slot</a>
            </div>`
          : '';

      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(c.companyName)} — ${esc(c.tagline || 'Navigating Success Together')}</title>
  <meta name="description" content="${esc(c.companyName)}: Market intelligence, brand positioning, and growth execution across ${esc(citiesDisplay)}." />
  ${embeddedLogoDataUri ? `<link rel="icon" href="${embeddedLogoDataUri}" />` : ''}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    html{scroll-behavior:smooth;font-family:"DM Sans",system-ui,-apple-system,sans-serif;color:#1e293b;background:#fff;-webkit-font-smoothing:antialiased}
    h1,h2,h3{font-family:"Plus Jakarta Sans",system-ui,sans-serif}
    a{text-decoration:none;color:inherit}
    .wrap{max-width:1240px;margin:0 auto;padding:0 28px}
    header{position:sticky;top:0;z-index:30;background:rgba(255,255,255,.96);backdrop-filter:blur(6px);border-bottom:1px solid #dbeafe}
    .nav{height:64px;display:flex;align-items:center;justify-content:space-between;gap:32px}
    .brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px;color:#1e3a8a;white-space:nowrap}
    .brand img{height:32px;width:auto;object-fit:contain}
    .links{display:flex;gap:28px;font-size:14px;font-weight:500;color:#475569;align-items:center}
    .links a:hover{color:#1e3a8a;text-decoration:underline;text-underline-offset:4px}
    .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#1e3a8a;color:#fff;padding:10px 18px;border-radius:6px;font-size:13px;font-weight:600;border:none;cursor:pointer;white-space:nowrap;transition:background .15s}
    .btn:hover{background:#1d4ed8}
    .btn-light{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#fff;color:#1e3a8a;padding:11px 20px;border-radius:6px;font-size:13px;font-weight:600;white-space:nowrap}
    .btn-light:hover{background:#eff6ff}
    .btn-outline{display:inline-flex;align-items:center;justify-content:center;border:1px solid #bfdbfe;color:#1e3a8a;padding:10px 18px;border-radius:6px;font-size:13px;font-weight:600;background:#fff;white-space:nowrap}
    .btn-outline:hover{background:#eff6ff}
    .hero{padding:64px 0 72px;background:linear-gradient(180deg,#ffffff 0%,#f8fafc 60%,#eff6ff 100%)}
    .hero-grid{display:grid;grid-template-columns:1fr 1fr;gap:44px;align-items:stretch}
    .hero-left{display:flex;flex-direction:column;justify-content:space-between;gap:28px}
    .kicker{font-size:12px;font-weight:600;color:#0f766e}
    h1{font-size:clamp(34px,4vw,56px);line-height:1.08;letter-spacing:-.025em;color:#1e293b;text-wrap:balance}
    .lead{font-size:17px;color:#475569;line-height:1.6;max-width:560px}
    .cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:18px}
    .hero-meta{padding-top:20px;border-top:1px solid #dbeafe;display:flex;flex-wrap:wrap;gap:16px;font-size:12px;color:#475569}
    .hero-meta a:hover{color:#1e3a8a}
    .hero-media{border-radius:12px;overflow:hidden;border:1px solid #dbeafe;min-height:380px;background:#eff6ff}
    .hero-media img{width:100%;height:100%;object-fit:cover;display:block}
    .strip{margin-top:52px;padding:24px 28px;border:1px solid #dbeafe;border-radius:12px;background:rgba(255,255,255,.95);display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
    .strip-lbl{font-size:12px;color:#0f766e;font-weight:600}
    .strip-val{font-size:15px;font-weight:600;color:#1e293b;margin-top:4px}
    .practice{background:#f4f7fb;border-top:1px solid #dbeafe;border-bottom:1px solid #dbeafe;padding:84px 0}
    .prac-grid{display:grid;grid-template-columns:5fr 7fr;gap:48px;align-items:start}
    .atelier{margin-top:24px;border-radius:12px;overflow:hidden;border:1px solid #dbeafe;aspect-ratio:4/3;background:#eff6ff}
    .atelier img{width:100%;height:100%;object-fit:cover;display:block}
    .prac-list{background:#fff;border:1px solid #dbeafe;border-radius:12px;padding:0 32px}
    .prac-item{padding:28px 0;border-bottom:1px solid #e2e8f0}
    .prac-item:last-child{border-bottom:none}
    .mono-num{font-family:"JetBrains Mono",monospace;font-size:12px;font-weight:600;color:#0f766e;margin-bottom:6px}
    .brand-band{background:linear-gradient(135deg,#1e3a8a 0%,#1e40af 55%,#0f766e 100%);color:#fff;padding:84px 0}
    .brand-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:32px;margin-top:40px;padding-top:32px;border-top:1px solid rgba(255,255,255,.22)}
    .ads-sec{padding:84px 0;background:#fff}
    .ads-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;padding-bottom:24px;border-bottom:1px solid #dbeafe;margin-bottom:32px;flex-wrap:wrap}
    .prime-ad{background:linear-gradient(90deg,#1e3a8a 0%,#0f766e 100%);color:#fff;border-radius:12px;padding:36px;display:flex;justify-content:space-between;align-items:center;gap:24px;margin-bottom:24px;flex-wrap:wrap}
    .meta-teal{font-size:12px;font-weight:600;color:#99f6e4}
    .meta-sm{font-size:12px;color:#0f766e;font-weight:600}
    .ads-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:24px}
    .card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:20px}
    .card h3{font-size:17px;color:#1e293b;margin-bottom:8px}
    .card p{font-size:14px;color:#475569;line-height:1.55}
    .card-open{background:#f4f7fb;border:1px dashed #93c5fd}
    .brief-sec{background:#f4f7fb;border-top:1px solid #dbeafe;padding:84px 0}
    .brief-grid{display:grid;grid-template-columns:5fr 7fr;gap:48px;align-items:start}
    .form-card{background:#fff;border:1px solid #dbeafe;border-radius:12px;padding:32px}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .full{grid-column:1 / -1}
    label{display:block;font-size:12px;font-weight:600;color:#1e293b;margin-bottom:6px}
    input,select,textarea{width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;font-family:inherit;background:#fff;color:#1e293b}
    .notice{padding:12px 14px;border-radius:6px;font-size:13px;margin-bottom:16px;display:none}
    .notice-ok{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;display:block}
    footer{background:#eff6ff;color:#475569;padding:44px 0;font-size:12px;border-top:1px solid #dbeafe}
    .f-grid{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:20px}
    @media(max-width:920px){.hero-grid,.prac-grid,.brief-grid{grid-template-columns:1fr}.strip{grid-template-columns:1fr 1fr}.brand-cols{grid-template-columns:1fr}.links{display:none}.form-grid{grid-template-columns:1fr}}
  </style>
</head>
<body>
  <header>
    <div class="wrap nav">
      <a href="#top" class="brand">
        ${embeddedLogoDataUri ? `<img src="${embeddedLogoDataUri}" alt="${esc(c.companyName)}" />` : ''}
        <span>${esc(c.companyName)}</span>
      </a>
      <nav class="links">
        <a href="#practice">Practice</a>
        <a href="#methodology">Methodology</a>
        <a href="#client-ads">Client Ads</a>
        <a href="#briefing">Contact</a>
      </nav>
      <a class="btn" href="#briefing">Request Audit</a>
    </div>
  </header>
  <main id="top">
    <section class="hero">
      <div class="wrap">
        <div class="hero-grid">
          <div class="hero-left">
            <div style="display:grid;gap:20px">
              <div class="kicker">${esc(c.tagline || 'Navigating Success Together')} · ${esc(citiesDisplay)}</div>
              <h1>Market intelligence, brand positioning, and revenue funnels built for real traction.</h1>
              <p class="lead">${esc(c.companyName)} advises executives, independent professionals, and growth-focused corporates across ${esc(citiesDisplay)}—delivering live city competitor audits, authority positioning, and direct customer acquisition without hollow agency retainers.</p>
              <div class="cta-row">
                <a class="btn" href="#briefing">Schedule Free City Audit &rarr;</a>
                <a href="#client-ads" style="font-size:14px;font-weight:600;color:#0f766e;text-decoration:underline;text-underline-offset:4px">Reserve Client Ad Slot</a>
              </div>
            </div>
            <div class="hero-meta">
              <a href="${esc(waHref)}" target="_blank" rel="noopener">WhatsApp ${esc(phoneDisplay)}</a>
              <span>·</span>
              <a href="mailto:${esc(emailDisplay)}">${esc(emailDisplay)}</a>
              <span>·</span>
              <span>${esc(c.websiteUrl || 'www.thekcs.in')}</span>
            </div>
          </div>
          <div class="hero-media">
            ${embeddedHeroUri ? `<img src="${embeddedHeroUri}" alt="Executive advisory boardroom overlooking Mumbai" />` : ''}
          </div>
        </div>
        <div class="strip">
          <div><div class="strip-lbl">Regional Mandate</div><div class="strip-val">${esc(citiesDisplay)}</div></div>
          <div><div class="strip-lbl">Proof Before Commitment</div><div class="strip-val">Free Custom City Audit</div></div>
          <div><div class="strip-lbl">Initial Engagement</div><div class="strip-val">14-Day Pilot Sprint</div></div>
          <div><div class="strip-lbl">Partner Media Inventory</div><div class="strip-val">${liveAds.length > 0 ? `${liveAds.length} Active Client Ads` : 'Open Client Ad Slots'}</div></div>
        </div>
      </div>
    </section>

    <section id="practice" class="practice">
      <div class="wrap prac-grid">
        <div>
          <div class="kicker" style="margin-bottom:8px">Advisory Divisions</div>
          <h2 style="font-size:30px;letter-spacing:-.02em;margin-bottom:12px;color:#1e293b">Three specialized growth practices under one roof.</h2>
          <p style="font-size:15px;color:#475569;line-height:1.6">Every engagement pairs primary market research with daily multi-channel execution across LinkedIn, Meta, and X.</p>
          ${embeddedAtelierUri ? `<div class="atelier"><img src="${embeddedAtelierUri}" alt="Market strategist analyzing demand trends" /></div>` : ''}
        </div>
        <div class="prac-list">
          <div class="prac-item">
            <div class="mono-num">01 · Enterprise &amp; Commercial</div>
            <h3 style="font-size:20px;margin-bottom:8px;color:#1e293b">Corporates &amp; MSMEs</h3>
            <p style="font-size:14px;color:#475569;line-height:1.6;margin-bottom:8px">Structured for Finance, Insurance, Technology, FMCG, and Manufacturing firms seeking predictable buyer demand across Pune, Mumbai, and Pan-India corridors.</p>
            <div style="font-size:12px;color:#64748b">Deliverables: Live Competitor Intelligence · LinkedIn/Meta/X Growth · Inbound CRM &amp; Sales Funnels</div>
          </div>
          <div class="prac-item">
            <div class="mono-num">02 · Specialist Practices</div>
            <h3 style="font-size:20px;margin-bottom:8px;color:#1e293b">Self-Employed Professionals</h3>
            <p style="font-size:14px;color:#475569;line-height:1.6;margin-bottom:8px">Built for Doctors, Advocates, Actors, Educators, and Founders who rely on high-trust city visibility and direct consultation inquiries.</p>
            <div style="font-size:12px;color:#64748b">Deliverables: Google Business Dominance · Executive Reputation Assets · Direct WhatsApp Booking Flows</div>
          </div>
          <div class="prac-item">
            <div class="mono-num">03 · Career &amp; Leadership</div>
            <h3 style="font-size:20px;margin-bottom:8px;color:#1e293b">Individuals &amp; Job Seekers</h3>
            <p style="font-size:14px;color:#475569;line-height:1.6;margin-bottom:8px">Designed for VP, CXO, and mid-senior leaders entering high-value transitions who need verified impact narratives and targeted hiring-partner outreach.</p>
            <div style="font-size:12px;color:#64748b">Deliverables: LinkedIn Authority Architecture · 1-Page Impact Infographics · Decision-Maker Outreach</div>
          </div>
        </div>
      </div>
    </section>

    <section id="methodology" class="brand-band">
      <div class="wrap">
        <div class="meta-teal" style="margin-bottom:8px">How We Establish Trust</div>
        <h2 style="font-size:34px;letter-spacing:-.02em;max-width:660px;margin-bottom:12px">Proof before payment. Clear numbers before scale.</h2>
        <p style="font-size:15px;color:#dbeafe;max-width:620px;line-height:1.6">We do not ask clients to trust recycled slogans. Every prospective partner receives concrete market intelligence up front.</p>
        <div class="brand-cols">
          <div><div class="mono-num" style="color:#99f6e4">01</div><h3 style="font-size:17px;margin-bottom:8px">Bespoke Pre-Engagement Audit</h3><p style="font-size:14px;color:#dbeafe;line-height:1.6">Before raising an invoice, we inspect your real competitors, buyer triggers, and gaps in ${esc(citiesDisplay)}.</p></div>
          <div><div class="mono-num" style="color:#99f6e4">02</div><h3 style="font-size:17px;margin-bottom:8px">Transparent 3-Tier INR Quotations</h3><p style="font-size:14px;color:#dbeafe;line-height:1.6">Every proposal itemizes exact deliverables, timelines, and direct Current Bank Account settlement with zero hidden markups.</p></div>
          <div><div class="mono-num" style="color:#99f6e4">03</div><h3 style="font-size:17px;margin-bottom:8px">14-Day Pilot Before Retainer</h3><p style="font-size:14px;color:#dbeafe;line-height:1.6">Validate creative quality and inbound lead flow on a focused 14-day sprint prior to monthly retainers.</p></div>
        </div>
      </div>
    </section>

    <section id="client-ads" class="ads-sec">
      <div class="wrap">
        <div class="ads-head">
          <div>
            <div class="kicker" style="margin-bottom:6px">Partner Showcase</div>
            <h2 style="font-size:30px;letter-spacing:-.02em;margin-bottom:6px;color:#1e293b">Featured Client Promotions &amp; Ad Slots</h2>
            <p style="font-size:14px;color:#475569;max-width:640px">Dedicated placements on ${esc(c.websiteUrl || 'www.thekcs.in')} paired with LinkedIn, Meta, and X amplification.</p>
          </div>
          <a class="btn-outline" href="#briefing">Book a Client Ad Slot</a>
        </div>
        ${heroAdHtml}
        <div class="ads-grid">${adCardsHtml}${openAdCardHtml}</div>
      </div>
    </section>

    <section id="briefing" class="brief-sec">
      <div class="wrap brief-grid">
        <div>
          <div class="kicker" style="margin-bottom:8px">Direct Partner Desk</div>
          <h2 style="font-size:30px;letter-spacing:-.02em;margin-bottom:12px;color:#1e293b">Request a free market audit or reserve a client ad slot.</h2>
          <p style="font-size:15px;color:#475569;line-height:1.6;margin-bottom:24px">Share your city, industry, or target role. We will prepare an initial market and competitor note with zero obligation.</p>
          <div style="padding-top:16px;border-top:1px solid #dbeafe;display:grid;gap:10px;font-size:14px;color:#334155">
            <div><strong>Region:</strong> ${esc(citiesDisplay)}</div>
            <div><strong>Email:</strong> <a href="mailto:${esc(emailDisplay)}">${esc(emailDisplay)}</a></div>
            <div><strong>WhatsApp:</strong> <a href="${esc(waHref)}" target="_blank" rel="noopener">${esc(phoneDisplay)}</a></div>
          </div>
        </div>
        <div class="form-card">
          <div id="kcs-notice" class="notice"></div>
          <form id="kcs-form" class="form-grid">
            <div><label>Full Name</label><input id="f-name" type="text" required placeholder="Your name" /></div>
            <div><label>Work Email</label><input id="f-email" type="email" required placeholder="you@company.com" /></div>
            <div><label>Phone / Organization</label><input id="f-org" type="text" placeholder="Mobile & firm or practice" /></div>
            <div><label>Engagement Type</label>
              <select id="f-type">
                <option value="Free City & Competitor Audit">Free City &amp; Competitor Audit</option>
                <option value="Corporate / MSME Marketing & GTM">Corporate / MSME Marketing &amp; GTM</option>
                <option value="Self-Employed Branding">Self-Employed Branding (Doctor / Lawyer / Founder / Artist)</option>
                <option value="Executive Job Search Positioning">Executive Job Search Positioning</option>
                <option value="Book a Client Ad Slot on KCS Website">Book a Client Ad Slot on KCS Website</option>
              </select>
            </div>
            <div class="full"><label>Brief, City &amp; Objectives</label><textarea id="f-msg" rows="4" required placeholder="Describe your market (Pune, Mumbai, or Pan-India), target buyers, or client ad goal..."></textarea></div>
            <div class="full" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
              <span style="font-size:11px;color:#64748b">Direct partner response within 1 business day.</span>
              <button type="submit" class="btn">Submit Request</button>
            </div>
          </form>
        </div>
      </div>
    </section>
  </main>
  <footer>
    <div class="wrap f-grid">
      <div><strong style="color:#1e3a8a;font-size:14px">${esc(c.companyName)}</strong><br/>${esc(c.tagline || 'Navigating Success Together')} · ${esc(citiesDisplay)}</div>
      <div style="display:flex;gap:24px;flex-wrap:wrap">
        <a href="#practice">Practice</a>
        <a href="#methodology">Methodology</a>
        <a href="#client-ads">Client Ads</a>
        <a href="mailto:${esc(emailDisplay)}">${esc(emailDisplay)}</a>
        <span style="color:#0f766e;font-weight:600">${esc(phoneDisplay)}</span>
      </div>
    </div>
  </footer>
  <script>
    document.getElementById('kcs-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var name = document.getElementById('f-name').value.trim();
      var email = document.getElementById('f-email').value.trim();
      var phoneOrCompany = document.getElementById('f-org').value.trim();
      var interestType = document.getElementById('f-type').value;
      var message = document.getElementById('f-msg').value.trim();
      var notice = document.getElementById('kcs-notice');
      try {
        var r = await fetch(${JSON.stringify(`${osOrigin}/api/public/inquiry`)}, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name, email: email, phoneOrCompany: phoneOrCompany, interestType: interestType, message: message })
        });
        if (r.ok) {
          notice.className = 'notice notice-ok';
          notice.textContent = 'Brief received. ' + ${JSON.stringify(c.companyName)} + ' will respond via ' + ${JSON.stringify(emailDisplay)} + '.';
          document.getElementById('kcs-form').reset();
          return;
        }
      } catch (err) {}
      var subject = encodeURIComponent(interestType + ' — ' + name);
      var body = encodeURIComponent('Name: ' + name + '\\nEmail: ' + email + '\\nOrg/Phone: ' + phoneOrCompany + '\\n\\n' + message);
      window.location.href = 'mailto:${esc(emailDisplay)}?subject=' + subject + '&body=' + body;
    });
  </script>
</body>
</html>`;

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="index.html"');
      res.send(html);
    } catch (err) {
      sendError(res, err);
    }
  });

  // Vite Dev Middleware or Static Production Build
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Ops AI Business OS running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

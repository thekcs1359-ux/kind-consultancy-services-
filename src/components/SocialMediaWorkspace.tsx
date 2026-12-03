import React, { useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  Megaphone,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { CompanyOSState } from '../types/company';

interface SocialMediaWorkspaceProps {
  state: CompanyOSState;
  onGenerateDaily: (
    platformFocus?: 'all_kcs' | 'balanced' | 'Meta' | 'Instagram' | 'LinkedIn' | 'X'
  ) => Promise<void>;
  onActionPost: (
    id: string,
    action: 'approve' | 'reject' | 'edit',
    proposedCaption?: string
  ) => Promise<void>;
  busyAction: string | null;
}

export const SocialMediaWorkspace: React.FC<SocialMediaWorkspaceProps> = ({
  state,
  onGenerateDaily,
  onActionPost,
  busyAction,
}) => {
  const [editedCaptions, setEditedCaptions] = useState<Record<string, string>>({});
  const [platformFocus, setPlatformFocus] = useState<
    'all_kcs' | 'balanced' | 'Meta' | 'Instagram' | 'LinkedIn' | 'X'
  >('all_kcs');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedBio, setCopiedBio] = useState(false);

  const handleCopyPost = async (id: string, caption: string, hashtags: string[]) => {
    const fullText = `${caption}\n\n${hashtags.join(' ')}`.trim();
    await navigator.clipboard.writeText(fullText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const liveSiteUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/site` : state.company.websiteUrl || 'https://www.thekcs.in';

  const brandBioText = `${state.company.companyName}${
    state.company.tagline ? ` — ${state.company.tagline}` : ''
  }\nMarket Intelligence, Executive Positioning & GTM Growth (${state.company.operatingCities || 'Pune & Mumbai'})\nFor Job Seekers · Doctors/Lawyers/Founders · Corporates & MSMEs\nFree Audit & Client Ad Slots: ${liveSiteUrl}\nEmail: ${state.company.contactEmail || 'accounts@thekcs.in'} | WhatsApp: ${state.company.contactPhone || '+91 8459998093'}`;

  const handleCopyBio = async () => {
    await navigator.clipboard.writeText(brandBioText);
    setCopiedBio(true);
    setTimeout(() => setCopiedBio(false), 2000);
  };

  const socialInt = state.integrations.find((i) => i.id === 'int-activepieces-social');

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Employee 4: AI Social Media Manager — LinkedIn, Meta (IG/FB) &amp; X Gate
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Synthesizes 3 daily proposals across LinkedIn, Meta (Instagram &amp; Facebook), and X grounded in your Research Analyst findings. Zero posts publish without CEO approval.
            </p>
            <div className="mt-2 text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>Primary Tool: Activepieces Social Flow</span>
              <span aria-hidden="true">·</span>
              <span className={socialInt?.tested ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                {socialInt?.tested
                  ? 'Activepieces Social Webhook Verified'
                  : 'Activepieces Social Webhook Not Connected (Copy Post or Connect Flow)'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={platformFocus}
              onChange={(e) =>
                setPlatformFocus(
                  e.target.value as 'all_kcs' | 'balanced' | 'Meta' | 'Instagram' | 'LinkedIn' | 'X'
                )
              }
              aria-label="Platform Focus"
              className="px-3 py-2.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800"
            >
              <option value="all_kcs">LinkedIn + Meta (IG/FB) + X Mix</option>
              <option value="LinkedIn">LinkedIn B2B &amp; Executive Focus</option>
              <option value="Meta">Meta (Instagram &amp; Facebook) Focus</option>
              <option value="Instagram">Instagram Business Only</option>
              <option value="X">X (Twitter) Concise Hooks</option>
              <option value="balanced">Balanced Auto Mix</option>
            </select>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => onGenerateDaily(platformFocus)}
              className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {busyAction === 'social-generate' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Drafting 3 Daily Proposals...
                </>
              ) : (
                <>
                  <Megaphone className="w-4 h-4" />
                  Generate 3 Daily Post Proposals
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Brand Setup & Anti-Ban Launch Kit for LinkedIn, Meta & X */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Official Social Account Launch Blueprint (LinkedIn · Meta IG/FB · X)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Set up all three brand profiles using {state.company.contactEmail || 'accounts@thekcs.in'} and{' '}
              {state.company.contactPhone || '+91 8459998093'} so accounts stay compliant and build cross-channel authority.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyBio}
            className="px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 self-start sm:self-auto cursor-pointer"
          >
            {copiedBio ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedBio ? 'Copied Profile Bio' : 'Copy Official Bio & Links'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900">1. LinkedIn Company Page</div>
            <p className="text-slate-600">
              Create under your personal LinkedIn account &rarr; Industry: <em>Business Consulting &amp; Marketing</em> &rarr; Location: <strong>Pune &amp; Mumbai</strong> &rarr; Upload KCS Logo + link to your live website. Best for Corporate/MSME &amp; CXO Job-Seeker clients.
            </p>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900">2. Meta (Facebook Page + Instagram Business)</div>
            <p className="text-slate-600">
              Create the Facebook Business Page first, switch Instagram to <strong>Professional / Business</strong>, and link both inside Meta Business Suite with 2FA enabled. Follow a slow 14-day organic warm-up (max 1 post/day, zero bulk follow/DM automation) so Meta never blocks the account.
            </p>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-900">3. X (Twitter) Brand Handle</div>
            <p className="text-slate-600">
              Register with <span className="font-mono">{state.company.contactEmail || 'accounts@thekcs.in'}</span> + phone verification (<span className="font-mono">{state.company.contactPhone || '+91 8459998093'}</span>). Post short daily market/competitor observations linking back to your Free Audit form &amp; Client Ad Slots.
            </p>
          </div>
        </div>
      </section>

      {state.socialProposals.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
          <Megaphone className="w-6 h-6 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-900">No Daily Social Proposals Generated Yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Run a search-grounded Research Analyst workflow first (recommended), then click “Generate 3 Daily Post Proposals” to populate your mobile-ready CEO approval queue.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {state.socialProposals.map((post, idx) => {
            const captionVal = editedCaptions[post.id] ?? post.proposedCaption;
            const isDecided =
              post.status === 'approved' || post.status === 'scheduled' || post.status === 'rejected';

            return (
              <article
                key={post.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Clean Metadata Header — Zero Pill Badges */}
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs">
                    <div className="text-slate-600 flex items-center gap-2 min-w-0">
                      <span className="font-mono font-semibold text-slate-900">#{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-900">{post.recommendedPlatform}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{post.batchDate}</span>
                    </div>
                    <span
                      className={`font-medium capitalize whitespace-nowrap ${
                        post.status === 'scheduled' || post.status === 'approved'
                          ? 'text-emerald-700'
                          : post.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {post.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Creative Visual Card Preview */}
                  <div className="p-5 border-b border-slate-200 bg-slate-950 text-white space-y-2">
                    <div className="text-[11px] font-mono text-blue-400">
                      Creative Visual Concept · {post.recommendedPlatform}
                    </div>
                    <div className="text-base font-semibold leading-snug">{post.visualHeadline}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{post.visualSubtext}</p>
                  </div>

                  {/* 8 Required Fields */}
                  <div className="p-5 space-y-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">Topic & Trend</div>
                      <div className="text-slate-700 mt-0.5">{post.topicAndTrend}</div>
                      <div className="text-slate-500 mt-1">Why publish: {post.whyWorthPublishing}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <div className="font-semibold text-slate-900">Target Audience</div>
                        <div className="text-slate-600 mt-0.5">{post.targetAudience}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">Business Objective</div>
                        <div className="text-slate-600 mt-0.5">{post.businessObjective}</div>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-900 mb-1">
                        Proposed Caption (Editable)
                      </label>
                      <textarea
                        rows={4}
                        value={captionVal}
                        onChange={(e) =>
                          setEditedCaptions((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <div className="font-semibold text-slate-900">Suggested Hashtags</div>
                      <div className="text-blue-700 font-mono mt-0.5">
                        {post.suggestedHashtags.join(' ')}
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-slate-900">Expected Marketing Benefit</div>
                      <div className="text-slate-600 mt-0.5">{post.expectedBenefit}</div>
                    </div>

                    {post.dispatchNote && (
                      <div className="pt-2 border-t border-slate-200 text-slate-600 flex items-start gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        <span>{post.dispatchNote}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mandatory CEO Approval Footer */}
                <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null || isDecided}
                    onClick={() => onActionPost(post.id, 'approve', captionVal)}
                    className="flex-1 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Approve & Publish
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => onActionPost(post.id, 'edit', captionVal)}
                    className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-white cursor-pointer"
                  >
                    Save Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null || isDecided}
                    onClick={() => onActionPost(post.id, 'reject', captionVal)}
                    className="px-3 py-2 text-xs font-medium text-rose-700 border border-rose-300 rounded-md hover:bg-rose-50 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyPost(post.id, captionVal, post.suggestedHashtags)}
                    className="px-3 py-2 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === post.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Post
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Megaphone,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AdSlotPosition, ClientAdSlot, CompanyOSState } from '../types/company';

interface WebsiteStudioWorkspaceProps {
  state: CompanyOSState;
  onCreateAdSlot: (payload: {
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
  }) => Promise<void>;
  onUpdateAdSlot: (id: string, updates: Partial<ClientAdSlot>) => Promise<void>;
  onDeleteAdSlot: (id: string) => Promise<void>;
  onPreviewLiveSite: () => void;
  busyAction: string | null;
}

const POSITION_LABELS: Record<AdSlotPosition, string> = {
  hero_banner: 'Hero Prime Spotlight (Top Right)',
  featured_directory: 'Featured Client Ad Grid',
  sidebar_spotlight: 'Secondary Partner Card',
};

export const WebsiteStudioWorkspace: React.FC<WebsiteStudioWorkspaceProps> = ({
  state,
  onCreateAdSlot,
  onUpdateAdSlot,
  onDeleteAdSlot,
  onPreviewLiveSite,
  busyAction,
}) => {
  const [slotPosition, setSlotPosition] = useState<AdSlotPosition>('featured_directory');
  const [clientName, setClientName] = useState('');
  const [industryOrCity, setIndustryOrCity] = useState(state.company.operatingCities || 'Pune & Mumbai');
  const [headline, setHeadline] = useState('');
  const [offerCopy, setOfferCopy] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Book Consultation');
  const [ctaUrlOrContact, setCtaUrlOrContact] = useState('');
  const [creativeImageUrl, setCreativeImageUrl] = useState('');
  const [monthlyFeeInr, setMonthlyFeeInr] = useState('5000');
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const liveSiteUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/site` : '/site';

  const liveSlots = state.adSlots.filter((s) => s.status === 'live');
  const monthlySlotRevenueInr = liveSlots.reduce((sum, s) => sum + (s.monthlyFeeInr || 0), 0);
  const totalClicks = state.adSlots.reduce((sum, s) => sum + (s.clicksCount || 0), 0);

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(liveSiteUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleSubmitAd = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateAdSlot({
      slotPosition,
      clientName,
      industryOrCity,
      headline,
      offerCopy,
      ctaLabel,
      ctaUrlOrContact,
      creativeImageUrl: creativeImageUrl.trim() || undefined,
      monthlyFeeInr: Number(monthlyFeeInr || 0),
      publishImmediately,
    });
    setClientName('');
    setHeadline('');
    setOfferCopy('');
    setCtaUrlOrContact('');
    setCreativeImageUrl('');
  };

  return (
    <div className="space-y-8">
      {/* 1. Live Public Website Hub */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-start gap-3">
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
                Public Agency Website &amp; Client Ad Slots ({state.company.companyName})
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Live client-facing agency website hosted on this server at <span className="font-mono">/site</span>, plus standalone <span className="font-mono">index.html</span> export to replace the notice on <span className="font-mono">{state.company.websiteUrl || 'www.thekcs.in'}</span>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onPreviewLiveSite}
              className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview Live Website
            </button>
            <a
              href="/site"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open /site in New Tab
            </a>
            <a
              href="/api/website/export-html"
              download="index.html"
              className="px-3.5 py-2 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download index.html for www.thekcs.in
            </a>
          </div>
        </div>

        {/* Shareable URL & Domain Replacement Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-teal-700" />
              <span>Your Live Shareable Website Link (Use Today on LinkedIn, Meta &amp; X)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="flex-1 min-w-0 truncate bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono text-[11px] text-slate-800">
                {liveSiteUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="px-3 py-1.5 font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'Copied' : 'Copy Link'}
              </button>
            </div>
            <p className="text-slate-600">
              Every inquiry submitted on <span className="font-mono">/site</span> automatically routes into{' '}
              <strong>Support &amp; CRM</strong> and alerts your <strong>Executive Dashboard (Priority 1)</strong>.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5">
            <div className="font-semibold text-slate-900">
              How to Replace “Store Unavailable Notice” on www.thekcs.in (GoDaddy DNS)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-700">
              <li>
                Click <strong>Download index.html for www.thekcs.in</strong> above (self-contained single file with embedded KCS logo, Pune/Mumbai info, Client Ad Slots &amp; lead form).
              </li>
              <li>
                Put that <span className="font-mono">index.html</span> inside a folder and drag-and-drop it onto free <strong>Cloudflare Pages</strong> or <strong>Netlify Drop</strong> (or upload to your cPanel <span className="font-mono">public_html</span>).
              </li>
              <li>
                In <strong>GoDaddy DNS</strong> (<span className="font-mono">ns77.domaincontrol.com</span>), replace the old A-records (<span className="font-mono">35.71.182.241</span> / <span className="font-mono">52.223.8.72</span>) and CNAME with your new host’s DNS record. Until DNS updates, paste your <span className="font-mono">/site</span> link in LinkedIn, Meta, and X bios.
              </li>
            </ol>
          </div>
        </div>

        {/* Client Ad Slot Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="border border-slate-200 rounded-md p-3.5">
            <div className="text-xs text-slate-500">Live Client Ad Slots on Website</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {liveSlots.length} / {state.adSlots.length}
            </div>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5">
            <div className="text-xs text-slate-500">Booked Monthly Slot Fee (INR)</div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              ₹{monthlySlotRevenueInr.toLocaleString('en-IN')}/mo
            </div>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5">
            <div className="text-xs text-slate-500">Tracked Client Ad Clicks</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">{totalClicks}</div>
          </div>
        </div>
      </section>

      {/* 2. Create New Client Website Ad Slot */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-200 mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            Add Client Ad to KCS Website Slot
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Run sponsored promotions for your clients directly on your live website—either in the Prime Hero Spotlight or Featured Client Ad Grid.
          </p>
        </div>

        <form onSubmit={handleSubmitAd} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Client / Business Name</label>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g., Dr. Kulkarni Dental Studio"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Industry &amp; City</label>
            <input
              type="text"
              required
              value={industryOrCity}
              onChange={(e) => setIndustryOrCity(e.target.value)}
              placeholder="e.g., Healthcare · Pune"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Website Ad Slot Position</label>
            <select
              value={slotPosition}
              onChange={(e) => setSlotPosition(e.target.value as AdSlotPosition)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="featured_directory">Featured Client Ad Grid</option>
              <option value="hero_banner">Hero Prime Spotlight (Top Right)</option>
              <option value="sidebar_spotlight">Secondary Partner Card</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Monthly Ad Slot Fee (₹ INR)</label>
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyFeeInr}
              onChange={(e) => setMonthlyFeeInr(e.target.value)}
              className="w-full px-3 py-2 font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Ad Headline</label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., Same-Day Painless Root Canal & Smile Consultation in Kothrud, Pune"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Promotional Offer Copy</label>
            <textarea
              rows={2}
              required
              value={offerCopy}
              onChange={(e) => setOfferCopy(e.target.value)}
              placeholder="Concise client value proposition, special offer, or booking invitation..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">CTA Button Label</label>
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="e.g., Book Consultation"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Destination Link, Email, or WhatsApp Number
            </label>
            <input
              type="text"
              required
              value={ctaUrlOrContact}
              onChange={(e) => setCtaUrlOrContact(e.target.value)}
              placeholder="https://client-site.com or +9198XXXXXXXX or email"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Banner / Creative Image URL (Optional)
            </label>
            <input
              type="text"
              value={creativeImageUrl}
              onChange={(e) => setCreativeImageUrl(e.target.value)}
              placeholder="https://... or /assets/..."
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Approve &amp; publish live on website immediately (CEO sign-off)</span>
            </label>
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {busyAction === 'ad-create' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Adding Client Ad...
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  Add Client Ad Slot
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* 3. Active & Pending Ad Slot Inventory */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <h3 className="text-base font-semibold text-slate-900">Client Ad Slot Inventory</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Only slots marked <span className="font-semibold text-emerald-700">Live</span> appear on your public website and static HTML export.
          </p>
        </div>

        {state.adSlots.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <Megaphone className="w-6 h-6 text-slate-400 mx-auto" />
            <div className="text-sm font-semibold text-slate-900">No Client Ads Loaded Yet</div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Your public website currently displays open commercial “Book This Ad Slot” cards with zero fake client ads. Add your first real client promotion above when signed.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {state.adSlots.map((slot) => (
              <div key={slot.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-slate-500">
                    <span className="font-semibold text-slate-900">{slot.clientName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{POSITION_LABELS[slot.slotPosition]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{slot.industryOrCity}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-medium text-slate-800">
                      ₹{slot.monthlyFeeInr.toLocaleString('en-IN')}/mo
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{slot.clicksCount} clicks</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold capitalize ${
                        slot.status === 'live'
                          ? 'text-emerald-700'
                          : slot.status === 'paused'
                          ? 'text-slate-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {slot.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{slot.headline}</div>
                  <p className="text-slate-600">{slot.offerCopy}</p>
                  <div className="text-[11px] text-slate-500 font-mono">
                    CTA: “{slot.ctaLabel}” &rarr; {slot.ctaUrlOrContact}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {slot.status !== 'live' ? (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => onUpdateAdSlot(slot.id, { status: 'live' })}
                      className="px-3 py-1.5 font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Go Live
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => onUpdateAdSlot(slot.id, { status: 'paused' })}
                      className="px-3 py-1.5 font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => onDeleteAdSlot(slot.id)}
                    className="px-3 py-1.5 font-medium text-rose-700 border border-rose-300 rounded-md hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

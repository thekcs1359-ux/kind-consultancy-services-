import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import heroBoardroomImg from '../assets/images/kcs_editorial_hero_1796271825008.jpg';
import strategyAtelierImg from '../assets/images/kcs_strategy_atelier_1796271824095.jpg';
import type { ClientAdSlot, CompanyOSState } from '../types/company';

interface PublicKcsWebsiteProps {
  state: CompanyOSState;
  onTrackAdClick: (slotId: string) => Promise<void>;
  onSubmitPublicInquiry: (payload: {
    name: string;
    email: string;
    phoneOrCompany: string;
    interestType: string;
    message: string;
  }) => Promise<void>;
  onBackToOS?: () => void;
}

function resolveAdHref(ctaUrlOrContact: string, fallbackPhone?: string): string {
  const clean = (ctaUrlOrContact || '').trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  if (clean.includes('@')) return `mailto:${clean}`;
  const digits = (clean || fallbackPhone || '918459998093').replace(/[^0-9]/g, '');
  return `https://wa.me/${digits.startsWith('91') ? digits : `91${digits}`}`;
}

export const PublicKcsWebsite: React.FC<PublicKcsWebsiteProps> = ({
  state,
  onTrackAdClick,
  onSubmitPublicInquiry,
  onBackToOS,
}) => {
  const c = state.company;
  const phoneDisplay = c.contactPhone || '+91 8459998093';
  const phoneDigits = phoneDisplay.replace(/[^0-9]/g, '');
  const waHref = `https://wa.me/${phoneDigits.startsWith('91') ? phoneDigits : `91${phoneDigits}`}`;
  const emailDisplay = c.contactEmail || 'accounts@thekcs.in';
  const citiesDisplay = c.operatingCities || 'Pune & Mumbai, Maharashtra';

  const liveAds = state.adSlots.filter((a) => a.status === 'live');
  const heroAd = liveAds.find((a) => a.slotPosition === 'hero_banner');
  const directoryAds = liveAds.filter((a) => a.id !== heroAd?.id);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneOrCompany, setPhoneOrCompany] = useState('');
  const [interestType, setInterestType] = useState('Free City & Competitor Audit');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [atelierImgFailed, setAtelierImgFailed] = useState(false);

  const handleBookAdSlotClick = () => {
    setInterestType('Book a Client Ad Slot on KCS Website');
    const el = document.getElementById('briefing');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAdCta = async (slot: ClientAdSlot) => {
    await onTrackAdClick(slot.id);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setSubmittedNotice(null);
    try {
      await onSubmitPublicInquiry({ name, email, phoneOrCompany, interestType, message });
      setSubmittedNotice(
        `Brief received. ${c.companyName} will respond via ${emailDisplay} or ${phoneDisplay} with your tailored diagnostic.`
      );
      setName('');
      setEmail('');
      setPhoneOrCompany('');
      setMessage('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 antialiased selection:bg-blue-800 selection:text-white">
      {onBackToOS && (
        <div className="bg-[#1E3A8A] text-white px-4 sm:px-8 py-2 text-xs flex items-center justify-between gap-4 border-b border-blue-700">
          <span className="truncate">Executive Website Preview · Live inquiries and client ad slots sync to your OS</span>
          <button
            type="button"
            onClick={onBackToOS}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-[#1E3A8A] font-semibold rounded hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to CEO OS
          </button>
        </div>
      )}

      {/* Strict 3-Zone Top Navigation Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean Single-Line Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#1E3A8A] whitespace-nowrap shrink-0"
          >
            {c.logoUrl && (
              <img
                src={c.logoUrl}
                alt={c.companyName}
                referrerPolicy="no-referrer"
                className="h-8 w-auto object-contain shrink-0"
              />
            )}
            <span>{c.companyName}</span>
          </a>

          {/* Zone 2: Concise Single-Line Text Links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#practice" className="hover:text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Practice
            </a>
            <a href="#methodology" className="hover:text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Methodology
            </a>
            <a href="#client-ads" className="hover:text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Client Ads
            </a>
            <a href="#briefing" className="hover:text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <a
              href="#briefing"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-md hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Request Audit
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 1. Luminous Editorial Hero + Full-Height Boardroom Visual */}
        <section className="bg-gradient-to-b from-white via-[#F8FAFC] to-[#EFF6FF]/60">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
                <div className="space-y-6">
                  <div className="text-xs font-medium text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="text-[#0F766E] font-semibold">{c.tagline || 'Navigating Success Together'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{citiesDisplay}</span>
                  </div>

                  <h1
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
                    className="font-bold tracking-tight text-[#1E293B] leading-[1.08]"
                  >
                    Market intelligence, brand positioning, and revenue funnels built for real traction.
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                    {c.companyName} advises executives, independent professionals, and growth-focused corporates across{' '}
                    {citiesDisplay}—delivering live city competitor audits, authority positioning, and direct customer
                    acquisition without hollow agency retainers.
                  </p>

                  <div className="flex flex-wrap items-center gap-5 pt-2">
                    <a
                      href="#briefing"
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#1E3A8A] rounded-md hover:bg-[#1D4ED8] transition-colors shadow-sm whitespace-nowrap inline-flex items-center gap-2"
                    >
                      <span>Schedule Free City Audit</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={handleBookAdSlotClick}
                      className="text-sm font-semibold text-[#0F766E] hover:text-[#115E59] underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      Reserve Client Ad Slot
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-blue-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
                  <a href={waHref} target="_blank" rel="noopener noreferrer" className="hover:text-[#1E3A8A] font-medium">
                    WhatsApp {phoneDisplay}
                  </a>
                  <span aria-hidden="true">·</span>
                  <a href={`mailto:${emailDisplay}`} className="hover:text-[#1E3A8A] font-medium">
                    {emailDisplay}
                  </a>
                  <span aria-hidden="true">·</span>
                  <span>{c.websiteUrl || 'www.thekcs.in'}</span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[320px] lg:min-h-[460px] rounded-xl overflow-hidden border border-blue-100 bg-blue-50 shadow-sm relative">
                  {!heroImgFailed ? (
                    <img
                      src={heroBoardroomImg}
                      alt="Executive strategy boardroom overlooking Mumbai skyline"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#1E3A8A] to-[#0F766E] text-white p-10 flex flex-col justify-end">
                      <div className="text-xs text-teal-200 font-medium">Kind Consultancy Services</div>
                      <div className="text-2xl font-semibold mt-1">Mumbai &amp; Pune Advisory</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Practice Strip Below Hero Split */}
            <div className="mt-14 bg-white/95 border border-blue-100 rounded-xl p-6 sm:p-7 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              <div>
                <div className="text-xs text-[#0F766E] font-medium">Regional Mandate</div>
                <div className="text-sm sm:text-base font-semibold text-[#1E293B] mt-1">{citiesDisplay}</div>
              </div>
              <div>
                <div className="text-xs text-[#0F766E] font-medium">Proof Before Commitment</div>
                <div className="text-sm sm:text-base font-semibold text-[#1E293B] mt-1">Free Custom City Audit</div>
              </div>
              <div>
                <div className="text-xs text-[#0F766E] font-medium">Initial Engagement</div>
                <div className="text-sm sm:text-base font-semibold text-[#1E293B] mt-1 font-mono tabular-nums">14-Day Pilot Sprint</div>
              </div>
              <div>
                <div className="text-xs text-[#0F766E] font-medium">Partner Media Inventory</div>
                <div className="text-sm sm:text-base font-semibold text-[#1E293B] mt-1 font-mono tabular-nums">
                  {liveAds.length > 0 ? `${liveAds.length} Active Client Ads` : 'Open Client Ad Slots'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Asymmetric Practice & Capabilities Section */}
        <section id="practice" className="bg-[#F4F7FB] border-y border-blue-100 py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#0F766E]">Advisory Divisions</div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B] leading-tight">
                  Three specialized growth practices under one roof.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Whether positioning an individual executive for a leadership mandate, establishing a specialist’s local
                  reputation, or building B2B revenue pipelines across Maharashtra, every engagement pairs primary
                  market research with daily multi-channel execution.
                </p>
              </div>

              <div className="rounded-xl overflow-hidden border border-blue-100 bg-blue-50 aspect-[4/3] shadow-sm">
                {!atelierImgFailed ? (
                  <img
                    src={strategyAtelierImg}
                    alt="Market analyst reviewing competitive charts and regional demand data"
                    referrerPolicy="no-referrer"
                    onError={() => setAtelierImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#1E3A8A] to-[#0D9488] text-white p-8 flex items-end text-sm font-medium">
                    Research &amp; Market Intelligence Desk
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-slate-200 border border-blue-100 bg-white rounded-xl px-6 sm:px-8">
              <div className="py-7 space-y-2.5">
                <div className="text-xs font-mono tabular-nums text-[#0F766E] font-semibold">01 · Enterprise &amp; Commercial</div>
                <h3 className="text-xl font-semibold text-[#1E293B]">Corporates &amp; MSMEs</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Structured for Finance, Insurance, Technology, FMCG, and Manufacturing firms seeking predictable buyer
                  demand across Pune, Mumbai, and Pan-India corridors.
                </p>
                <div className="text-xs text-slate-500 pt-1">
                  Deliverables: Live Competitor Intelligence · LinkedIn/Meta/X Growth · Inbound CRM &amp; Sales Funnels
                </div>
              </div>

              <div className="py-7 space-y-2.5">
                <div className="text-xs font-mono tabular-nums text-[#0F766E] font-semibold">02 · Specialist Practices</div>
                <h3 className="text-xl font-semibold text-[#1E293B]">Self-Employed Professionals</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Built for Doctors, Advocates, Actors, Educators, and Founders who rely on high-trust city visibility
                  and direct patient, client, or student inquiries.
                </p>
                <div className="text-xs text-slate-500 pt-1">
                  Deliverables: Google Business Dominance · Executive Reputation Assets · Direct WhatsApp Booking Flows
                </div>
              </div>

              <div className="py-7 space-y-2.5">
                <div className="text-xs font-mono tabular-nums text-[#0F766E] font-semibold">03 · Career &amp; Leadership</div>
                <h3 className="text-xl font-semibold text-[#1E293B]">Individuals &amp; Job Seekers</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Designed for VP, CXO, and mid-senior leaders entering high-value transitions who need verified impact
                  narratives and targeted hiring-partner outreach.
                </p>
                <div className="text-xs text-slate-500 pt-1">
                  Deliverables: LinkedIn Authority Architecture · 1-Page Impact Infographics · Decision-Maker Outreach
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Methodology: Proof Before Commitment (Royal Cobalt & Teal Showcase Band — Zero Black) */}
        <section
          id="methodology"
          className="bg-gradient-to-br from-[#1E3A8A] via-[#1E40AF] to-[#0F766E] text-white py-20 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-semibold text-teal-200 tracking-wide">How We Establish Trust</div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight" style={{ textWrap: 'balance' }}>
                Proof before payment. Clear numbers before scale.
              </h2>
              <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
                We do not ask clients to trust recycled agency slogans. Every prospective partner receives concrete local
                market intelligence up front.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-white/20">
              <div className="space-y-2.5">
                <div className="text-xs font-mono tabular-nums text-teal-200 font-semibold">01</div>
                <h3 className="text-lg font-semibold text-white">Bespoke Pre-Engagement Audit</h3>
                <p className="text-sm text-blue-100 leading-relaxed">
                  Before any invoice is raised, we inspect your real competitors, buyer triggers, and positioning gaps in{' '}
                  {citiesDisplay}—delivering a written growth brief first.
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="text-xs font-mono tabular-nums text-teal-200 font-semibold">02</div>
                <h3 className="text-lg font-semibold text-white">Transparent 3-Tier INR Quotations</h3>
                <p className="text-sm text-blue-100 leading-relaxed">
                  Every proposal itemizes exact deliverables, timelines, and direct Current Bank Account settlement terms
                  with zero hidden media markups.
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="text-xs font-mono tabular-nums text-teal-200 font-semibold">03</div>
                <h3 className="text-lg font-semibold text-white">14-Day Pilot Before Retainer</h3>
                <p className="text-sm text-blue-100 leading-relaxed">
                  Start with a tightly scoped 14-day execution sprint to verify creative quality and inbound lead flow
                  prior to monthly growth retainers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Featured Client Promotions & Dedicated Advertising Slots */}
        <section id="client-ads" className="bg-white py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-blue-100">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0F766E]">Partner Showcase</div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B]">
                  Featured Client Promotions &amp; Ad Slots
                </h2>
                <p className="text-sm text-slate-600 max-w-2xl">
                  Dedicated advertising placements managed by {c.companyName}—combining front-page visibility on{' '}
                  {c.websiteUrl || 'www.thekcs.in'} with coordinated LinkedIn, Meta, and X distribution.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBookAdSlotClick}
                className="px-4 py-2.5 text-xs font-semibold text-[#1E3A8A] border border-blue-200 bg-blue-50/50 rounded-md hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book a Client Ad Slot
              </button>
            </div>

            {/* Prime Hero Ad Slot (when a hero_banner slot is active) */}
            {heroAd && (
              <article className="bg-gradient-to-r from-[#1E3A8A] to-[#0F766E] text-white rounded-xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <div className="text-xs text-teal-200 font-medium flex items-center gap-2">
                    <span>Prime Client Spotlight</span>
                    <span aria-hidden="true">·</span>
                    <span>{heroAd.clientName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{heroAd.industryOrCity}</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">{heroAd.headline}</h3>
                  <p className="text-sm text-blue-100 leading-relaxed max-w-2xl">{heroAd.offerCopy}</p>
                </div>
                <div className="lg:col-span-4 flex lg:justify-end">
                  <a
                    href={resolveAdHref(heroAd.ctaUrlOrContact, c.contactPhone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleAdCta(heroAd)}
                    className="px-5 py-3 text-xs font-semibold text-[#1E3A8A] bg-white rounded-md hover:bg-blue-50 whitespace-nowrap inline-flex items-center gap-2"
                  >
                    <span>{heroAd.ctaLabel}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </article>
            )}

            {/* Directory Client Ad Grid + Open Inventory */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {directoryAds.map((slot) => (
                <article
                  key={slot.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-3">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-semibold text-[#0F766E]">Partner Feature</span>
                      <span aria-hidden="true">·</span>
                      <span>{slot.industryOrCity}</span>
                    </div>
                    {slot.creativeImageUrl && (
                      <img
                        src={slot.creativeImageUrl}
                        alt={slot.clientName}
                        referrerPolicy="no-referrer"
                        className="w-full h-40 object-cover rounded-md border border-slate-200"
                      />
                    )}
                    <div>
                      <div className="text-xs font-medium text-slate-500">{slot.clientName}</div>
                      <h3 className="text-lg font-semibold text-[#1E293B] mt-0.5 leading-snug">{slot.headline}</h3>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{slot.offerCopy}</p>
                  </div>

                  <a
                    href={resolveAdHref(slot.ctaUrlOrContact, c.contactPhone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleAdCta(slot)}
                    className="px-4 py-2.5 text-xs font-semibold text-center text-white bg-[#1E3A8A] rounded-md hover:bg-[#1D4ED8] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <span>{slot.ctaLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </article>
              ))}

              {directoryAds.length < 3 && (
                <div className="bg-[#F4F7FB] border border-dashed border-blue-300 rounded-xl p-6 flex flex-col justify-between gap-6">
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-[#0F766E]">Available Placement · {citiesDisplay}</div>
                    <h3 className="text-lg font-semibold text-[#1E293B]">
                      Feature your clinic, corporate offer, or launch in this slot
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Includes prominent website placement on {c.websiteUrl || 'www.thekcs.in'}, cross-posting on KCS
                      LinkedIn, Meta, and X channels, and tracked direct customer clicks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleBookAdSlotClick}
                    className="px-4 py-2.5 text-xs font-semibold text-[#1E3A8A] bg-white border border-blue-200 rounded-md hover:bg-blue-50 whitespace-nowrap cursor-pointer text-center"
                  >
                    Reserve Client Ad Slot
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. Consultation Briefing & Ad-Slot Request */}
        <section id="briefing" className="bg-[#F4F7FB] border-t border-blue-100 py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#0F766E]">Direct Partner Desk</div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B]">
                  Request a free market audit or reserve a client ad slot.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Share your city, industry, or target role. We will prepare an initial market and competitor note for
                  you—zero obligation.
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-blue-100 text-sm text-slate-700">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <span>{citiesDisplay}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <a href={`mailto:${emailDisplay}`} className="hover:text-[#1E3A8A] hover:underline">
                    {emailDisplay}
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <a href={waHref} target="_blank" rel="noopener noreferrer" className="hover:text-[#1E3A8A] hover:underline font-mono tabular-nums">
                    {phoneDisplay} (Call / WhatsApp)
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-blue-100 rounded-xl p-6 sm:p-8 shadow-sm space-y-5">
              {submittedNotice && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 text-xs text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{submittedNotice}</span>
                </div>
              )}

              {submitError && (
                <div className="bg-rose-50 border border-rose-200 rounded-md p-4 text-xs text-rose-900">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">Work Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">Phone / Organization</label>
                  <input
                    type="text"
                    value={phoneOrCompany}
                    onChange={(e) => setPhoneOrCompany(e.target.value)}
                    placeholder="Mobile & firm or practice"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">Engagement Type</label>
                  <select
                    value={interestType}
                    onChange={(e) => setInterestType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  >
                    <option value="Free City & Competitor Audit">Free City &amp; Competitor Audit</option>
                    <option value="Corporate / MSME Marketing & GTM">Corporate / MSME Marketing &amp; GTM</option>
                    <option value="Self-Employed Branding (Doctor / Lawyer / Founder / Artist)">
                      Self-Employed Branding (Doctor / Lawyer / Founder / Artist)
                    </option>
                    <option value="Executive / Job Search Positioning">Executive / Job Search Positioning</option>
                    <option value="Book a Client Ad Slot on KCS Website">Book a Client Ad Slot on KCS Website</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-800 mb-1.5">Brief, City &amp; Objectives</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your market (Pune, Mumbai, or Pan-India), target buyers, or the client offer you wish to feature..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[11px] text-slate-500">
                    Direct partner response within 1 business day.
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-md hover:bg-[#1D4ED8] disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Submitting Brief...
                      </>
                    ) : (
                      <span>Submit Request</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Luminous Executive Footer — Zero Black */}
      <footer className="bg-[#EFF6FF] text-slate-600 py-12 text-xs border-t border-blue-100">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="text-sm font-bold text-[#1E3A8A]">{c.companyName}</div>
            <div>{c.tagline || 'Navigating Success Together'} · {citiesDisplay}</div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="#practice" className="hover:text-[#1E3A8A]">Practice</a>
            <a href="#methodology" className="hover:text-[#1E3A8A]">Methodology</a>
            <a href="#client-ads" className="hover:text-[#1E3A8A]">Client Ads</a>
            <a href={`mailto:${emailDisplay}`} className="hover:text-[#1E3A8A]">{emailDisplay}</a>
            <span className="font-mono tabular-nums text-[#0F766E] font-medium">{phoneDisplay}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

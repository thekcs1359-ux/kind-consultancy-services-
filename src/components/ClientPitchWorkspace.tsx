import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Mail,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import type { ClientPitchProposal, ClientSegmentCategory, CompanyOSState } from '../types/company';

interface ClientPitchWorkspaceProps {
  state: CompanyOSState;
  onGeneratePitch: (params: {
    segmentCategory: ClientSegmentCategory;
    personaRole: string;
    prospectName: string;
    prospectWebsiteOrProfile?: string;
    geography: string;
    notes?: string;
  }) => Promise<void>;
  onActionPitch: (id: string, status: 'approved' | 'sent' | 'won' | 'rejected') => Promise<void>;
  onActivateAgencyMode: () => Promise<void>;
  busyAction: string | null;
}

const SEGMENT_CONFIG: {
  id: ClientSegmentCategory;
  label: string;
  personas: string[];
  defaultRole: string;
  placeholderName: string;
}[] = [
  {
    id: 'self_employed',
    label: 'Self-Employed Professionals',
    personas: [
      'Doctor / Specialty Clinic',
      'Advocate / Law Firm',
      'Actor / Performing Artist',
      'Teacher / Educator / Academy',
      'Entrepreneur / Independent Founder',
    ],
    defaultRole: 'Doctor / Specialty Clinic',
    placeholderName: 'e.g., Dr. Sharma Ortho Clinic or Adv. Deshmukh Chambers',
  },
  {
    id: 'corporate_msme',
    label: 'Corporates & MSMEs',
    personas: [
      'Finance / Wealth Advisory',
      'Insurance / InsurTech',
      'Technology / B2B SaaS',
      'FMCG / Consumer Brand',
      'MSME Manufacturer / Exporter',
    ],
    defaultRole: 'MSME Manufacturer / Exporter',
    placeholderName: 'e.g., Horizon Precision Components or Apex FinServe',
  },
  {
    id: 'individual_job_search',
    label: 'Individuals (Job Search)',
    personas: [
      'VP / CXO Leadership Job Search',
      'Mid-Senior Corporate Transition',
      'Specialist / Tech Executive',
    ],
    defaultRole: 'VP / CXO Leadership Job Search',
    placeholderName: 'e.g., Senior BFSI Director seeking VP Role',
  },
];

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

export const ClientPitchWorkspace: React.FC<ClientPitchWorkspaceProps> = ({
  state,
  onGeneratePitch,
  onActionPitch,
  onActivateAgencyMode,
  busyAction,
}) => {
  const [segmentCategory, setSegmentCategory] = useState<ClientSegmentCategory>('self_employed');
  const [personaRole, setPersonaRole] = useState<string>(SEGMENT_CONFIG[0].defaultRole);
  const [prospectName, setProspectName] = useState<string>('');
  const [geography, setGeography] = useState<string>(
    state.company.operatingCities || 'Pune & Mumbai, Maharashtra, India'
  );
  const [prospectWebsiteOrProfile, setProspectWebsiteOrProfile] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeSegment = SEGMENT_CONFIG.find((s) => s.id === segmentCategory) || SEGMENT_CONFIG[0];

  const handleSelectSegment = (id: ClientSegmentCategory) => {
    setSegmentCategory(id);
    const seg = SEGMENT_CONFIG.find((s) => s.id === id);
    if (seg) setPersonaRole(seg.defaultRole);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGeneratePitch({
      segmentCategory,
      personaRole,
      prospectName,
      prospectWebsiteOrProfile,
      geography,
      notes,
    });
    setProspectName('');
    setProspectWebsiteOrProfile('');
    setNotes('');
  };

  const handleCopyFullProposal = async (pitch: ClientPitchProposal) => {
    const lines = [
      `PROPOSAL & DIAGNOSTIC AUDIT FOR ${pitch.prospectName.toUpperCase()}`,
      `Prepared by: ${state.company.companyName}${state.company.tagline ? ` — ${state.company.tagline}` : ''} (${state.company.entityType || 'Proprietorship / Consultancy'})`,
      `Website: ${state.company.websiteUrl || 'N/A'} | Email: ${state.company.contactEmail || 'N/A'} | Phone/WhatsApp: ${state.company.contactPhone || 'N/A'} | GSTIN: ${state.company.gstNumber || 'In Setup'}`,
      `Geography: ${pitch.geography} | Segment: ${pitch.personaRole}`,
      '',
      'WHY TRUST US (PROOF-BY-AUDIT & TRANSPARENCY):',
      ...pitch.trustWithoutCredentialsStrategy.map((t, i) => `${i + 1}. ${t}`),
      '',
      'WHAT OUR AGENCY COVERS:',
      ...pitch.offeringsCovered.map((o) => `- ${o}`),
      '',
      'TARGET CUSTOMER & GEOGRAPHY ANALYSIS:',
      pitch.geographyAndTargetCustomerAnalysis,
      '',
      'COMPETITION ANALYSIS:',
      pitch.competitionAnalysis,
      '',
      'COMMERCIAL QUOTATION (INR):',
      ...pitch.quotationTiers.map(
        (q) =>
          `* ${q.tierName} — ${formatInr(q.feeInr)} (${q.gstNote}) [${q.timeline}]\n  Best for: ${q.bestFor}\n  Deliverables: ${q.deliverablesCovered.join(', ')}\n  Payment Terms: ${q.paymentTerms}`
      ),
      '',
      `OUTREACH EMAIL SUBJECT: ${pitch.outreachEmailSubject}`,
      pitch.outreachEmailBody,
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedId(pitch.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-8">
      {/* 1. Zero-Credential Authority & Agency Mode Banner */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-start gap-3.5">
            {state.company.logoUrl && (
              <div className="bg-white border border-slate-200 rounded-md p-2 shrink-0">
                <img
                  src={state.company.logoUrl}
                  alt={`${state.company.companyName} logo`}
                  className="h-11 w-auto object-contain"
                />
              </div>
            )}
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Client Pitch, Trust-Builder &amp; Custom INR Quotation Studio
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Built for establishing {state.company.companyName} from zero credentials: instead of claiming fake logos, generate a live market, geography, target-buyer, competition, and 3-tier GST quotation dossier tailored to every prospect.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={onActivateAgencyMode}
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {busyAction === 'agency-mode' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Activating...
              </>
            ) : (
              <>
                <Building2 className="w-3.5 h-3.5" />
                Activate Self-Promotion Agency Mode
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="border border-slate-200 rounded-md p-3.5 space-y-1">
            <div className="font-semibold text-slate-900">01. Win Trust Without Past Logos</div>
            <p className="text-slate-600">
              Send a prospect-specific market &amp; competitor audit free upfront—showing them real opportunities in their city before asking for payment.
            </p>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5 space-y-1">
            <div className="font-semibold text-slate-900">02. Legal &amp; Financial Credibility</div>
            <p className="text-slate-600">
              Every quote displays your verified Domain ({state.company.websiteUrl || 'Configured'}), GSTIN ({state.company.gstNumber || 'Registered'}), and Current Bank Account settlement.
            </p>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5 space-y-1">
            <div className="font-semibold text-slate-900">03. Risk-Reversal INR Quotations</div>
            <p className="text-slate-600">
              Gives every buyer 3 clear options—starting with a low-risk 14-day Pilot Sprint before scaling into monthly retainers toward ₹2,00,000/mo net profit.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Prospect Generator Form */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="text-sm font-semibold text-slate-900 mb-3">
          Build Custom Audit, Market/Competition Analysis &amp; Quotation
        </div>

        {/* Segment Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg mb-4">
          {SEGMENT_CONFIG.map((seg) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => handleSelectSegment(seg.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                segmentCategory === seg.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {seg.label}
            </button>
          ))}
        </div>

        {/* Persona Quick Buttons */}
        <div className="mb-4">
          <div className="text-xs font-medium text-slate-700 mb-1.5">Select Target Profession / Industry</div>
          <div className="flex flex-wrap gap-2">
            {activeSegment.personas.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPersonaRole(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  personaRole === p
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Prospect / Client / Business Name</label>
            <input
              type="text"
              required
              value={prospectName}
              onChange={(e) => setProspectName(e.target.value)}
              placeholder={activeSegment.placeholderName}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Specific Role / Sector</label>
            <input
              type="text"
              required
              value={personaRole}
              onChange={(e) => setPersonaRole(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Target Geography / City / Markets</label>
            <input
              type="text"
              required
              value={geography}
              onChange={(e) => setGeography(e.target.value)}
              placeholder="e.g., Pune, Mumbai, Pan-India, UAE"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Prospect Website or LinkedIn URL (Optional)
            </label>
            <input
              type="url"
              value={prospectWebsiteOrProfile}
              onChange={(e) => setProspectWebsiteOrProfile(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">
              Additional Brief / Prospect Goal (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Wants 30+ patient appointments/month or B2B distributor inquiries across Maharashtra"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              {busyAction === 'pitch-generate' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Researching Market &amp; Preparing INR Quote...
                </>
              ) : (
                <>
                  <Briefcase className="w-3.5 h-3.5" />
                  Generate Live Audit, Scope &amp; Quotation
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* 3. Generated Client Audits & Quotations */}
      {state.clientPitches.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
          <FileText className="w-6 h-6 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-900">No Client Proposals Built Yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Select a segment above (Self-Employed, Corporate/MSME, or Individual Job Seeker), enter any prospect, and generate a complete zero-credential trust pitch, geography &amp; competitor audit, and 3-tier INR quotation.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {state.clientPitches.map((pitch) => (
            <article key={pitch.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-800">{pitch.personaRole}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pitch.geography}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(pitch.createdAt).toLocaleDateString()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-medium capitalize ${
                        pitch.status === 'won' || pitch.status === 'approved' || pitch.status === 'sent'
                          ? 'text-emerald-700'
                          : pitch.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {pitch.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-1">{pitch.prospectName}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyFullProposal(pitch)}
                    className="px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === pitch.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied Proposal
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Full Audit &amp; Quote
                      </>
                    )}
                  </button>

                  {pitch.status === 'awaiting_approval' && (
                    <>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => onActionPitch(pitch.id, 'approved')}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve Quote
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => onActionPitch(pitch.id, 'rejected')}
                        className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 rounded-md hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  )}

                  {pitch.status === 'approved' && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => onActionPitch(pitch.id, 'sent')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Mark Sent
                    </button>
                  )}

                  {(pitch.status === 'approved' || pitch.status === 'sent') && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => onActionPitch(pitch.id, 'won')}
                      className="px-3 py-1.5 text-xs font-medium text-emerald-700 border border-emerald-300 rounded-md hover:bg-emerald-50 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Mark Deal Won
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-6 text-xs">
                {pitch.groundingNote && (
                  <div className="bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 text-amber-900">
                    {pitch.groundingNote}
                  </div>
                )}

                {/* Trust & Offerings */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>How We Build Trust Without Legacy Credentials</span>
                    </div>
                    <ul className="space-y-1.5 text-slate-700 list-disc list-inside">
                      {pitch.trustWithoutCredentialsStrategy.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2">
                    <div className="font-semibold text-slate-900">Products &amp; Services Covered for Client</div>
                    <ul className="space-y-1.5 text-slate-700 list-disc list-inside">
                      {pitch.offeringsCovered.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Geography & Competition */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="border border-slate-200 rounded-md p-4 space-y-1.5">
                    <div className="font-semibold text-slate-900">
                      Geography &amp; Target Customer Analysis ({pitch.geography})
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {pitch.geographyAndTargetCustomerAnalysis}
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-md p-4 space-y-1.5">
                    <div className="font-semibold text-slate-900">Competition &amp; Differentiation Strategy</div>
                    <p className="text-slate-700 leading-relaxed">{pitch.competitionAnalysis}</p>
                  </div>
                </div>

                {/* 3-Tier INR Commercial Quotation */}
                <div>
                  <div className="font-semibold text-slate-900 mb-2">
                    3-Tier Transparent Commercial Quotation (INR · Current Bank Settlement)
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {pitch.quotationTiers.map((tier, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-md p-4 space-y-2.5 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-slate-900 text-sm">{tier.tierName}</span>
                            <span className="font-mono tabular-nums text-base font-semibold text-slate-900">
                              {formatInr(tier.feeInr)}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {tier.gstNote} · {tier.timeline}
                          </div>
                          <div className="text-slate-600">{tier.bestFor}</div>
                          <ul className="space-y-1 text-slate-700 list-disc list-inside pt-1">
                            {tier.deliverablesCovered.map((d, j) => (
                              <li key={j}>{d}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                          Terms: {tier.paymentTerms}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pitch Email & WhatsApp Hook */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                  <div className="space-y-1.5">
                    <div className="font-semibold text-slate-900">
                      CEO-Gated Cover Email ({pitch.outreachEmailSubject})
                    </div>
                    <pre className="bg-slate-50 border border-slate-200 rounded-md p-3 text-[11px] text-slate-800 whitespace-pre-wrap font-sans">
                      {pitch.outreachEmailBody}
                    </pre>
                    <a
                      href={`mailto:?subject=${encodeURIComponent(pitch.outreachEmailSubject)}&body=${encodeURIComponent(pitch.outreachEmailBody)}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Open Pitch in Email App
                    </a>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-semibold text-slate-900">WhatsApp / LinkedIn DM First-Touch Hook</div>
                    <pre className="bg-slate-50 border border-slate-200 rounded-md p-3 text-[11px] text-slate-800 whitespace-pre-wrap font-sans">
                      {pitch.whatsappHook}
                    </pre>
                  </div>
                </div>

                {/* Grounding Citations */}
                {pitch.groundingSources.length > 0 && (
                  <div className="pt-2 border-t border-slate-200">
                    <div className="font-semibold text-slate-900 mb-1.5 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      <span>Verified Live Web Sources Used in This Audit ({pitch.groundingSources.length})</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {pitch.groundingSources.map((src, i) => (
                        <a
                          key={i}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 px-3 py-1.5 border border-slate-200 rounded hover:bg-slate-50 text-blue-700 truncate"
                        >
                          <span className="truncate">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

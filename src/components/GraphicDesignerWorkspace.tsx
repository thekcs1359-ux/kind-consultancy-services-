import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Layers,
  Loader2,
  PenTool,
  X,
} from 'lucide-react';
import type { CompanyOSState, DesignConcept, DesignFormat } from '../types/company';

interface GraphicDesignerWorkspaceProps {
  state: CompanyOSState;
  initialBrief?: string;
  onGenerateDesign: (brief: string, format: DesignFormat) => Promise<void>;
  onApproveDesign: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  busyAction: string | null;
}

const FORMAT_OPTIONS: { id: DesignFormat; label: string }[] = [
  { id: 'flowchart', label: 'Business Process Flowchart' },
  { id: 'infographic', label: 'Executive Infographic' },
  { id: 'social_visual', label: 'Social Media Visual Card' },
  { id: 'product_explainer', label: 'Product / Service Explainer' },
];

function VisualConceptSvg({ design }: { design: DesignConcept }) {
  const nodes = design.nodes.slice(0, 6);
  const isFlow = design.format === 'flowchart';
  const width = 760;
  const height = isFlow ? 300 : 340;

  return (
    <svg
      id={`svg-${design.id}`}
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto bg-slate-950 rounded-md border border-slate-800"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width={width} height={height} fill="#0F172A" rx="8" />
      <text x="32" y="42" fill="#F8FAFC" fontSize="18" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        {design.headline.slice(0, 58)}
      </text>
      <text x="32" y="64" fill="#94A3B8" fontSize="12" fontFamily="DM Sans, sans-serif">
        {design.subheadline.slice(0, 88)}
      </text>
      <line x1="32" y1="80" x2={width - 32} y2="80" stroke="#1E293B" strokeWidth="1" />

      {isFlow ? (
        <g>
          {nodes.map((node, i) => {
            const cols = Math.min(nodes.length, 3);
            const row = Math.floor(i / cols);
            const col = i % cols;
            const boxW = 216;
            const boxH = 82;
            const x = 32 + col * 240;
            const y = 102 + row * 102;
            return (
              <g key={node.id || i}>
                <rect
                  x={x}
                  y={y}
                  width={boxW}
                  height={boxH}
                  rx="6"
                  fill="#1E293B"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <text
                  x={x + 14}
                  y={y + 24}
                  fill="#60A5FA"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  0{i + 1}. {node.metric ? node.metric.slice(0, 18) : 'STEP'}
                </text>
                <text
                  x={x + 14}
                  y={y + 44}
                  fill="#F8FAFC"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.label.slice(0, 26)}
                </text>
                <text x={x + 14} y={y + 64} fill="#CBD5E1" fontSize="11" fontFamily="DM Sans, sans-serif">
                  {node.detail.slice(0, 32)}
                </text>
                {col < cols - 1 && i < nodes.length - 1 && (
                  <line
                    x1={x + boxW}
                    y1={y + boxH / 2}
                    x2={x + boxW + 24}
                    y2={y + boxH / 2}
                    stroke="#60A5FA"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            );
          })}
        </g>
      ) : (
        <g>
          {nodes.map((node, i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const boxW = 336;
            const boxH = 68;
            const x = 32 + col * 360;
            const y = 102 + row * 78;
            return (
              <g key={node.id || i}>
                <rect
                  x={x}
                  y={y}
                  width={boxW}
                  height={boxH}
                  rx="6"
                  fill="#1E293B"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <text
                  x={x + 16}
                  y={y + 26}
                  fill="#F8FAFC"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.label.slice(0, 38)}
                </text>
                <text x={x + 16} y={y + 48} fill="#CBD5E1" fontSize="11" fontFamily="DM Sans, sans-serif">
                  {node.detail.slice(0, 48)}
                </text>
                {node.metric && (
                  <text
                    x={x + boxW - 14}
                    y={y + 26}
                    textAnchor="end"
                    fill="#34D399"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {node.metric.slice(0, 14)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

export const GraphicDesignerWorkspace: React.FC<GraphicDesignerWorkspaceProps> = ({
  state,
  initialBrief,
  onGenerateDesign,
  onApproveDesign,
  busyAction,
}) => {
  const [format, setFormat] = useState<DesignFormat>('flowchart');
  const [brief, setBrief] = useState(
    initialBrief ||
      'Explain our 3-step AI Workflow Automation delivery process: Discovery Audit -> Custom Agent Build -> Measurable ROI in 14 Days.'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialBrief) {
      setBrief(initialBrief);
    }
  }, [initialBrief]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGenerateDesign(brief, format);
  };

  const handleCopyNapkin = async (design: DesignConcept) => {
    await navigator.clipboard.writeText(design.napkinPrompt);
    setCopiedId(design.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownloadSvg = (design: DesignConcept) => {
    const el = document.getElementById(`svg-${design.id}`);
    if (!el) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(el);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${design.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Employee 3: AI Graphic Designer — Visual Studio & Napkin AI Briefs
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Converts Research Analyst insights and Gemini strategy briefs into exportable SVG diagrams and ready-to-paste Napkin AI prompts. Reviewed by Gemini before CEO approval.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono shrink-0">
            Primary Tool: Napkin AI (Free Tier) + SVG Studio
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormat(opt.id)}
                className={`px-3 py-2 text-xs font-medium rounded-md border text-left transition-colors cursor-pointer ${
                  format === opt.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="design-brief" className="block text-xs font-medium text-slate-700 mb-1.5">
              Creative Brief / Concept Description
            </label>
            <textarea
              id="design-brief"
              rows={3}
              required
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              {busyAction === 'design-generate' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Designing Concept...
                </>
              ) : (
                <>
                  <PenTool className="w-4 h-4" />
                  Generate Visual Concept
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {state.designs.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
          <Layers className="w-6 h-6 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-900">No Visual Concepts Created Yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Submit a brief above to generate an exportable SVG diagram, Napkin AI prompt, and Gemini COO quality review.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {state.designs.map((design) => (
            <section key={design.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span className="capitalize font-medium text-slate-700">
                      {design.format.replace('_', ' ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">Status: {design.status.replace('_', ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(design.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-1">{design.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownloadSvg(design)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyNapkin(design)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === design.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Napkin Prompt Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Napkin AI Prompt
                      </>
                    )}
                  </button>

                  {design.status === 'awaiting_approval' && (
                    <>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => onApproveDesign(design.id, 'approved')}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => onApproveDesign(design.id, 'rejected')}
                        className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 rounded-md hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>

              <VisualConceptSvg design={design} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <div className="font-semibold text-slate-800 mb-1">Gemini COO Quality Review</div>
                  <p className="text-slate-600 leading-relaxed">{design.geminiReviewNotes}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <div className="font-semibold text-slate-800 mb-1">Napkin AI Ready Prompt</div>
                  <p className="text-slate-600 leading-relaxed">{design.napkinPrompt}</p>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

import * as React from "react";
import { Compass, Trash2, X } from "lucide-react";
import type { BoundarySegment } from "@/api/jurisdictions";
import { useBoundaryTypes } from "@/hooks/useBoundaryTypes";
import toast from "react-hot-toast";

export interface BoundarySegmentManagerProps {
  value?: BoundarySegment[];
  onChange: (segments: BoundarySegment[]) => void;
}

export function BoundarySegmentManager({
  value = [],
  onChange,
}: BoundarySegmentManagerProps) {
  const { landmarkTypes, legalStatuses, createLandmarkType, createLegalStatus } = useBoundaryTypes();
  const [segments, setSegments] = React.useState<BoundarySegment[]>(value || []);
  const [inlineAddModal, setInlineAddModal] = React.useState<{
    segmentIdx: number;
    target: "landmark" | "status";
    name: string;
    code: string;
    description: string;
  } | null>(null);

  React.useEffect(() => {
    setSegments(value || []);
  }, [value]);

  const handleSaveInlineType = async () => {
    if (!inlineAddModal || !inlineAddModal.name.trim()) return;
    try {
      const codePayload = inlineAddModal.code.trim() || inlineAddModal.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      if (inlineAddModal.target === "landmark") {
        const created = await createLandmarkType({
          name: inlineAddModal.name.trim(),
          code: codePayload,
          description: inlineAddModal.description,
        });
        toast.success(`Created & assigned landmark type: "${created.name}"`);
        updateSegmentField(inlineAddModal.segmentIdx, "feature_type", created.name);
      } else {
        const created = await createLegalStatus({
          name: inlineAddModal.name.trim(),
          code: codePayload,
          description: inlineAddModal.description,
        });
        toast.success(`Created & assigned legal status: "${created.name}"`);
        updateSegmentField(inlineAddModal.segmentIdx, "legal_status", created.name);
      }
      setInlineAddModal(null);
    } catch {
      toast.error("Failed to save to database");
    }
  };

  const updateSegments = (updated: BoundarySegment[]) => {
    setSegments(updated);
    onChange(updated);
  };

  const addSegment = (dir: BoundarySegment["direction"]) => {
    const defaultType = landmarkTypes[0]?.name || "River / Natural Waterway (Wonz)";
    const defaultStatus = legalStatuses[0]?.name || "Demarcated & Cadastrally Verified";
    const newSeg: BoundarySegment = {
      id: Math.random().toString(36).substring(2, 9),
      direction: dir,
      feature_type: defaultType,
      feature_name: "",
      neighbor_name: "",
      legal_status: defaultStatus,
      monument_pillars: "",
      notes: "",
    };
    updateSegments([...segments, newSeg]);
  };

  const removeSegment = (index: number) => {
    const updated = segments.filter((_, i) => i !== index);
    updateSegments(updated);
  };

  const updateSegmentField = (index: number, field: keyof BoundarySegment, val: any) => {
    const updated = segments.map((seg, i) => {
      if (i === index) {
        return { ...seg, [field]: val };
      }
      return seg;
    });
    updateSegments(updated);
  };

  const directions: BoundarySegment["direction"][] = [
    "North", "South", "East", "West", "North-East", "North-West", "South-East", "South-West", "Custom"
  ];

  return (
    <div className="space-y-4 border border-app-muted/40 p-4 bg-white rounded-none">
      <div className="flex items-center justify-between border-b border-app-muted/30 pb-2.5 flex-wrap gap-2">
        <div>
          <h3 className="text-[12px] font-black text-app-dark uppercase tracking-wider flex items-center gap-1.5">
            <Compass size={14} className="text-app-accent" />
            Multi-Segment Boundary Manager
          </h3>
          <p className="text-[10.5px] text-app-muted">
            Define directional border sides (North, South, East, West) with features & neighboring units
          </p>
        </div>
        
        <div className="flex items-center gap-1 flex-wrap">
          {["North", "South", "East", "West"].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => addSegment(d as any)}
              className="px-2 py-1 text-[10px] font-bold text-app-dark bg-white border border-app-muted/40 hover:bg-app-dark hover:text-white rounded-none transition-colors cursor-pointer"
            >
              + {d}
            </button>
          ))}
        </div>
      </div>

      {inlineAddModal && (
        <div className="p-3.5 bg-white border border-app-muted/40 space-y-3 rounded-none shadow-md">
          <div className="flex items-center justify-between border-b border-[#edf2f4] pb-2">
            <span className="text-[11px] font-black text-app-dark uppercase">
              Add New {inlineAddModal.target === "landmark" ? "Landmark Feature Type" : "Legal Verification Status"}
            </span>
            <button type="button" onClick={() => setInlineAddModal(null)} className="text-app-muted hover:text-app-dark">
              <X size={14} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px]">
            <div>
              <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">
                Name <span className="text-app-accent">*</span>
              </label>
              <input
                type="text"
                value={inlineAddModal.name}
                onChange={(e) => {
                  const val = e.target.value;
                  const autoCode = val.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
                  setInlineAddModal((prev) => (prev ? { ...prev, name: val, code: prev.code || autoCode } : null));
                }}
                placeholder={`enter ${inlineAddModal.target === "landmark" ? "landmark..." : "legal status..."}`}
                className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent rounded-none text-app-dark"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">
                System Code <span className="text-app-muted font-normal">(auto-generated)</span>
              </label>
              <input
                type="text"
                value={inlineAddModal.code}
                onChange={(e) => setInlineAddModal((prev) => (prev ? { ...prev, code: e.target.value } : null))}
                placeholder="auto-generated code..."
                className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent rounded-none font-mono text-app-dark"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">Description</label>
              <input
                type="text"
                value={inlineAddModal.description}
                onChange={(e) => setInlineAddModal((prev) => (prev ? { ...prev, description: e.target.value } : null))}
                placeholder="enter description..."
                className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent rounded-none text-app-dark"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setInlineAddModal(null)}
              className="px-3 py-1 text-[11px] font-bold text-app-dark bg-slate-100 hover:bg-app-muted/20 rounded-none cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveInlineType}
              disabled={!inlineAddModal.name.trim()}
              className="px-4 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark disabled:opacity-50 rounded-none cursor-pointer"
            >
              Save to DB & Assign
            </button>
          </div>
        </div>
      )}

      {segments.length === 0 ? (
        <div className="text-center py-5 border border-dashed border-app-muted/40 bg-white">
          <p className="text-[11.5px] text-app-muted font-medium">No directional boundary segments added yet.</p>
          <button
            type="button"
            onClick={() => addSegment("North")}
            className="mt-2 px-3 py-1.5 text-[11px] font-bold text-white bg-app-dark hover:bg-app-accent rounded-none transition-colors cursor-pointer"
          >
            + Add First Directional Segment
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {segments.map((seg, idx) => (
            <div key={seg.id || idx} className="p-3 bg-white border border-app-muted/30 space-y-3 relative rounded-none shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#edf2f4] pb-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-app-dark text-white rounded-none">
                    {seg.direction} Border
                  </span>
                  <select
                    value={seg.direction}
                    onChange={(e) => updateSegmentField(idx, "direction", e.target.value)}
                    className="border border-app-muted/40 px-2 py-1 text-[11px] font-bold bg-white text-app-dark rounded-none cursor-pointer"
                  >
                    {directions.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => removeSegment(idx)}
                  className="text-app-accent hover:text-app-accent-dark p-1 rounded-none cursor-pointer"
                  title="Remove Segment"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11.5px]">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10.5px] font-bold text-app-dark uppercase">Delimitation Basis</label>
                    <button
                      type="button"
                      onClick={() => setInlineAddModal({ segmentIdx: idx, target: "landmark", name: "", code: "", description: "" })}
                      className="text-[10px] font-bold text-app-accent hover:underline cursor-pointer"
                    >
                      + Add New Type
                    </button>
                  </div>
                  <select
                    value={seg.feature_type}
                    onChange={(e) => updateSegmentField(idx, "feature_type", e.target.value)}
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent bg-white rounded-none text-app-dark cursor-pointer"
                  >
                    {landmarkTypes.map((t) => (
                      <option key={t.id} value={t.name}>{t.name}</option>
                    ))}
                    {!landmarkTypes.some((t) => t.name === seg.feature_type) && seg.feature_type && (
                      <option value={seg.feature_type}>{seg.feature_type}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">Landmark Name / ID</label>
                  <input
                    type="text"
                    value={seg.feature_name || ""}
                    onChange={(e) => updateSegmentField(idx, "feature_name", e.target.value)}
                    placeholder="e.g. Akaki River..."
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent rounded-none placeholder:text-app-muted/40 text-app-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">Bordering Neighbor</label>
                  <input
                    type="text"
                    value={seg.neighbor_name || ""}
                    onChange={(e) => updateSegmentField(idx, "neighbor_name", e.target.value)}
                    placeholder="e.g. Akaki-Kality Sub-city..."
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent rounded-none placeholder:text-app-muted/40 text-app-dark"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10.5px] font-bold text-app-dark uppercase">Legal Status</label>
                    <button
                      type="button"
                      onClick={() => setInlineAddModal({ segmentIdx: idx, target: "status", name: "", code: "", description: "" })}
                      className="text-[10px] font-bold text-app-accent hover:underline cursor-pointer"
                    >
                      + Add New Status
                    </button>
                  </div>
                  <select
                    value={seg.legal_status || (legalStatuses[0]?.name ?? "Demarcated & Cadastrally Verified")}
                    onChange={(e) => updateSegmentField(idx, "legal_status", e.target.value)}
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent bg-white rounded-none text-app-dark cursor-pointer"
                  >
                    {legalStatuses.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                    {!legalStatuses.some((s) => s.name === seg.legal_status) && seg.legal_status && (
                      <option value={seg.legal_status}>{seg.legal_status}</option>
                    )}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10.5px] font-bold text-app-dark uppercase mb-1">Survey Pillars / Notes</label>
                  <input
                    type="text"
                    value={seg.monument_pillars || ""}
                    onChange={(e) => updateSegmentField(idx, "monument_pillars", e.target.value)}
                    placeholder="e.g. Pillars P-01 to P-14..."
                    className="w-full border border-app-muted/40 px-2.5 py-1.5 text-[11.5px] outline-none focus:border-app-accent rounded-none placeholder:text-app-muted/40 text-app-dark"
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => addSegment("Custom")}
              className="px-3 py-1.5 text-[10.5px] font-bold text-app-dark border border-app-muted/40 bg-white hover:bg-slate-100 rounded-none transition-colors cursor-pointer"
            >
              + Add Custom Border Segment
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default BoundarySegmentManager;

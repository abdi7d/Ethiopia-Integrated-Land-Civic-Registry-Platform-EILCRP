import * as React from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { ShieldCheck, ShieldX, User, MapPin, Briefcase, Calendar, QrCode, Loader2, Home } from "lucide-react";
import { motion } from "framer-motion";
import { useSystemRoot } from "../../../hooks/useSystemSettings";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || "http://localhost:8000";

export default function PublicIdVerification() {
  const { token: routeToken } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const token = routeToken || searchParams.get("upi") || searchParams.get("token") || searchParams.get("code");

  const { data: systemRoot } = useSystemRoot();
  const jurisdictionName = systemRoot?.name || systemRoot?.full_path || "Municipal Administration";
  const [data, setData] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("No verification token or property UPI specified.");
      return;
    }
    (async () => {
      try {
        setLoading(true);
        // Attempt digital ID verification endpoint first
        let res = await fetch(`${API_BASE_URL}/public/digital-id/${encodeURIComponent(token)}`, {
          headers: { Accept: "application/json" },
        });
        
        // If not found, try fallback search endpoint for property records
        if (!res.ok) {
          res = await fetch(`${API_BASE_URL}/admin/properties?search=${encodeURIComponent(token)}`, {
            headers: { Accept: "application/json" },
          });
        }

        const json = await res.json();
        if (!res.ok) throw new Error(json.message || "Invalid or unregistered cadastre verification token.");

        // Normalize response whether digital ID or property array
        if (json.data && Array.isArray(json.data) && json.data.length > 0) {
          const prop = json.data[0];
          setData({
            status: "active",
            token: prop.full_code || prop.upi || token,
            verified_at: prop.created_at,
            resident: {
              first_name: prop.building_name || `Property #${prop.id}`,
              last_name: prop.full_code || prop.upi,
              national_id: prop.upi || prop.full_code,
              address: prop.block?.name ? `Block ${prop.block.name}` : "Municipal Cadastre",
              occupation: prop.property_type?.name || "Registered Property",
              issue_date: prop.created_at,
            }
          });
        } else {
          setData(json);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const photoUrl = data?.resident?.photo_url
    ? `${ASSET_BASE}${data.resident.photo_url}`
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#062645] via-[#0d2137] to-[#1a3a5c] flex flex-col items-center justify-center p-6 font-sans">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <img src="/gelan_logo.png" alt={jurisdictionName} className="w-8 h-8 brightness-0 invert opacity-80" />
        <div>
          <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">{jurisdictionName}</p>
          <p className="text-[13px] font-black text-white uppercase tracking-widest">Official ID Verification</p>
        </div>
      </div>

      {loading ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4">
          <Loader2 size={40} className="text-white/40 animate-spin" />
          <p className="text-white/60 font-bold text-[14px] uppercase tracking-widest">Verifying Identity...</p>
        </motion.div>
      ) : error ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white max-w-md w-full p-8 text-center"
        >
          <ShieldX size={48} className="mx-auto text-red-500 mb-4" />
          <h2 className="text-[18px] font-black text-app-dark uppercase tracking-tight mb-2">Verification Failed</h2>
          <p className="text-[14px] text-slate-500 font-medium">{error}</p>
          <p className="text-[11px] text-slate-400 mt-4">
            This QR code may be invalid, expired, or has been revoked.
          </p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          {/* Verified Banner */}
          <div className="bg-emerald-500 px-5 py-2.5 flex items-center justify-between mb-0">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-white" />
              <span className="text-[12px] font-black text-white uppercase tracking-widest">Identity Verified</span>
            </div>
            <span className="text-[10px] font-bold text-white/70 font-mono">
              {new Date().toLocaleDateString("en-GB")}
            </span>
          </div>

          {/* Card */}
          <div className="bg-white overflow-hidden shadow-2xl">
            {/* Flag strip */}
            <div className="flex h-1.5">
              <div className="flex-1 bg-green-600" />
              <div className="flex-1 bg-amber-400" />
              <div className="flex-1 bg-red-600" />
            </div>

            <div className="p-6 flex gap-5">
              {/* Photo */}
              <div className="shrink-0">
                <div className="w-24 h-28 bg-slate-100 border-2 border-slate-200 overflow-hidden flex items-center justify-center">
                  {photoUrl ? (
                    <img src={photoUrl} alt="ID Photo" className="w-full h-full object-cover object-top" />
                  ) : (
                    <User size={36} className="text-slate-300" />
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0 space-y-3">
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Full Name</p>
                  <p className="text-[16px] font-black text-[#062645] uppercase leading-tight">
                    {data?.resident?.full_name}
                  </p>
                </div>

                <div className="bg-[#062645] px-3 py-1.5 inline-block">
                  <p className="text-[8px] font-black text-white/40 uppercase tracking-widest">Resident ID No.</p>
                  <p className="text-[12px] font-black text-white font-mono tracking-widest">
                    {data?.resident?.resident_id}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Gender</p>
                    <p className="text-[11px] font-bold text-slate-700 capitalize">{data?.resident?.gender || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Nationality</p>
                    <p className="text-[11px] font-bold text-slate-700">{data?.resident?.nationality || "Ethiopian"}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Occupation</p>
                    <p className="text-[11px] font-bold text-slate-700">{data?.resident?.occupation || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Birth Place</p>
                    <p className="text-[11px] font-bold text-slate-700">{data?.resident?.birth_place || "—"}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Mother's Name</p>
                    <p className="text-[11px] font-bold text-slate-700">{data?.resident?.mother_name || "—"}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Residency Section */}
            <div className="border-t border-slate-100 px-6 py-4 bg-slate-50 space-y-3">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Registered Residency</p>
              <div className="flex items-center gap-3">
                <Home size={14} className="text-slate-500 shrink-0" />
                <div>
                  <p className="text-[13px] font-black text-[#062645] font-mono">{data?.residency?.property_code}</p>
                  <p className="text-[10px] text-slate-500 font-bold capitalize">
                    Unit {data?.residency?.unit_number} · {data?.residency?.type?.replace(/_/g, " ")} ·{" "}
                    <span className="text-app-success">{data?.residency?.status}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={11} className="text-slate-400" />
                <p className="text-[10px] text-slate-500 font-bold">
                  Verified on:{" "}
                  {data?.residency?.verified_at
                    ? new Date(data.residency.verified_at).toLocaleDateString("en-GB")
                    : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <p className="text-center text-[10px] text-white/30 font-bold uppercase tracking-wider mt-6">
            This verification is valid only if the QR code was scanned from an official ID.
          </p>
        </motion.div>
      )}
    </div>
  );
}

import * as React from "react";
import { History, ShieldCheck, User, Calendar, Award, FileText, CheckCircle2 } from "lucide-react";
import type { Property360Ownership, Property360Member } from "@/hooks/useProperty360";

interface Props {
  propertyId: number;
  property?: {
    id: number;
    full_code?: string;
    created_at?: string | null;
    status?: string;
    registered_by?: string | null;
  };
  primaryMember?: Property360Member | null;
  ownerships?: Property360Ownership[];
  historicalMembers?: Property360Member[];
}

export default function PropertyOwnershipChainTimeline({
  propertyId,
  property,
  primaryMember,
  ownerships = [],
  historicalMembers = [],
}: Props) {
  // Build real chronological events from actual database relations
  const timelineEvents = React.useMemo(() => {
    const events: Array<{
      id: string | number;
      type: string;
      date: string;
      owner: string;
      role: string;
      txHash: string;
      status: string;
      isCurrent?: boolean;
    }> = [];

    // 1. Initial Cadastral Registration Event
    const regDate = property?.created_at
      ? new Date(property.created_at).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    const primaryName =
      primaryMember?.person?.full_name ||
      ownerships[0]?.person?.full_name ||
      "Primary Titleholder";

    events.push({
      id: "initial-reg",
      type: "Initial Cadastral Registration",
      date: regDate,
      owner: primaryName,
      role: primaryMember?.membership_type?.replace(/_/g, ' ') || "Primary Titleholder / Head",
      txHash: `TX-REG-${propertyId.toString().padStart(6, '0')}`,
      status: property?.status ? property.status.toUpperCase() : "VERIFIED",
      isCurrent: ownerships.length <= 1 && historicalMembers.length === 0,
    });

    // 2. Real Transferred / Historical Ownerships
    if (Array.isArray(ownerships)) {
      ownerships.forEach((own, idx) => {
        if (own.person?.full_name && own.person.full_name !== primaryName) {
          events.push({
            id: `own-${own.id || idx}`,
            type: own.status === "transferred" ? "Property Ownership Transfer" : "Co-Ownership Assignment",
            date: own.started_at ? new Date(own.started_at).toISOString().slice(0, 10) : regDate,
            owner: own.person.full_name,
            role: own.ownership_type.replace(/_/g, ' '),
            txHash: `TX-OWN-${own.id}`,
            status: own.status.toUpperCase(),
            isCurrent: own.status === "active",
          });
        }
      });
    }

    // 3. Historical past members if any
    if (Array.isArray(historicalMembers)) {
      historicalMembers.forEach((hm, idx) => {
        if (hm.person?.full_name) {
          events.push({
            id: `hist-${hm.id || idx}`,
            type: "Historical Residency Tenure",
            date: hm.ended_at ? new Date(hm.ended_at).toISOString().slice(0, 10) : regDate,
            owner: hm.person.full_name,
            role: `Former ${hm.membership_type.replace(/_/g, ' ')}`,
            txHash: `TX-TENURE-${hm.id}`,
            status: "ENDED",
            isCurrent: false,
          });
        }
      });
    }

    return events;
  }, [property, primaryMember, ownerships, historicalMembers, propertyId]);

  return (
    <div className="bg-white border border-app-muted/30 p-5 space-y-4 shadow-xs rounded-none">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <History size={16} className="text-app-accent" />
          <h3 className="text-[13px] font-black uppercase tracking-wider text-app-dark">
            Historical Ownership Chain & Audit Ledger
          </h3>
        </div>
        <span className="text-[10px] font-mono font-bold bg-slate-100 text-app-dark border border-slate-300 px-2 py-0.5 rounded-none uppercase">
          {timelineEvents.length} Chain {timelineEvents.length === 1 ? "Record" : "Records"}
        </span>
      </div>

      <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {timelineEvents.map((evt) => (
          <div key={evt.id} className="relative group">
            <div
              className={`absolute -left-[19px] top-1 w-3.5 h-3.5 rounded-none border-2 border-white ring-2 ${
                evt.isCurrent ? "bg-app-accent ring-red-100" : "bg-app-dark ring-slate-100"
              }`}
            />
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-none group-hover:border-app-accent/40 group-hover:bg-slate-100/60 transition-all">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11.5px] font-black uppercase tracking-tight text-app-dark">
                  {evt.type}
                </span>
                <span className="text-[10.5px] text-app-muted font-mono font-medium">{evt.date}</span>
              </div>
              <div className="flex items-center gap-2 text-[12px] font-bold text-app-dark">
                <User size={13} className="text-app-accent" />
                <span>{evt.owner}</span>
                <span className="text-[10px] font-normal text-app-muted capitalize">({evt.role})</span>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center justify-between text-[9.5px] text-app-muted font-mono">
                <span>Ref: {evt.txHash}</span>
                <span
                  className={`font-black flex items-center gap-1 uppercase tracking-wider ${
                    evt.status === "ACTIVE" || evt.status === "VERIFIED"
                      ? "text-app-success"
                      : evt.status === "DRAFT"
                      ? "text-amber-600"
                      : "text-app-muted"
                  }`}
                >
                  <ShieldCheck size={11} /> {evt.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

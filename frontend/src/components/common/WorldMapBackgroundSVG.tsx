import * as React from "react";

/**
 * Standard Thin Dark Navy Dotted Matrix World Map SVG Mask
 * and Architectural Grid Pattern Overlay for all Hero Header Banners.
 * Strictly adheres to AGENTS.md Rule 8.
 */
export default function WorldMapBackgroundSVG({
  maskId = "shared-world-map-mask",
  patternId = "shared-hex-dots"
}: {
  maskId?: string;
  patternId?: string;
}) {
  return (
    <>
      {/* Technical Grid Background Pattern */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* Dotted Matrix Vector World Map Watermark */}
      <svg
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[700px] h-[220px] opacity-45 pointer-events-none text-app-light overflow-visible"
        viewBox="0 0 1000 400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={patternId} x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
            <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
          </pattern>

          <mask id={maskId}>
            <g fill="#ffffff">
              {/* North America */}
              <path d="M 120,40 Q 200,20 300,50 L 320,110 L 260,160 L 230,130 L 190,140 L 150,110 L 100,80 Z" />
              {/* Central & South America */}
              <path d="M 230,165 L 260,175 L 340,220 L 320,330 L 270,360 L 240,280 L 220,210 Z" />
              {/* Europe */}
              <path d="M 460,40 L 580,30 L 620,80 L 590,120 L 490,130 L 450,90 Z" />
              {/* Africa */}
              <path d="M 450,135 L 590,130 L 640,210 L 580,340 L 520,340 L 470,260 L 440,190 Z" />
              {/* Asia */}
              <path d="M 600,30 L 920,20 L 960,120 L 890,200 L 780,210 L 720,150 L 620,130 Z" />
              {/* Australia / Oceania */}
              <path d="M 780,260 L 890,250 L 920,330 L 810,350 Z" />
            </g>
          </mask>
        </defs>

        <rect width="1000" height="400" fill={`url(#${patternId})`} mask={`url(#${maskId})`} />

        <circle cx="530" cy="220" r="6" stroke="var(--color-app-accent, #C1121F)" strokeWidth="2" fill="none" opacity="0.85" />
        <circle cx="530" cy="220" r="1.5" fill="var(--color-app-accent, #C1121F)" opacity="0.9" />
      </svg>
    </>
  );
}

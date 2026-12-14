import * as React from "react";

interface AnimatedRoadIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
  speed?: "normal" | "fast" | "slow";
}

/**
 * AnimatedRoadIcon
 * Vector animated SVG icon representing an active road / transportation corridor,
 * inspired by Flaticon animated road icons with perspective roadbed and continuous
 * flowing center line dashes.
 */
export default function AnimatedRoadIcon({
  size = 24,
  className = "",
  speed = "normal",
  ...props
}: AnimatedRoadIconProps) {
  const duration = speed === "fast" ? "0.8s" : speed === "slow" ? "2.2s" : "1.4s";

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 select-none ${className}`}
      {...props}
    >
      <defs>
        {/* Style tag containing the continuous road dash movement */}
        <style>
          {`
            @keyframes roadLaneFlow {
              0% {
                stroke-dashoffset: 0;
              }
              100% {
                stroke-dashoffset: -24;
              }
            }
            .animate-road-flow {
              animation: roadLaneFlow ${duration} linear infinite;
            }
            @keyframes roadPulseGlow {
              0%, 100% {
                opacity: 0.85;
              }
              50% {
                opacity: 1;
              }
            }
            .animate-road-glow {
              animation: roadPulseGlow 2.5s ease-in-out infinite;
            }
          `}
        </style>

        {/* Linear gradient for perspective roadbed depth */}
        <linearGradient id="roadSurfaceGrad" x1="32" y1="12" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e293b" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.9" />
        </linearGradient>

        {/* Curb gradient */}
        <linearGradient id="curbGrad" x1="32" y1="12" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* ── Roadbed Base Canvas (Perspective Trapezoid) ── */}
      <polygon
        points="25,12 39,12 52,56 12,56"
        fill="url(#roadSurfaceGrad)"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="miter"
      />

      {/* ── Left Road Shoulder / Kerb ── */}
      <line
        x1="25"
        y1="12"
        x2="12"
        y2="56"
        stroke="url(#curbGrad)"
        strokeWidth="2.5"
        strokeLinecap="square"
      />

      {/* ── Right Road Shoulder / Kerb ── */}
      <line
        x1="39"
        y1="12"
        x2="52"
        y2="56"
        stroke="url(#curbGrad)"
        strokeWidth="2.5"
        strokeLinecap="square"
      />

      {/* ── Outer Horizon Line ── */}
      <line
        x1="20"
        y1="12"
        x2="44"
        y2="12"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.5"
      />

      {/* ── Continuous Animated Centerline Dashes (Flowing Forward) ── */}
      <line
        x1="32"
        y1="13"
        x2="32"
        y2="55"
        stroke="#facc15" // High-contrast amber road stripe
        strokeWidth="2.8"
        strokeDasharray="6 6"
        strokeLinecap="square"
        className="animate-road-flow"
      />

      {/* ── Left Secondary Lane Guidance Dashes ── */}
      <line
        x1="28.5"
        y1="16"
        x2="22"
        y2="54"
        stroke="white"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeDasharray="4 6"
        strokeLinecap="square"
        className="animate-road-flow"
      />

      {/* ── Right Secondary Lane Guidance Dashes ── */}
      <line
        x1="35.5"
        y1="16"
        x2="42"
        y2="54"
        stroke="white"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeDasharray="4 6"
        strokeLinecap="square"
        className="animate-road-flow"
      />

      {/* ── Foreground Terminal Base Line (Crossroad entrance) ── */}
      <line
        x1="12"
        y1="56"
        x2="52"
        y2="56"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeOpacity="0.8"
      />
    </svg>
  );
}

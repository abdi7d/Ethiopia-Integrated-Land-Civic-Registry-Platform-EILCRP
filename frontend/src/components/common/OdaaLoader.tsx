import * as React from "react";

export interface OdaaLoaderProps {
  fullScreen?: boolean;
  message?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CONFIG = {
  xs: { width: 90, height: 72, fontSize: "9.5px" },
  sm: { width: 170, height: 136, fontSize: "10.5px" },
  md: { width: 280, height: 224, fontSize: "11.5px" },
  lg: { width: 380, height: 304, fontSize: "12.5px" },
  xl: { width: 500, height: 400, fontSize: "13.5px" },
};

/**
 * ── Pure Geda Odaa Tree Dynamic Sketching Loader ───────────────────────────
 * 
 * Clean, authentic vector loader that sketches the exact Odaa tree perimeter
 * from top crown down to the rooted base matching odda.png, followed by a soft
 * breathing sacred green fill.
 */
export const OdaaLoader: React.FC<OdaaLoaderProps> = ({
  fullScreen = false,
  message = "",
  size = "md",
  className = "",
}) => {
  const config = SIZE_CONFIG[size] || SIZE_CONFIG.md;

  // Exact symmetrical Odaa tree contour paths matching odda.png
  // Left half: starts from top-center (100, 16) and sketches down to left base (24, 146)
  const leftOdaaPath = `
    M 100,16
    C 90,14 78,10 65,13
    C 53,16 46,26 48,34
    C 38,36 28,42 26,54
    C 24,62 26,70 30,76
    C 20,78 12,86 12,96
    C 12,108 22,118 36,118
    C 48,118 58,112 66,104
    C 74,96 78,92 84,92
    C 86,102 86,114 84,124
    C 82,134 76,142 54,146
    L 100,146
  `;

  // Right half: starts from top-center (100, 16) and sketches down to right base (176, 146)
  const rightOdaaPath = `
    M 100,16
    C 110,14 122,10 135,13
    C 147,16 154,26 152,34
    C 162,36 172,42 174,54
    C 176,62 174,70 170,76
    C 180,78 188,86 188,96
    C 188,108 178,118 164,118
    C 152,118 142,112 134,104
    C 126,96 122,92 116,92
    C 114,102 114,114 116,124
    C 118,134 124,142 146,146
    L 100,146
  `;

  // Complete full perimeter contour for solid silhouette
  const fullOdaaContour = `
    M 100,16
    C 110,14 122,10 135,13
    C 147,16 154,26 152,34
    C 162,36 172,42 174,54
    C 176,62 174,70 170,76
    C 180,78 188,86 188,96
    C 188,108 178,118 164,118
    C 152,118 142,112 134,104
    C 126,96 122,92 116,92
    C 114,102 114,114 116,124
    C 118,134 124,142 146,146
    L 54,146
    C 76,142 82,134 84,124
    C 86,114 86,102 84,92
    C 78,92 74,96 66,104
    C 58,112 48,118 36,118
    C 22,118 12,108 12,96
    C 12,86 20,78 30,76
    C 26,70 24,62 26,54
    C 28,42 38,36 48,34
    C 46,26 53,16 65,13
    C 78,10 90,14 100,16 Z
  `;

  const loaderSvg = (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center select-none bg-transparent p-2 ${className}`}
    >
      <div className="relative flex items-center justify-center">
        {/* Soft Ambient Radial Glow */}
        <div
          className="absolute -inset-6 rounded-full opacity-20 blur-2xl pointer-events-none"
          style={{
            background: "radial-gradient(circle, #059669 0%, #047857 50%, transparent 80%)",
          }}
        />

        <svg
          viewBox="0 0 200 160"
          width={config.width}
          height={config.height}
          className="overflow-visible select-none drop-shadow-sm"
        >
          <defs>
            {/* Pure Odaa Emerald Green Stroke Gradient */}
            <linearGradient id="odaaCleanStrokeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="40%" stopColor="#059669" />
              <stop offset="85%" stopColor="#047857" />
              <stop offset="100%" stopColor="#064e3b" />
            </linearGradient>

            {/* Pure Odaa Tree Green Fill Gradient */}
            <linearGradient id="odaaCleanFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.9" />
              <stop offset="60%" stopColor="#047857" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#064e3b" stopOpacity="1" />
            </linearGradient>

            {/* Subtle Clean Glow */}
            <filter id="odaaCleanGlow" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 1. Faint Ghost Blueprint Outline */}
          <path
            d={fullOdaaContour}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.2"
          />

          {/* 2. Breathing Odaa Green Solid Fill (Blooms in after stroke sketches) */}
          <path
            d={fullOdaaContour}
            fill="url(#odaaCleanFillGrad)"
            className="animate-odaa-bloom origin-bottom"
          />

          {/* 3. Left Symmetrical Dynamic Perimeter Sketch (Top → Down) */}
          <path
            d={leftOdaaPath}
            fill="none"
            stroke="url(#odaaCleanStrokeGrad)"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#odaaCleanGlow)"
            className="animate-odaa-sketch-left"
          />

          {/* 4. Right Symmetrical Dynamic Perimeter Sketch (Top → Down) */}
          <path
            d={rightOdaaPath}
            fill="none"
            stroke="url(#odaaCleanStrokeGrad)"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#odaaCleanGlow)"
            className="animate-odaa-sketch-right"
          />

          {/* 5. Base Roots Flat Line */}
          <line
            x1="52"
            y1="146"
            x2="148"
            y2="146"
            stroke="#047857"
            strokeWidth="3"
            strokeLinecap="round"
            className="animate-odaa-base-pulse"
          />
        </svg>
      </div>

      {/* Clean Loading Message */}
      {message && (
        <div className="mt-3 space-y-0.5">
          <p
            className="font-black text-app-dark uppercase tracking-widest animate-pulse"
            style={{ fontSize: config.fontSize }}
          >
            {message}
          </p>
          <div className="w-10 h-0.5 bg-gradient-to-r from-transparent via-app-success to-transparent mx-auto animate-pulse" />
          <span className="sr-only">{message}</span>
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/95 backdrop-blur-md transition-all duration-300">
        {loaderSvg}
      </div>
    );
  }

  return loaderSvg;
};

export default OdaaLoader;

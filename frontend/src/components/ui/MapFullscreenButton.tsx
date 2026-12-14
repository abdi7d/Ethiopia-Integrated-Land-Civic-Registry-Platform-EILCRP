import * as React from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function useMapFullscreen() {
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const toggleFullscreen = React.useCallback(() => {
    setIsFullscreen((open) => !open);
  }, []);

  const exitFullscreen = React.useCallback(() => {
    setIsFullscreen(false);
  }, []);

  React.useEffect(() => {
    if (!isFullscreen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen]);

  return { isFullscreen, toggleFullscreen, exitFullscreen };
}

export function MapFullscreenFrame({
  isFullscreen,
  children,
  className = "",
}: {
  isFullscreen: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        isFullscreen
          ? "fixed inset-0 z-[200] bg-white p-3 flex flex-col"
          : className
      )}
    >
      {children}
    </div>
  );
}

export function MapFullscreenButton({
  isFullscreen,
  onToggle,
  className = "",
}: {
  isFullscreen: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-2.5 py-1 text-[10.5px] font-extrabold flex items-center gap-1.5 rounded-none border transition-colors shadow-xs cursor-pointer bg-white/90 text-app-dark border-app-muted/40 hover:bg-white ${className}`}
      title={isFullscreen ? "Exit full screen (Esc)" : "Make map full screen"}
    >
      {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
      <span>{isFullscreen ? "Exit full screen" : "Full screen"}</span>
    </button>
  );
}

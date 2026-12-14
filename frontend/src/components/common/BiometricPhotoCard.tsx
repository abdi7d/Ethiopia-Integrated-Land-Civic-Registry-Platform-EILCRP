import React from "react";
import { User, Camera, Upload, Trash2 } from "lucide-react";
import WebcamCapture from "@/E-service/land_administration/shared/WebcamCapture";

export interface BiometricPhotoCardProps {
  photoFile: File | null;
  onPhotoSelected: (file: File | null) => void;
  className?: string;
}

export const BiometricPhotoCard: React.FC<BiometricPhotoCardProps> = ({
  photoFile,
  onPhotoSelected,
  className = "w-full sm:w-40 lg:w-40",
}) => {
  const [showWebcam, setShowWebcam] = React.useState(false);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const photoPreviewUrl = React.useMemo(() => {
    if (!photoFile) return null;
    return URL.createObjectURL(photoFile);
  }, [photoFile]);

  const handleFrameClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onPhotoSelected(file);
    }
  };

  return (
    <div className={`${className} shrink-0 flex flex-col gap-1.5 select-none`}>
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] || null;
          if (f) onPhotoSelected(f);
        }}
      />

      {/* Viewfinder Frame (Dynamic Height / Matches 2-Row Form Grid) */}
      <div
        onClick={handleFrameClick}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleFileDrop}
        className={`w-full flex-1 min-h-[86px] bg-app-dark overflow-hidden relative group cursor-pointer shadow-xs transition-all duration-200 rounded-none border border-app-dark ${
          isDragOver ? "ring-2 ring-app-accent scale-102" : "hover:border-app-accent"
        }`}
        title="Click to Choose Photo or Drag & Drop"
      >
        {/* HUD Corner Reticles */}
        <div className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-app-accent z-20 pointer-events-none transition-transform group-hover:scale-110" />
        <div className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-app-accent z-20 pointer-events-none transition-transform group-hover:scale-110" />
        <div className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-app-accent z-20 pointer-events-none transition-transform group-hover:scale-110" />
        <div className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-app-accent z-20 pointer-events-none transition-transform group-hover:scale-110" />

        {/* Viewfinder Center Crosshairs */}
        <div className="absolute top-1/2 left-2 right-2 h-[1px] bg-white/10 pointer-events-none z-10 opacity-30 group-hover:opacity-60 transition-opacity" />
        <div className="absolute left-1/2 top-2 bottom-2 w-[1px] bg-white/10 pointer-events-none z-10 opacity-30 group-hover:opacity-60 transition-opacity" />

        {/* Laser Sweep Animation */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-app-accent/20 to-transparent -translate-y-full group-hover:translate-y-full transition-transform duration-1000 ease-in-out pointer-events-none z-20" />

        {photoPreviewUrl ? (
          <div className="w-full h-full relative">
            <img
              src={photoPreviewUrl}
              alt="Citizen Portrait"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

            {/* Top Status */}
            <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between z-30">
              <span className="text-[8px] font-black uppercase tracking-widest px-1 py-0.2 bg-app-success text-white shadow-xs">
                VERIFIED
              </span>
              <span className="text-[7.5px] font-mono text-white/70">3×4 CM</span>
            </div>

            {/* Hover Change Overlay */}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity duration-200 z-30 pointer-events-none">
              <Upload size={16} className="text-app-accent mb-0.5 animate-bounce" />
              <span className="text-[9px] font-black uppercase tracking-wider">Change Photo</span>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center relative z-10">
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-1 group-hover:border-app-accent group-hover:bg-app-accent/10 transition-colors">
              <User size={18} className="text-slate-400 group-hover:text-app-accent transition-colors" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-300 group-hover:text-white transition-colors">
              Photo Intake
            </span>
            <span className="text-[8px] font-mono text-slate-400 mt-0.5">
              Click or Drag &amp; Drop
            </span>
          </div>
        )}
      </div>

      {/* Control Action Buttons Bar */}
      <div className="grid grid-cols-2 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setShowWebcam(true)}
          className="h-6.5 px-1 bg-app-dark hover:bg-app-dark/90 text-white border border-app-dark flex items-center justify-center gap-1 text-[8.5px] font-black uppercase tracking-wider transition-colors cursor-pointer rounded-none"
          title="Take photo with device camera"
        >
          <Camera size={11} className="text-app-accent" />
          <span>Camera</span>
        </button>

        {photoFile ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPhotoSelected(null);
            }}
            className="h-6.5 px-1 bg-app-accent hover:bg-app-accent-dark text-white border border-app-accent flex items-center justify-center gap-1 text-[8.5px] font-black uppercase tracking-wider transition-colors cursor-pointer rounded-none"
            title="Remove Photo"
          >
            <Trash2 size={11} />
            <span>Clear</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFrameClick}
            className="h-6.5 px-1 bg-white hover:bg-slate-100 text-app-dark border border-slate-300 flex items-center justify-center gap-1 text-[8.5px] font-black uppercase tracking-wider transition-colors cursor-pointer rounded-none"
            title="Upload from computer"
          >
            <Upload size={11} className="text-app-muted" />
            <span>Browse</span>
          </button>
        )}
      </div>

      {/* Webcam Modal */}
      {showWebcam && (
        <WebcamCapture
          onCapture={(file: File) => {
            onPhotoSelected(file);
            setShowWebcam(false);
          }}
          onClose={() => setShowWebcam(false)}
        />
      )}
    </div>
  );
};

export default BiometricPhotoCard;

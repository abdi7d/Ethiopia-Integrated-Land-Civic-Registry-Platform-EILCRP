import * as React from 'react';
import { Camera } from 'lucide-react';

export default function WebcamCapture({ onCapture, onClose }: { onCapture: (file: File) => void; onClose: () => void }) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let activeStream: MediaStream | null = null;
    navigator.mediaDevices.getUserMedia({ 
      video: { width: 480, height: 480, facingMode: "user" } 
    })
    .then((stream) => {
      activeStream = stream;
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setReady(true);
      }
    })
    .catch((err) => {
      console.error(err);
      setError("Unable to access webcam. Please check permissions or attach a camera.");
    });

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Crop to a square centered area
      ctx.drawImage(videoRef.current, 0, 0, 480, 480);
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], "webcam_capture.jpg", { type: "image/jpeg" });
          onCapture(file);
        }
      }, "image/jpeg", 0.9);
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="px-4 py-3 bg-[#0d2137] text-white flex items-center justify-between">
          <span className="text-[12px] font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Camera size={13} /> Capture Resident Photo
          </span>
          <button onClick={onClose} className="text-slate-300 hover:text-white">&times;</button>
        </div>
        <div className="p-4 flex flex-col items-center gap-4">
          {error ? (
            <div className="w-full py-8 text-center text-red-600 text-[12px] px-4 bg-red-50 border border-red-200">
              {error}
            </div>
          ) : (
            <div className="relative w-64 h-64 bg-slate-950 overflow-hidden border-2 border-slate-800">
              <video ref={videoRef} className="w-full h-full object-cover transform -scale-x-100" playsInline muted />
              {/* Semi-transparent circular guide */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-48 rounded-full border-2 border-dashed border-[#1a56db]/80 bg-[#1a56db]/5 select-none shadow-[0_0_0_1000px_rgba(0,0,0,0.4)]" />
              </div>
              {!ready && (
                <div className="absolute inset-0 bg-slate-900 flex items-center justify-center text-slate-400 text-[11px] font-bold">
                  Initializing camera...
                </div>
              )}
            </div>
          )}
          <div className="flex w-full gap-2 mt-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-[12px] font-bold border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors">
              Cancel
            </button>
            <button 
              onClick={handleCapture} 
              disabled={!ready}
              className="flex-1 py-2.5 text-[12px] font-bold bg-[#1a56db] text-white hover:bg-[#1648c0] disabled:opacity-50 transition-colors"
            >
              Take Snapshot
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

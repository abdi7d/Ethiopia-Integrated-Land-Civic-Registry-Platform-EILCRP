import * as React from "react";
import { UploadCloud, File as FileIcon, X, CheckCircle2, Image as ImageIcon } from "lucide-react";

interface DropzoneUploaderProps {
  onFileSelected: (file: File | null) => void;
  label: string;
  accept?: string;
  maxSizeMB?: number;
  existingFile?: File | null;
  existingUrl?: string | null;
  className?: string;
}

export function DropzoneUploader({
  onFileSelected,
  label,
  accept = "image/*,.pdf",
  maxSizeMB = 5,
  existingFile,
  existingUrl,
  className = "",
}: DropzoneUploaderProps) {
  const [dragActive, setDragActive] = React.useState(false);
  const [file, setFile] = React.useState<File | null>(existingFile || null);
  const [error, setError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (existingFile !== undefined) {
      setFile(existingFile);
    }
  }, [existingFile]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError(null);
    if (selectedFile.size > maxSizeMB * 1024 * 1024) {
      setError(`File must be smaller than ${maxSizeMB}MB`);
      return;
    }
    
    // Check accept string basic validation (simplified)
    if (accept && accept !== "*") {
      const acceptedTypes = accept.split(",").map(t => t.trim());
      const isAccepted = acceptedTypes.some(type => {
        if (type.startsWith(".")) {
          return selectedFile.name.toLowerCase().endsWith(type.toLowerCase());
        }
        if (type.endsWith("/*")) {
          return selectedFile.type.startsWith(type.replace("/*", ""));
        }
        return selectedFile.type === type;
      });
      if (!isAccepted) {
        setError(`Invalid file type. Accepted: ${accept}`);
        return;
      }
    }

    setFile(selectedFile);
    onFileSelected(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFile(null);
    setError(null);
    onFileSelected(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const renderPreview = () => {
    if (file) {
      if (file.type.startsWith("image/")) {
        return (
          <div className="w-12 h-12 rounded bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
            <img src={URL.createObjectURL(file)} alt="Preview" className="w-full h-full object-cover" />
          </div>
        );
      }
      return (
        <div className="w-12 h-12 rounded bg-blue-50 text-blue-500 flex items-center justify-center shrink-0 border border-blue-100">
          <FileIcon size={24} />
        </div>
      );
    }
    if (existingUrl) {
      if (existingUrl.match(/\.(jpeg|jpg|gif|png|webp)$/i)) {
         return (
          <div className="w-12 h-12 rounded bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
            <img src={existingUrl} alt="Preview" className="w-full h-full object-cover" />
          </div>
        );
      }
      return (
        <div className="w-12 h-12 rounded bg-blue-50 text-blue-500 flex items-center justify-center shrink-0 border border-blue-100">
          <FileIcon size={24} />
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`w-full ${className}`}>
      <div 
        className={`relative w-full rounded-md border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center cursor-pointer group
          ${dragActive ? "border-blue-500 bg-blue-50/50" : file || existingUrl ? "border-emerald-200 bg-emerald-50/30" : "border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100"}
          ${error ? "border-red-300 bg-red-50/50" : ""}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={accept}
          onChange={handleChange}
        />

        <div className="p-4 w-full flex items-center gap-4">
          {file || existingUrl ? (
            <>
              {renderPreview()}
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-bold text-slate-700 truncate mb-0.5">
                  {file ? file.name : "Existing File Uploaded"}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-medium text-emerald-600 flex items-center gap-1 bg-emerald-100/50 px-1.5 py-0.5 rounded">
                    <CheckCircle2 size={10} /> Validated
                  </span>
                  {file && <span className="text-[10px] text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</span>}
                </div>
              </div>
              <button 
                onClick={handleRemove}
                className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <div className="w-full flex flex-col items-center py-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-colors ${dragActive ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400 group-hover:bg-slate-200"}`}>
                <UploadCloud size={20} />
              </div>
              <p className="text-[12px] font-bold text-[#0d2137] mb-1">{label}</p>
              <p className="text-[10px] text-slate-400 text-center">
                <span className="text-blue-600 hover:underline">Click to upload</span> or drag and drop<br />
                {accept.replace(/,/g, ", ")} (max {maxSizeMB}MB)
              </p>
              {error && <p className="text-[10px] text-red-500 mt-2 font-medium">{error}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

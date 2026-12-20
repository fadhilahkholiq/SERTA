import { useRef, useState, type DragEvent } from 'react';
import { UploadIcon } from '../ui/Icons';

interface FileDropzoneProps {
  label: string;
  helperText: string;
  dragOverLabel?: string;
  accept: string;
  onFileSelected: (file: File) => void | Promise<void>;
  compact?: boolean;
}

export function FileDropzone({
  label,
  helperText,
  dragOverLabel = 'Lepas file di sini',
  accept,
  onFileSelected,
  compact = false,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await onFileSelected(file);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) {
            await onFileSelected(file);
          }
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full text-left rounded-md border-[1.5px] border-dashed transition-colors ${
          compact ? 'p-lg' : 'p-2xl'
        } ${
          isDragging
            ? 'border-accent-blue-info bg-canvas'
            : 'border-hairline bg-surface-subtle hover:border-ink'
        }`}
      >
        <div className="flex items-start gap-md">
          <div className="w-8 h-8 rounded-sm border border-hairline bg-canvas flex items-center justify-center text-ink shrink-0">
            <UploadIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-body-sm-strong text-ink">
              {isDragging ? dragOverLabel : label}
            </div>
            <div className="text-caption text-body-mid mt-xxs">{helperText}</div>
          </div>
        </div>
      </button>
    </>
  );
}

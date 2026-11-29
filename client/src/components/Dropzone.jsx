import { useRef, useState } from 'react';
import { CircleCheck, FileText, UploadCloud, X } from 'lucide-react';
import { formatBytes } from '../utils/format';

/**
 * A drag-and-drop file box. The resume and the job description both use it,
 * so the two uploads look and behave the same.
 *
 * file:      the chosen File, or null
 * onSelect:  called with the File the user picked or dropped
 * onClear:   called when the user removes the file
 * busy:      shows a "reading" state (used while a job file is being read)
 */
export default function Dropzone({ id, file, onSelect, onClear, accept, title, hint, busy = false, disabled = false, note }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files) {
    const chosen = files?.[0];
    if (inputRef.current) inputRef.current.value = '';
    if (chosen) onSelect(chosen);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (!disabled && !busy) handleFiles(event.dataTransfer.files);
  }

  return (
    <div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => handleFiles(event.target.files)}
        disabled={disabled || busy}
      />

      {file ? (
        <div className="animate-pop flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-emerald-600 shadow-sm">
            {busy
              ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
              : <FileText size={20} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{file.name}</p>
            <p className="flex items-center gap-1.5 text-xs text-slate-600">
              {busy ? 'Reading file...' : (
                <>
                  <CircleCheck size={13} className="text-emerald-600" />
                  {formatBytes(file.size)}{note ? ` · ${note}` : ' · ready'}
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClear}
            disabled={disabled || busy}
            aria-label={`Remove ${file.name}`}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-surface hover:text-rose-600 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`group flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-9 text-center transition duration-200 ${
            dragging
              ? 'scale-[1.02] border-brand-500 bg-brand-50'
              : 'border-slate-300 hover:border-brand-400 hover:bg-brand-50'
          } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 transition duration-300 group-hover:-translate-y-1 group-hover:bg-brand-100">
            <UploadCloud size={24} />
          </span>
          <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
          <p className="mt-1 text-xs text-slate-500">or click to browse</p>
          <p className="mt-2 text-xs text-slate-400">{hint}</p>
        </label>
      )}
    </div>
  );
}

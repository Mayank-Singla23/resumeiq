import { useMemo, useState } from 'react';
import { ArrowUpDown, Check, ClipboardList, Copy, MinusCircle, PenLine, PlusCircle } from 'lucide-react';
import { Button, Card, CardTitle } from './ui';
import { changesAsText, describeChanges } from '../utils/diff';

const KINDS = {
  add: { icon: PlusCircle, label: 'Add', style: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  remove: { icon: MinusCircle, label: 'Remove', style: 'bg-rose-50 text-rose-800 ring-rose-200' },
  replace: { icon: PenLine, label: 'Replace', style: 'bg-brand-50 text-brand-800 ring-brand-200' },
  move: { icon: ArrowUpDown, label: 'Move', style: 'bg-amber-50 text-amber-800 ring-amber-200' },
};

// A button that copies text and briefly shows "Copied".
function CopyButton({ text, label, className = '' }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Older browsers: fall back to a hidden text box.
      const box = document.createElement('textarea');
      box.value = text;
      document.body.appendChild(box);
      box.select();
      document.execCommand('copy');
      box.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <Button variant="secondary" className={`px-3 py-1.5 ${className}`} onClick={copy}>
      {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
      {copied ? 'Copied' : label}
    </Button>
  );
}

/**
 * "What changed": every difference between the original resume and the text
 * in the editor, written so the user can make the same edits in their own
 * file (Word, Google Docs, Canva) and keep their original design.
 */
export default function ChangeList({ originalText, currentText }) {
  const changes = useMemo(() => describeChanges(originalText, currentText), [originalText, currentText]);

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <CardTitle
          icon={ClipboardList}
          hint="Want to keep your own design? Make these same edits in your original file (Word, Google Docs or Canva)."
        >
          What changed ({changes.length})
        </CardTitle>
        <div className="flex flex-wrap gap-2">
          {changes.length > 0 && <CopyButton text={changesAsText(changes)} label="Copy all changes" />}
          <CopyButton text={currentText} label="Copy full resume text" />
        </div>
      </div>

      {changes.length === 0 ? (
        <p className="text-sm text-slate-500">
          No changes yet. Apply a suggestion or edit the text, and each change will be listed here.
        </p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {changes.map((change, index) => {
            const kind = KINDS[change.kind];
            const Icon = kind.icon;
            const newText = (change.newLines || []).join('\n');
            return (
              // eslint-disable-next-line react/no-array-index-key
              <li key={index} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{index + 1}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${kind.style}`}>
                    <Icon size={12} /> {kind.label}
                  </span>
                  {change.kind !== 'remove' && (
                    <p className="min-w-0 flex-1 truncate text-xs text-slate-500">
                      {change.after ? <>after the line "<span className="text-slate-700">{change.after}</span>"</> : 'at the top'}
                    </p>
                  )}
                  {newText && <CopyButton text={newText} label="Copy" className="ml-auto" />}
                </div>

                <div className="mt-2 space-y-1.5 text-sm leading-relaxed">
                  {change.oldLines?.length > 0 && (
                    <p className="whitespace-pre-wrap rounded-lg bg-rose-50 px-3 py-2 text-rose-800 line-through decoration-rose-300">
                      {change.oldLines.join('\n')}
                    </p>
                  )}
                  {change.newLines?.length > 0 && (
                    <p className={`whitespace-pre-wrap rounded-lg px-3 py-2 ${change.kind === 'move' ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-800'}`}>
                      {newText}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, RotateCcw, Upload, X } from 'lucide-react';
import type { WorkspaceState } from '../types/workspace';
import { parseWorkspaceBackup, serializeWorkspaceBackup } from '../utils/storage';
import { formatLocalDateISO } from '../utils/workspace';

interface BackupModalProps {
  open: boolean;
  state: WorkspaceState;
  onClose: () => void;
  onImportState: (nextState: WorkspaceState) => void;
  onResetDemoData: () => void;
}

export function BackupModal({
  open,
  state,
  onClose,
  onImportState,
  onResetDemoData,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleExport = () => {
    const json = serializeWorkspaceBackup(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `akib-task-manager-backup-${formatLocalDateISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', message: 'Workspace backup exported as JSON.' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseWorkspaceBackup(text);
      if (!parsed.ok) {
        setFeedback({ type: 'error', message: parsed.error });
      } else {
        onImportState(parsed.state);
        setFeedback({
          type: 'success',
          message: `Imported ${parsed.state.pages.length} pages and ${parsed.state.tasks.length} tasks.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Could not read the selected file.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Backup and workspace data"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-stone-200 bg-white shadow-2xl dark:border-stone-700 dark:bg-[#181A1F]"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-stone-800">
          <h3 className="font-display text-sm font-semibold text-stone-900 dark:text-stone-100">
            Backup & Workspace Data
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup modal"
            className="flex h-7 w-7 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-sm text-stone-600 dark:text-stone-300">
            All pages, document blocks, and tasks are automatically saved to your browser&apos;s{' '}
            <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-xs dark:bg-stone-800">
              localStorage
            </code>
            . Export a JSON snapshot anytime to back up or transfer your workspace.
          </p>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition-colors hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-10 items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-4 text-xs font-medium text-stone-800 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100 dark:hover:bg-stone-800"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              aria-label="Upload JSON backup file"
              className="hidden"
            />
          </div>

          <div className="border-t border-stone-200 pt-4 dark:border-stone-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                  Reset demo workspace
                </div>
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  Restore initial sample pages and tasks.
                </div>
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmReset(false);
                      setFeedback({
                        type: 'success',
                        message: 'Workspace reset to initial demo data.',
                      });
                    }}
                    className="h-8 rounded-md bg-red-600 px-2.5 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-8 rounded-md border border-stone-200 px-2.5 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-stone-200 px-3 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

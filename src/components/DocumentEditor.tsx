import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Heading2,
  Image as ImageIcon,
  Info,
  Minus,
  Plus,
  Smile,
  Trash2,
  Type,
} from 'lucide-react';
import type { BlockType, CoverTheme, DocumentBlock, Page } from '../types/workspace';

interface DocumentEditorProps {
  page: Page;
  taskCount: number;
  subPageCount: number;
  onUpdatePage: (pageId: string, patch: Partial<Page>) => void;
  onAddBlock: (pageId: string, type: BlockType, afterBlockId?: string) => string;
  onUpdateBlock: (pageId: string, blockId: string, patch: Partial<DocumentBlock>) => void;
  onDeleteBlock: (pageId: string, blockId: string) => void;
  onMoveBlock: (pageId: string, blockId: string, direction: 'up' | 'down') => void;
}

const COVER_OPTIONS: Array<{ key: CoverTheme; label: string; className: string }> = [
  {
    key: 'cobalt',
    label: 'Cobalt Horizon',
    className:
      'bg-gradient-to-r from-slate-800 via-blue-900 to-slate-900',
  },
  {
    key: 'slate',
    label: 'Architectural Slate',
    className:
      'bg-gradient-to-r from-stone-200 via-slate-200 to-stone-300 dark:from-stone-800 dark:via-slate-800 dark:to-stone-900',
  },
  {
    key: 'sage',
    label: 'Sage Paper',
    className:
      'bg-gradient-to-r from-emerald-900/90 via-teal-900 to-stone-900',
  },
  {
    key: 'amber',
    label: 'Warm Ochre',
    className:
      'bg-gradient-to-r from-amber-700 via-orange-800 to-stone-900',
  },
  {
    key: 'dusk',
    label: 'Nordic Dusk',
    className:
      'bg-gradient-to-r from-indigo-900 via-slate-800 to-zinc-900',
  },
  {
    key: 'ink',
    label: 'Deep Ink',
    className:
      'bg-gradient-to-r from-zinc-900 via-neutral-800 to-stone-900',
  },
];

const EMOJI_PRESETS = [
  '🧭', '📐', '📋', '⚡', '📚', '📄', '🚀', '🎯',
  '🛠️', '💡', '🗂️', '📅', '🧪', '📈', '🔍', '✍️',
  '🧩', '🏔️', '📌', '✅', '🧠', '🔒', '🌐', '🎨',
];

const BLOCK_TYPE_OPTIONS: Array<{ type: BlockType; label: string; icon: typeof Type }> = [
  { type: 'heading', label: 'Heading', icon: Heading2 },
  { type: 'text', label: 'Note', icon: Type },
  { type: 'checklist', label: 'Checklist', icon: CheckSquare },
  { type: 'callout', label: 'Callout', icon: Info },
  { type: 'divider', label: 'Divider', icon: Minus },
];

export function DocumentEditor({
  page,
  taskCount,
  subPageCount,
  onUpdatePage,
  onAddBlock,
  onUpdateBlock,
  onDeleteBlock,
  onMoveBlock,
}: DocumentEditorProps) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showCoverPicker, setShowCoverPicker] = useState(false);

  const activeCover = COVER_OPTIONS.find((c) => c.key === page.cover);

  const handleBlockKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    block: DocumentBlock,
  ) => {
    if (e.key === 'Enter' && !e.shiftKey && block.type === 'checklist') {
      e.preventDefault();
      onAddBlock(page.id, 'checklist', block.id);
    }
  };

  return (
    <section aria-label="Document editor">
      {/* Cover Banner */}
      {page.cover !== 'none' && activeCover && (
        <div className={`relative h-32 w-full sm:h-40 ${activeCover.className}`}>
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.22) 0, transparent 50%), radial-gradient(circle at 80% 30%, rgba(255,255,255,0.16) 0, transparent 45%)',
            }}
          />
          <div className="absolute bottom-3 right-4 flex items-center gap-2 sm:right-8">
            <button
              type="button"
              onClick={() => setShowCoverPicker((prev) => !prev)}
              className="rounded-md bg-white/90 px-2.5 py-1 text-xs font-medium text-stone-800 shadow-sm transition-colors hover:bg-white dark:bg-stone-900/90 dark:text-stone-100 dark:hover:bg-stone-900"
            >
              Change cover
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdatePage(page.id, { cover: 'none' });
                setShowCoverPicker(false);
              }}
              className="rounded-md bg-white/90 px-2.5 py-1 text-xs font-medium text-stone-800 shadow-sm transition-colors hover:bg-white dark:bg-stone-900/90 dark:text-stone-100 dark:hover:bg-stone-900"
            >
              Remove cover
            </button>
          </div>
        </div>
      )}

      {/* Main Document Column */}
      <div className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-8">
        {/* Cover Picker Popover */}
        {showCoverPicker && (
          <div className="mb-4 rounded-lg border border-stone-200 bg-white p-3 shadow-sm dark:border-stone-800 dark:bg-[#181A1F]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                Select cover banner
              </span>
              <button
                type="button"
                onClick={() => setShowCoverPicker(false)}
                className="text-xs text-stone-500 hover:text-stone-900 dark:hover:text-stone-200"
              >
                Done
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {COVER_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => {
                    onUpdatePage(page.id, { cover: option.key });
                    setShowCoverPicker(false);
                  }}
                  aria-label={`Set cover ${option.label}`}
                  className={`group overflow-hidden rounded-md border text-left transition-all ${
                    page.cover === option.key
                      ? 'border-blue-600 ring-2 ring-blue-600/20'
                      : 'border-stone-200 hover:border-stone-400 dark:border-stone-700'
                  }`}
                >
                  <div className={`h-10 w-full ${option.className}`} />
                  <div className="truncate px-1.5 py-1 text-[11px] font-medium text-stone-700 dark:text-stone-300">
                    {option.label}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Icon & Cover Controls */}
        <div className="relative mb-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEmojiPicker((prev) => !prev)}
            aria-label="Change page icon"
            title="Change page icon"
            className="flex h-12 w-12 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-2xl transition-colors hover:bg-stone-100 dark:border-stone-800 dark:bg-[#181A1F] dark:hover:bg-stone-800"
          >
            {page.icon}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowEmojiPicker((prev) => !prev)}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              <Smile className="h-3.5 w-3.5" />
              <span>Icon</span>
            </button>

            {page.cover === 'none' && (
              <button
                type="button"
                onClick={() => {
                  onUpdatePage(page.id, { cover: 'cobalt' });
                  setShowCoverPicker(true);
                }}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>Add cover</span>
              </button>
            )}
          </div>

          {showEmojiPicker && (
            <div
              role="dialog"
              aria-label="Choose page icon"
              className="absolute left-0 top-14 z-30 w-64 rounded-lg border border-stone-200 bg-white p-2.5 shadow-lg dark:border-stone-700 dark:bg-[#1E2025]"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  Page icon
                </span>
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(false)}
                  className="text-xs text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {EMOJI_PRESETS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onUpdatePage(page.id, { icon: emoji });
                      setShowEmojiPicker(false);
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-md text-lg hover:bg-stone-100 dark:hover:bg-stone-800 ${
                      page.icon === emoji ? 'bg-stone-100 dark:bg-stone-800' : ''
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Editable Title */}
        <input
          type="text"
          value={page.title}
          onChange={(e) => onUpdatePage(page.id, { title: e.target.value })}
          placeholder="Untitled Page"
          aria-label="Page title"
          className="w-full bg-transparent font-display text-2xl font-bold tracking-tight text-stone-950 placeholder:text-stone-300 focus:outline-none dark:text-stone-50 dark:placeholder:text-stone-700 sm:text-3xl"
        />

        {/* Unboxed Quiet Metadata Line */}
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
          <span className="tabular-nums">
            {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
          </span>
          {subPageCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {subPageCount} {subPageCount === 1 ? 'sub-page' : 'sub-pages'}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>
            Updated{' '}
            {new Date(page.updatedAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })}
          </span>
        </div>

        {/* Document Blocks */}
        <div className="mt-5 space-y-2">
          {page.blocks.map((block, index) => (
            <div
              key={block.id}
              className="group relative flex items-start gap-2 rounded-md py-0.5"
            >
              <div className="min-w-0 flex-1">
                {block.type === 'heading' && (
                  <input
                    type="text"
                    value={block.content}
                    onChange={(e) =>
                      onUpdateBlock(page.id, block.id, { content: e.target.value })
                    }
                    placeholder="Section heading..."
                    aria-label="Heading block"
                    className="w-full bg-transparent font-display text-lg font-semibold text-stone-900 placeholder:text-stone-300 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-600"
                  />
                )}

                {block.type === 'text' && (
                  <textarea
                    rows={Math.max(1, Math.min(6, Math.ceil((block.content.length || 1) / 88)))}
                    value={block.content}
                    onChange={(e) =>
                      onUpdateBlock(page.id, block.id, { content: e.target.value })
                    }
                    placeholder="Write notes, context, or meeting summary..."
                    aria-label="Note block"
                    className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-stone-700 placeholder:text-stone-400 focus:outline-none dark:text-stone-300 dark:placeholder:text-stone-600"
                  />
                )}

                {block.type === 'checklist' && (
                  <div className="flex items-center gap-2.5 py-0.5">
                    <input
                      type="checkbox"
                      checked={Boolean(block.checked)}
                      onChange={(e) =>
                        onUpdateBlock(page.id, block.id, { checked: e.target.checked })
                      }
                      aria-label={`Toggle checklist item: ${block.content || 'empty item'}`}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded border-stone-300 text-blue-600 focus:ring-blue-600 dark:border-stone-600 dark:bg-stone-800"
                    />
                    <input
                      type="text"
                      value={block.content}
                      onChange={(e) =>
                        onUpdateBlock(page.id, block.id, { content: e.target.value })
                      }
                      onKeyDown={(e) => handleBlockKeyDown(e, block)}
                      placeholder="Checklist item (press Enter for next)..."
                      aria-label="Checklist item"
                      className={`w-full bg-transparent text-[15px] focus:outline-none ${
                        block.checked
                          ? 'text-stone-400 line-through dark:text-stone-500'
                          : 'text-stone-800 dark:text-stone-200'
                      }`}
                    />
                  </div>
                )}

                {block.type === 'callout' && (
                  <div className="flex items-start gap-3 rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 dark:border-stone-800 dark:bg-[#181A1F]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <textarea
                      rows={Math.max(1, Math.min(5, Math.ceil((block.content.length || 1) / 80)))}
                      value={block.content}
                      onChange={(e) =>
                        onUpdateBlock(page.id, block.id, { content: e.target.value })
                      }
                      placeholder="Callout note..."
                      aria-label="Callout block"
                      className="w-full resize-none bg-transparent text-sm leading-relaxed text-stone-700 placeholder:text-stone-400 focus:outline-none dark:text-stone-200 dark:placeholder:text-stone-500"
                    />
                  </div>
                )}

                {block.type === 'divider' && (
                  <div className="py-2" aria-label="Divider block">
                    <hr className="border-stone-200 dark:border-stone-800" />
                  </div>
                )}
              </div>

              {/* Block Controls */}
              <div className="pointer-events-none absolute right-1.5 top-1.5 flex shrink-0 items-center gap-0.5 rounded-md bg-white/95 px-1 py-0.5 opacity-0 shadow-xs transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 dark:bg-[#1E2025]/95">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMoveBlock(page.id, block.id, 'up')}
                  aria-label="Move block up"
                  className="flex h-6 w-6 items-center justify-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-30 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={index === page.blocks.length - 1}
                  onClick={() => onMoveBlock(page.id, block.id, 'down')}
                  aria-label="Move block down"
                  className="flex h-6 w-6 items-center justify-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-30 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteBlock(page.id, block.id)}
                  aria-label="Delete block"
                  className="flex h-6 w-6 items-center justify-center rounded text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Block Bar */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-b border-stone-200 pb-5 dark:border-stone-800">
          <span className="mr-1 flex items-center gap-1 text-xs font-medium text-stone-400 dark:text-stone-500">
            <Plus className="h-3.5 w-3.5" />
            <span>Add block:</span>
          </span>
          {BLOCK_TYPE_OPTIONS.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => onAddBlock(page.id, type)}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

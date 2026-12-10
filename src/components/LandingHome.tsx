import {
  ArrowRight,
  CheckSquare,
  Cloud,
  FileText,
  Kanban,
  Layers,
  Moon,
  Search,
  Sun,
  Table2,
} from 'lucide-react';
import type { ThemeMode } from '../types/workspace';

interface LandingHomeProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export function LandingHome({ theme, onToggleTheme, onOpenAuth }: LandingHomeProps) {
  return (
    <div className="min-h-screen bg-white text-stone-900 dark:bg-[#121417] dark:text-stone-100">
      {/* Top Bar: 3-zone Notion-editorial navigation */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-sm dark:border-stone-800/80 dark:bg-[#121417]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          {/* Zone 1: Brand mark */}
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-stone-900 font-display text-xs font-bold text-white dark:bg-stone-100 dark:text-stone-900">
              G
            </div>
            <span className="font-display text-base font-bold tracking-tight text-stone-950 dark:text-stone-50">
              Growth Media
            </span>
          </a>

          {/* Zone 2: Concise navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-stone-600 dark:text-stone-400 md:flex"
          >
            <a
              href="#template"
              className="whitespace-nowrap transition-colors hover:text-stone-950 dark:hover:text-stone-100"
            >
              Notes Template
            </a>
            <a
              href="#views"
              className="whitespace-nowrap transition-colors hover:text-stone-950 dark:hover:text-stone-100"
            >
              Task Views
            </a>
            <a
              href="#workspace"
              className="whitespace-nowrap transition-colors hover:text-stone-950 dark:hover:text-stone-100"
            >
              Workspace
            </a>
            <a
              href="#sync"
              className="whitespace-nowrap transition-colors hover:text-stone-950 dark:hover:text-stone-100"
            >
              Cloud Sync
            </a>
          </nav>

          {/* Zone 3: Theme switch + Single Sign In CTA */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-950 dark:border-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400">
                Growth Media Workspace
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-stone-950 [text-wrap:balance] dark:text-stone-50">
                Write notes clearly. Run every task from one page.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg dark:text-stone-300">
                A focused, Notion-inspired workspace combining nested documents, checklists, and
                List, Kanban Board, and Table task views—synced securely to your account.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex h-11 items-center rounded-lg border border-stone-200 bg-white px-5 text-sm font-medium text-stone-800 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-[#181A1F] dark:text-stone-100 dark:hover:bg-stone-800"
                >
                  Sign In with Email
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-stone-500 dark:text-stone-400">
                <span>Getting Started template</span>
                <span>Cloud sync included</span>
                <span>JSON export anytime</span>
              </div>
            </div>

            {/* Right: Live Notion-style Getting Started Template Preview */}
            <div id="template" className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-stone-200 bg-[#F7F7F5] shadow-[0_12px_36px_-16px_rgba(17,24,39,0.16)] dark:border-stone-800 dark:bg-[#181A1F] dark:shadow-none">
                {/* Mock Window Chrome */}
                <div className="flex items-center justify-between border-b border-stone-200/80 bg-white px-4 py-2.5 dark:border-stone-800 dark:bg-[#121417]">
                  <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <span className="font-medium text-stone-900 dark:text-stone-100">
                      👋 Getting Started
                    </span>
                    <span>/</span>
                    <span>Default Template</span>
                  </div>
                  <span className="font-mono text-[11px] text-stone-400 dark:text-stone-500">
                    ⌘K Search
                  </span>
                </div>

                {/* Cover strip */}
                <div className="h-14 w-full bg-gradient-to-r from-[#EBF2FE] via-[#DBEAFE] to-[#E0E7FF] dark:from-[#172554]/50 dark:via-[#1E3A8A]/40 dark:to-[#1E293B]" />

                {/* Document Body Preview */}
                <div className="bg-white p-5 sm:p-6 dark:bg-[#121417]">
                  <div className="-mt-10 mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200 bg-white text-2xl shadow-sm dark:border-stone-700 dark:bg-[#181A1F]">
                    👋
                  </div>
                  <h2 className="font-display text-xl font-bold tracking-tight text-stone-950 dark:text-stone-50">
                    Getting Started
                  </h2>

                  {/* Callout preview */}
                  <div className="mt-3 rounded-lg border border-stone-200 bg-[#F7F7F5] px-3.5 py-2.5 text-xs leading-relaxed text-stone-700 dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-300">
                    Welcome to Growth Media. This template opens automatically after sign-in so
                    you can jot quick notes and organize tasks right away.
                  </div>

                  {/* Checklist blocks preview */}
                  <div className="mt-4 space-y-2 text-xs text-stone-700 dark:text-stone-300">
                    <div className="flex items-center gap-2">
                      <CheckSquare className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span className="line-through text-stone-400 dark:text-stone-500">
                        Personalize page icon and cover banner
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded border border-stone-300 dark:border-stone-600" />
                      <span>Create nested sub-pages in the sidebar tree</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded border border-stone-300 dark:border-stone-600" />
                      <span>Switch tasks between List, Kanban Board, and Table</span>
                    </div>
                  </div>

                  {/* Embedded Mini Task Rows */}
                  <div className="mt-5 border-t border-stone-200 pt-4 dark:border-stone-800">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="font-display text-xs font-semibold text-stone-900 dark:text-stone-100">
                        Tasks
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-stone-500 dark:text-stone-400">
                        <span className="rounded bg-stone-100 px-1.5 py-0.5 font-medium text-stone-900 dark:bg-stone-800 dark:text-stone-100">
                          List
                        </span>
                        <span className="px-1.5 py-0.5">Board</span>
                        <span className="px-1.5 py-0.5">Table</span>
                      </div>
                    </div>
                    <div className="divide-y divide-stone-100 rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
                      <div className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="truncate font-medium text-stone-800 dark:text-stone-200">
                          Write your first note or brief
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                          In Progress
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="truncate font-medium text-stone-800 dark:text-stone-200">
                          Organize priorities in Kanban view
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-stone-500 dark:text-stone-400">
                          Tomorrow
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Section */}
        <section
          id="views"
          className="border-t border-stone-200 bg-[#F7F7F5]/60 py-16 sm:py-20 dark:border-stone-800 dark:bg-[#181A1F]/40"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                Built for calm execution
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl dark:text-stone-50">
                Documents and task databases that belong together.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              <article className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-[#121417]">
                <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-base font-semibold text-stone-950 dark:text-stone-50">
                  Block-based Notes &amp; Sub-pages
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                  Compose headings, scratchpad notes, callouts, checklists, and dividers inside a
                  collapsible nested page tree with favorites and Trash recovery.
                </p>
              </article>

              <article className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-[#121417]">
                <Kanban className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-base font-semibold text-stone-950 dark:text-stone-50">
                  List, Kanban Board &amp; Table Views
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                  View page tasks as an inline checklist, drag cards across status columns on a
                  Kanban board, or sort priority and due dates in a clean Table.
                </p>
              </article>

              <article
                id="sync"
                className="rounded-xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-[#121417]"
              >
                <Cloud className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-base font-semibold text-stone-950 dark:text-stone-50">
                  Private Account &amp; Cloud Sync
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                  Sign up with email to keep your pages, blocks, and tasks synced in Firestore
                  across sessions—with one-click JSON backup export anytime.
                </p>
              </article>
            </div>

            <div
              id="workspace"
              className="mt-6 grid gap-5 md:grid-cols-2"
            >
              <div className="flex items-start gap-4 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-[#121417]">
                <Search className="mt-0.5 h-5 w-5 shrink-0 text-stone-700 dark:text-stone-300" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-stone-950 dark:text-stone-50">
                    Instant Command Search (⌘K / Ctrl+K)
                  </h3>
                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                    Jump to any page, document note, or task across your entire Growth Media
                    workspace in milliseconds.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-[#121417]">
                <div className="flex items-center gap-1 pt-0.5 text-stone-700 dark:text-stone-300">
                  <Layers className="h-4 w-4" />
                  <Table2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-stone-950 dark:text-stone-50">
                    Smart Filters for Today, Upcoming &amp; High Priority
                  </h3>
                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                    Live sidebar counters surface overdue deadlines, upcoming work, and completed
                    milestones without manual sorting.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Strip */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-stone-200 bg-[#F7F7F5] p-8 sm:flex-row sm:items-center dark:border-stone-800 dark:bg-[#181A1F]">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-stone-950 sm:text-2xl dark:text-stone-50">
                Ready to open your Growth Media workspace?
              </h2>
              <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                Sign up with your email and start directly inside your Getting Started notes page.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-stone-200 py-8 dark:border-stone-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-xs text-stone-500 sm:flex-row sm:px-8 dark:text-stone-400">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-stone-900 dark:text-stone-100">
              Growth Media
            </span>
            <span>·</span>
            <span>Notes, Tasks &amp; Workspace Management</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-stone-900 dark:hover:text-stone-100"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="hover:text-stone-900 dark:hover:text-stone-100"
            >
              Create Account
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

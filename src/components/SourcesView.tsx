import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, ShieldAlert } from 'lucide-react';
import type { SourceStatusResponse } from '../types/wallpaper';

export const SourcesView: React.FC = () => {
  const [status, setStatus] = useState<SourceStatusResponse | null>(null);

  useEffect(() => {
    fetch('/api/sources')
      .then((r) => r.json())
      .then((d: SourceStatusResponse) => setStatus(d))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          Image Repositories & Content Safety
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl">
          Vespera queries legitimate public-domain and Creative Commons APIs server-side with automatic attribution, aspect-ratio integrity, and strict moderation filtering.
        </p>
      </div>

      {/* Active Built-in Sources */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Active Public Repositories</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(status?.builtIn || []).map((src) => (
            <div
              key={src.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{src.name}</h3>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Connected</span>
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {src.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Optional Keyed API Providers */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold">Optional Commercial Stock APIs</h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            Add API credentials as server-side environment variables in your Secrets panel to expand catalog coverage with Unsplash, Pexels, and Pixabay. Keys stay exclusively on the server.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(status?.optional || []).map((opt) => (
            <div
              key={opt.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{opt.name}</h3>
                <span
                  className={`text-xs font-medium ${
                    opt.configured
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {opt.configured ? 'Configured' : 'Optional'}
                </span>
              </div>
              <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono">
                <KeyRound className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">{opt.envVar}</span>
              </div>
              <a
                href={opt.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 hover:underline"
              >
                <span>Developer Portal</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Moderation Policy Summary */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="w-4 h-4 text-amber-500" />
          <span>Conservative Content Moderation & Subject Policy</span>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          All search queries, upstream metadata, tags, and URLs are screened server-side before display. Explicit, violent, hate-related, suggestive imagery, and photographs featuring girls or women are strictly excluded in favor of landscapes, wildlife, astronomy, architecture, vehicles, technology, and abstract artwork. Every detail page also includes a one-click Report action that immediately hides flagged entries.
        </p>
      </section>
    </div>
  );
};

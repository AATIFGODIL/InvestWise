// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Bot, LogOut, Search, Settings, Sparkles, TrendingUp, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { recipes, TickerLogo, type MockTheme } from "@/components/marketing/mock/mock-kit";

/**
 * The menus the interactive dashboard opens: Spotlight Search, the
 * notifications under the bell, the account menu under the avatar and the
 * co-pilot's greeting. Laid out in the mock's own 1280×800 pixels, styled
 * with the shell's recipes so they follow Light, Dark and Clear.
 */

export type MockPanel = "spotlight" | "bell" | "avatar" | "bot";

const STOCKS = [
  { symbol: "NVDA", name: "NVIDIA Corp", price: "184.92", change: "+2.44%", up: true },
  { symbol: "AAPL", name: "Apple Inc", price: "231.40", change: "+0.86%", up: true },
  { symbol: "TSLA", name: "Tesla Inc", price: "246.31", change: "-1.12%", up: false },
  { symbol: "MSFT", name: "Microsoft Corp", price: "516.17", change: "+0.34%", up: true },
  { symbol: "AMZN", name: "Amazon.com Inc", price: "228.15", change: "+1.61%", up: true },
  { symbol: "GOOGL", name: "Alphabet Inc", price: "247.18", change: "+0.72%", up: true },
  { symbol: "META", name: "Meta Platforms", price: "743.40", change: "-0.41%", up: false },
  { symbol: "VOO", name: "Vanguard S&P 500 ETF", price: "604.12", change: "+0.42%", up: true },
];

const NOTIFICATIONS = [
  { icon: TrendingUp, title: "NVDA is up 2.4% today", body: "Your largest holding just hit a new weekly high." },
  { icon: Sparkles, title: "Quest complete", body: "You finished Beginner Lesson 3. Your certificate is ready." },
  { icon: User, title: "maya.invests followed you", body: "See how your returns compare on the leaderboard." },
];

const pop = {
  initial: { opacity: 0, y: -6, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: "spring" as const, bounce: 0.25, duration: 0.35 },
};

export function MockPanels({
  theme,
  open,
  onClose,
}: {
  theme: MockTheme;
  open: MockPanel | null;
  onClose: () => void;
}) {
  // Escape closes whichever is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const r = recipes(theme);
  const surface = cn(r.card, "pointer-events-auto");

  return (
    <>
      {/* A click anywhere else closes it. */}
      <div
        // Below the header for the menus, so another header button can be
        // pressed straight away; the whole screen for Spotlight's scrim.
        className={cn(
          "pointer-events-auto absolute inset-x-0 bottom-0",
          open === "spotlight" ? "top-0 bg-black/40 backdrop-blur-[2px]" : "top-[80px]"
        )}
        onClick={onClose}
        aria-hidden
      />
      {open === "spotlight" && <Spotlight surface={surface} onClose={onClose} />}
      {open === "bell" && (
        <motion.div {...pop} role="dialog" aria-label="Notifications" className={cn(surface, "absolute right-4 top-[84px] w-[360px] p-2")}>
          <p className="px-3 pb-1 pt-2 text-sm font-semibold">Notifications</p>
          {NOTIFICATIONS.map(({ icon: Icon, title, body }) => (
            <button
              key={title}
              type="button"
              onClick={onClose}
              className="lp-focus flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-primary/10"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs text-muted-foreground">{body}</span>
              </span>
            </button>
          ))}
        </motion.div>
      )}
      {open === "avatar" && (
        <motion.div {...pop} role="menu" aria-label="Account" className={cn(surface, "absolute right-4 top-[84px] w-[240px] p-2")}>
          <div className="px-3 pb-2 pt-2">
            <p className="text-sm font-semibold">Alex Morgan</p>
            <p className="text-xs text-muted-foreground">alex@investwise.app</p>
          </div>
          {[
            { icon: User, label: "Profile" },
            { icon: Settings, label: "Settings" },
            { icon: LogOut, label: "Log out" },
          ].map(({ icon: Icon, label }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={onClose}
              className="lp-focus flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm transition-colors hover:bg-primary/10"
            >
              <Icon className="h-4 w-4 text-muted-foreground" />
              {label}
            </button>
          ))}
        </motion.div>
      )}
      {open === "bot" && (
        <motion.div {...pop} role="dialog" aria-label="AI co-pilot" className={cn(surface, "absolute left-[112px] top-[150px] w-[340px] p-4")}>
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Bot className="h-5 w-5 text-primary" />
              Co-pilot
            </span>
            <button type="button" onClick={onClose} aria-label="Close co-pilot" className="lp-focus rounded-full p-1 hover:bg-primary/10">
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="rounded-2xl bg-muted/60 p-3 text-sm">
            Hi Alex! Your portfolio is up 1.46% this week, mostly thanks to NVDA. Want me to explain what moved it?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {["Explain NVDA's move", "Am I diversified?"].map((q) => (
              <button
                key={q}
                type="button"
                onClick={onClose}
                className="lp-focus rounded-2xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-primary/20"
              >
                {q}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </>
  );
}

/** `command-menu.tsx`: a search field over a filtered list of stocks. */
function Spotlight({ surface, onClose }: { surface: string; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // `preventScroll`: the device sits in a pinned section; focusing must not jump the page.
    input.current?.focus({ preventScroll: true });
  }, []);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STOCKS;
    return STOCKS.filter((s) => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q));
  }, [query]);

  return (
    <motion.div
      {...pop}
      role="dialog"
      aria-label="Spotlight Search"
      className={cn(surface, "absolute left-1/2 top-[96px] w-[560px] -translate-x-1/2 p-2")}
    >
      <label className="flex items-center gap-3 border-b border-border/60 px-3 pb-3 pt-2">
        <Search className="h-5 w-5 text-muted-foreground" />
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search stocks, e.g. NVDA"
          aria-label="Search stocks"
          className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <kbd className="rounded-md border border-border px-1.5 text-[11px] text-muted-foreground">esc</kbd>
      </label>
      <ul className="max-h-[420px] overflow-y-auto py-1" role="listbox" aria-label="Results">
        {results.map((s) => (
          <li key={s.symbol} role="option" aria-selected={false}>
            <button
              type="button"
              onClick={onClose}
              className="lp-focus group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-primary/10"
            >
              <TickerLogo symbol={s.symbol} className="h-9 w-9" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{s.symbol}</span>
                <span className="block truncate text-xs text-muted-foreground">{s.name}</span>
              </span>
              <span className="text-right">
                <span className="block text-sm tabular-nums">${s.price}</span>
                <span className={cn("block text-xs font-semibold", s.up ? "text-green-500" : "text-red-500")}>
                  {s.change}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          </li>
        ))}
        {!results.length && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No stocks match “{query}”.</li>}
      </ul>
    </motion.div>
  );
}

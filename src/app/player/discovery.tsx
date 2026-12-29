"use client";

import { useCallback, useRef, useState } from "react";

import { Chrome, usePlayerChrome } from "./chrome";
import { DiscoveryControls } from "./discovery-controls";
import { reactToSong, refillDeck, undoLike } from "./discovery-actions";
import { ModeSheet } from "./mode-sheet";
import { Skin } from "./skins";
import { TopBar } from "./top-bar";
import { usePlayerEngine } from "./use-engine";

import type { Identity } from "@/lib/identity";
import type { Track } from "@/lib/track";

/**
 * Discovery: one song at a time, and a verdict on each.
 *
 * The deck is an ordinary queue, so the engine does not know this is
 * any different from Liked Songs. What is different is what the buttons
 * mean.
 *
 * **Next is not a dislike.** Skipping a card tells the server nothing
 * and the song comes round again. Liking or passing is permanent until
 * undone, and takes the song out of this profile's discovery for good.
 * Wiring Next to a pass would be an easy way to burn through somebody's
 * feed without them ever having said anything about it.
 *
 * A reaction moves on but leaves the card in the local list, so
 * Previous still works and an undo has somewhere to live. The server
 * will not hand it back either way: reactions are what "seen" means.
 */
export function Discovery({
  profileId,
  first,
  accent,
  identities,
}: {
  profileId: string;
  first: Track[];
  accent: string;
  identities: Identity[];
}) {
  const [deck, setDeck] = useState(first);
  const [caughtUp, setCaughtUp] = useState(first.length === 0);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ songId: string; liked: boolean } | null>(
    null
  );
  const [liked, setLiked] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  /* Everything that has been on screen, so a refill cannot repeat a
     card whose reaction is still in flight. */
  const shown = useRef(new Set(first.map((t) => t.songId)));
  const filling = useRef(false);

  /* A deck opens on its first card. Cued, not playing: a browser
     will not start audio without a gesture and should not. */
  const engine = usePlayerEngine(deck, first.length ? 0 : null);
  const chrome = usePlayerChrome(profileId);
  const { index, current } = engine;

  const topUp = useCallback(
    async (from: number) => {
      /* Three from the end. Far enough that the next card is already
         there, close enough not to ask for a batch nobody reaches. */
      if (filling.current || deck.length - from > 3) return;
      filling.current = true;
      try {
        const more = await refillDeck(profileId, [...shown.current]);
        const fresh = more.filter((t) => !shown.current.has(t.songId));
        for (const t of fresh) shown.current.add(t.songId);

        if (fresh.length) setDeck((held) => [...held, ...fresh]);
        else setCaughtUp(true);
      } finally {
        filling.current = false;
      }
    },
    [deck.length, profileId]
  );

  const judge = useCallback(
    async (liked: boolean) => {
      if (index === null || !current || busy) return;
      setBusy(true);
      setProblem(null);

      // 'pass', not 'dislike'. The enum has no such value.
      const result = await reactToSong(
        profileId,
        current.songId,
        liked ? "like" : "pass"
      );

      if (!result.ok) {
        setProblem(result.error);
        setBusy(false);
        return;
      }

      setSaid({ songId: current.songId, liked });
      if (liked) setLiked((n) => n + 1);
      setBusy(false);

      if (index < deck.length - 1) engine.skip(1);
      void topUp(index + 1);
    },
    [busy, current, deck.length, engine, index, profileId, topUp]
  );

  const takeBack = useCallback(async () => {
    if (!said?.liked) return;
    setBusy(true);
    const result = await undoLike(profileId, said.songId);
    setBusy(false);
    if (result.ok) {
      setSaid(null);
      setLiked((n) => Math.max(0, n - 1));
    } else setProblem(result.error);
  }, [profileId, said]);

  const sheets = (
    <>
      <Chrome chrome={chrome} />
      <ModeSheet
        open={chrome.modeSheet}
        onClose={chrome.closeMode}
        mode="discovery"
        identities={identities}
        activeId={profileId}
      />
      <TopBar
        mode="Discovery"
        likedCount={liked}
        onMode={chrome.openMode}
        onOptions={chrome.openOptions}
        accent={accent}
      />
    </>
  );

  if (!deck.length) {
    return (
      <div className="flex flex-col gap-6">
        {sheets}
        <CaughtUp />
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] flex-col gap-6">
      {sheets}

      {current && (
        <div className="mx-auto w-full max-w-[380px]">
          <Skin
            which={chrome.skin}
            engine={engine}
            accent={accent}
            onBackground={chrome.openOptions}
            onShare={() => {}}
            onMode={chrome.openMode}
          />
        </div>
      )}

      <DiscoveryControls
        engine={engine}
        busy={busy}
        onLike={() => void judge(true)}
        onPass={() => void judge(false)}
      />

      <p className="text-faint h-4 text-center text-xs" aria-live="polite">
        {problem ? (
          <span className="text-accent">{problem}</span>
        ) : said?.liked ? (
          <>
            Liked.{" "}
            <button
              type="button"
              onClick={() => void takeBack()}
              disabled={busy}
              className="hover:text-fg underline underline-offset-2"
            >
              Undo
            </button>
          </>
        ) : said ? (
          // There is no RPC to undo a pass, so this does not offer one.
          "Passed. It will not come round again."
        ) : (
          "Next skips. Like and dislike are a verdict."
        )}
      </p>

      {caughtUp && index !== null && index >= deck.length - 1 && <CaughtUp />}

      <audio {...engine.audioProps} />
    </div>
  );
}

function CaughtUp() {
  /*
   * An empty feed is "you have judged everything we have", not an
   * error. `reset_discovery_passes(p_profile_id)` exists and would
   * bring passed songs back; it is not offered yet because bringing
   * back everything somebody has already rejected, with one button and
   * no undo, wants asking about first.
   */
  return (
    <div className="border-line-soft rounded-2xl border border-dashed px-6 py-8 text-center">
      <p className="text-sm font-medium">All caught up.</p>
      <p className="text-muted mt-1 text-sm leading-relaxed">
        You have been through everything on offer. Come back when more music
        lands.
      </p>
    </div>
  );
}

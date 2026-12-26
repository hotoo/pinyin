import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

interface PinyinTableContextValue {
  playingPinyin: string;
  handlePlay: (pinyin: string) => void;
  preload: (pinyin: string) => void;
}

interface PreloadQueue {
  audio: Map<string, Blob | null>;
  pending: string[];
  active: number;
  controller: AbortController;
}

const PinyinTableContext = createContext<PinyinTableContextValue | null>(null);

function createPreloadQueue(): PreloadQueue {
  return { audio: new Map(), pending: [], active: 0, controller: new AbortController() };
}

export function PinyinTableProvider({ children }: { children: React.ReactNode }) {
  const [playingPinyin, setPlayingPinyin] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
  const objectUrl = useRef<string | null>(null);
  const playId = useRef(0);
  const queue = useRef<PreloadQueue | null>(null);

  const preload = useCallback((pinyin: string) => {
    if (!pinyin) return;
    if (!queue.current) queue.current = createPreloadQueue();
    const current = queue.current;
    if (current.audio.has(pinyin)) return;
    current.audio.set(pinyin, null);
    current.pending.push(pinyin);

    const next = () => {
      while (current.active < 4 && current.pending.length > 0 && !current.controller.signal.aborted) {
        const name = current.pending.shift();
        if (!name) continue;
        current.active++;
        fetch(`/audio/${name}.mp3`, { signal: current.controller.signal })
          .then((response) => {
            if (!response.ok) throw new Error(`Failed to preload ${name}`);
            return response.blob();
          })
          .then((blob) => current.audio.set(name, blob))
          .catch(() => current.audio.delete(name))
          .finally(() => {
            current.active--;
            next();
          });
      }
    };
    next();
  }, []);

  const handlePlay = (pinyin: string) => {
    if (!player.current) player.current = new Audio();
    const audio = player.current;
    const id = ++playId.current;
    audio.pause();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    const cached = queue.current?.audio.get(pinyin);
    objectUrl.current = cached ? URL.createObjectURL(cached) : null;
    audio.src = objectUrl.current || `/audio/${pinyin}.mp3`;
    audio.onended = () => setPlayingPinyin("");
    audio.onerror = () => {
      if (playId.current === id) setPlayingPinyin("");
    };
    setPlayingPinyin(pinyin);
    audio.play().catch(() => {
      if (playId.current === id) setPlayingPinyin("");
    });
  };

  useEffect(() => () => {
    playId.current++;
    queue.current?.controller.abort();
    queue.current = null;
    if (player.current) {
      player.current.pause();
      player.current.removeAttribute("src");
      player.current.load();
      player.current = null;
    }
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }, []);

  return (
    <PinyinTableContext.Provider value={{ playingPinyin, handlePlay, preload }}>
      {children}
    </PinyinTableContext.Provider>
  );
}

export function usePinyinTable() {
  const context = useContext(PinyinTableContext);
  if (!context) throw new Error("usePinyinTable requires PinyinTableProvider");
  return context;
}
import React, { createContext, useContext, useEffect, useRef, useState } from "react";

interface PinyinTableContextValue {
  playingPinyin: string;
  loadingPinyin: string;
  handlePlay: (pinyin: string) => void;
}

const PinyinTableContext = createContext<PinyinTableContextValue | null>(null);

export function PinyinTableProvider({ children }: { children: React.ReactNode }) {
  const [playingPinyin, setPlayingPinyin] = useState("");
  const [loadingPinyin, setLoadingPinyin] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
  const playId = useRef(0);

  const handlePlay = (pinyin: string) => {
    if (!pinyin) return;
    if (!player.current) player.current = new Audio();
    const audio = player.current;
    const id = ++playId.current;
    audio.pause();
    audio.src = `/audio/${pinyin}.mp3`;
    const clearPlayback = () => {
      if (playId.current === id) {
        setPlayingPinyin("");
        setLoadingPinyin("");
      }
    };
    audio.onended = clearPlayback;
    audio.onerror = clearPlayback;
    audio.onplaying = () => {
      if (playId.current === id) setLoadingPinyin("");
    };
    audio.onwaiting = () => {
      if (playId.current === id) setLoadingPinyin(pinyin);
    };
    setPlayingPinyin(pinyin);
    setLoadingPinyin(pinyin);
    audio.play().catch(clearPlayback);
  };

  useEffect(() => () => {
    playId.current++;
    if (player.current) {
      player.current.pause();
      player.current.onended = null;
      player.current.onerror = null;
      player.current.onplaying = null;
      player.current.onwaiting = null;
      player.current.removeAttribute("src");
      player.current.load();
      player.current = null;
    }
  }, []);

  return (
    <PinyinTableContext.Provider value={{ playingPinyin, loadingPinyin, handlePlay }}>
      {children}
    </PinyinTableContext.Provider>
  );
}

export function usePinyinTable() {
  const context = useContext(PinyinTableContext);
  if (!context) throw new Error("usePinyinTable requires PinyinTableProvider");
  return context;
}
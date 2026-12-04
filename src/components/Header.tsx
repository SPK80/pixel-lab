/* Шапка: логотип, индикатор автосохранения и быстрые действия. */
import { useEffect, useRef, useState } from "react";
import { editorActions, useEditor } from "../store/editor";
import { cn } from "../lib/cn";
import { Icon } from "./ui/Icon";
import { Button, IconButton } from "./ui/Button";

function Logo() {
  return (
    <div className="flex min-w-0 items-center gap-[11px]">
      <svg
        viewBox="0 0 8 6"
        aria-hidden="true"
        className="anim-beat h-[21px] w-7 flex-none [filter:drop-shadow(0_0_8px_rgba(255,77,157,0.55))] [shape-rendering:crispEdges]"
      >
        <defs>
          <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff4d9d" />
            <stop offset="1" stopColor="#ff8a5c" />
          </linearGradient>
        </defs>
        <g fill="url(#hg)">
          <rect x="1" y="0" width="2" height="1" />
          <rect x="5" y="0" width="2" height="1" />
          <rect x="0" y="1" width="8" height="2" />
          <rect x="1" y="3" width="6" height="1" />
          <rect x="2" y="4" width="4" height="1" />
          <rect x="3" y="5" width="2" height="1" />
        </g>
        <rect x="1" y="1" width="1" height="1" fill="#ffd1e6" />
      </svg>
      <div className="min-w-0">
        <div className="bg-[linear-gradient(90deg,var(--color-mag),var(--color-amber)_48%,var(--color-cyan))] bg-clip-text font-px text-[10px] tracking-[1px] whitespace-nowrap text-transparent sm:text-xs">
          PIXEL LAB
        </div>
        <div className="mt-[3px] hidden text-[11px] whitespace-nowrap text-dim sm:block">
          пиксельная рисовалка
        </div>
      </div>
    </div>
  );
}

export function Header() {
  const sound = useEditor((s) => s.sound);
  const saveStatus = useEditor((s) => s.saveStatus);
  const savedAt = useEditor((s) => s.savedAt);
  const [flash, setFlash] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    if (!savedAt) return;
    setFlash(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlash(false), 900);
    return () => clearTimeout(timer.current);
  }, [savedAt]);

  const saved = saveStatus === "saved";

  return (
    <header className="anim-drop sticky top-0 z-40 flex h-[58px] flex-none items-center gap-3.5 border-b border-line bg-bg0/80 px-4 backdrop-blur-[10px] min-[921px]:static min-[921px]:z-auto">
      <Logo />

      <div
        className={cn(
          "ml-1.5 flex items-center gap-[7px] text-[11.5px] text-dim transition-colors",
          flash && "text-ok",
        )}
        aria-live="polite"
        title={
          saved
            ? "Последнее сохранение прошло успешно"
            : "Автосохранение включено"
        }
      >
        <i
          className={cn(
            "h-2 w-2 flex-none bg-dim transition-all",
            flash && "bg-ok shadow-[0_0_10px_var(--color-ok)]",
          )}
        />
        <span className="hidden sm:inline">
          {saved ? "Сохранено" : "Автосохранение"}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <IconButton
          label={
            sound
              ? "Звук: вкл (клик — выключить)"
              : "Звук: выкл (клик — включить)"
          }
          icon={sound ? "snd" : "mute"}
          active={sound}
          onClick={() => editorActions.setSound(!sound)}
        />
        <IconButton
          label="Горячие клавиши (?)"
          icon="help"
          onClick={() => editorActions.openHelp()}
        />
        <Button
          variant="primary"
          onClick={() => editorActions.exportPNG()}
          title="Скачать PNG (Ctrl+S)"
        >
          <Icon name="down" size={16} />
          <span className="hidden sm:inline">Скачать PNG</span>
        </Button>
      </div>
    </header>
  );
}

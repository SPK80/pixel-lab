/* Секция анимации: кадры, воспроизведение, FPS и призрак кадра. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { config } from "../core/config";
import { frames } from "../core/frames";
import { audio, toast } from "../core/feedback";
import { sheet } from "../core/sheet";
import { editorActions, useEditor } from "../store/editor";
import { cn } from "../lib/cn";
import { Button, IconButton } from "./ui/Button";
import { FieldLabel } from "./ui/FieldLabel";
import { Panel } from "./ui/Panel";
import { Readout } from "./ui/Readout";
import { Slider } from "./ui/Slider";
import { Stepper } from "./ui/Stepper";
import { Toggle } from "./ui/Toggle";

const MAX = config.MAX_FRAMES;

interface ThumbProps {
  index: number;
  w: number;
  h: number;
  version: string;
  active: boolean;
  onSelect: () => void;
}

function FrameThumb({ index, w, h, version, active, onSelect }: ThumbProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    frames.registerThumb(index, cv);
    return () => frames.unregisterThumb(index, cv);
    // version перерисовывает миниатюру при выборе/добавлении кадров
  }, [index, version, w, h]);

  return (
    <button
      type="button"
      onClick={onSelect}
      title={`Кадр ${index + 1}`}
      aria-label={`Кадр ${index + 1}`}
      aria-pressed={active}
      className={cn(
        "relative h-[42px] w-[42px] flex-none border p-0.5 transition duration-100",
        "shadow-[0_2px_0_var(--color-shadow)] hover:-translate-y-px hover:border-cyan",
        active
          ? "border-mag shadow-[0_0_0_1px_var(--color-mag),0_0_12px_rgba(255,77,157,0.35)]"
          : "border-line2",
      )}
      style={{
        background:
          "repeating-conic-gradient(var(--color-chk1) 0% 25%, var(--color-chk2) 0% 50%) 0 0 / 12px 12px",
      }}
    >
      <canvas
        ref={ref}
        width={w}
        height={h}
        className="pixelated block h-full w-full object-contain"
      />
      <span
        className={cn(
          "pointer-events-none absolute bottom-px left-px bg-bg0/80 px-0.5 py-px font-px text-[7px]",
          active ? "text-mag" : "text-ink",
        )}
      >
        {index + 1}
      </span>
    </button>
  );
}

export function FramesPanel() {
  const frameIndex = useEditor((s) => s.frameIndex);
  const framesCount = useEditor((s) => s.framesCount);
  const playing = useEditor((s) => s.playing);
  const fps = useEditor((s) => s.fps);
  const onion = useEditor((s) => s.onion);
  const w = useEditor((s) => s.w);
  const h = useEditor((s) => s.h);
  const version = `${framesCount}:${frameIndex}:${w}x${h}`;
  const [tweenCount, setTweenCount] = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);
  const maxTween = Math.max(1, Math.min(MAX - 1, MAX - framesCount));
  const canTween = framesCount >= 2 && framesCount + tweenCount <= MAX;

  useEffect(() => {
    setTweenCount((n) => Math.min(n, maxTween));
  }, [maxTween]);

  const loadFile = async (file?: File): Promise<void> => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Нужен PNG или другой файл изображения", "warn");
      audio.err();
      return;
    }
    try {
      const image = await sheet.readImageFile(file);
      editorActions.addFrameFromImage(image);
    } catch {
      toast("Не удалось прочитать изображение", "danger");
      audio.err();
    }
  };

  return (
    <Panel title="АНИМАЦИЯ" accent="var(--color-violet)" index={3}>
      <div className="flex items-start gap-[7px]">
        <div
          className="flex max-h-[104px] min-w-0 flex-1 flex-wrap gap-1.5 overflow-y-auto p-px"
          role="group"
          aria-label="Кадры анимации"
        >
          {Array.from({ length: framesCount }, (_, i) => (
            <FrameThumb
              key={i}
              index={i}
              w={w}
              h={h}
              version={version}
              active={i === frameIndex}
              onSelect={() => editorActions.selectFrame(i)}
            />
          ))}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void loadFile(file);
        }}
      />

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <IconButton
          label="Предыдущий кадр (,)"
          size="sm"
          icon="chevL"
          onClick={() => editorActions.stepFrame(-1)}
        />
        <IconButton
          label={playing ? "Пауза (P)" : "Играть (P)"}
          size="sm"
          icon={playing ? "pause" : "play"}
          active={playing}
          onClick={() => editorActions.togglePlay()}
        />
        <IconButton
          label="Следующий кадр (.)"
          size="sm"
          icon="chevR"
          onClick={() => editorActions.stepFrame(1)}
        />
        <IconButton
          label="Добавить кадр (N)"
          size="sm"
          icon="plus"
          disabled={framesCount >= MAX}
          onClick={() => editorActions.addFrame(false)}
        />
        <IconButton
          label="Добавить кадр из файла (PNG)"
          size="sm"
          icon="upload"
          disabled={framesCount >= MAX}
          onClick={() => fileRef.current?.click()}
        />
        <IconButton
          label="Удалить кадр"
          size="sm"
          icon="trash"
          disabled={framesCount <= 1}
          onClick={() => editorActions.removeFrame()}
        />
        <IconButton
          label="Дублировать кадр (Shift+N)"
          size="sm"
          icon="copy"
          disabled={framesCount >= MAX}
          onClick={() => editorActions.addFrame(true)}
        />
        <Readout align="left">
          {frameIndex + 1}/{framesCount}
        </Readout>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <Slider
          label="Кадров в секунду"
          value={fps}
          min={1}
          max={24}
          onChange={(v) => editorActions.setFps(v)}
          onCommit={() => audio.toggle()}
        />
        <Readout>{fps} fps</Readout>
      </div>

      <Toggle
        label="Призрак кадра"
        checked={onion}
        onChange={() => editorActions.toggle("onion")}
      />

      <div className="mt-2.5 border-t border-line pt-2.5">
        <FieldLabel className="mb-[7px]">Промежуточные кадры</FieldLabel>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Stepper
              label="Количество промежуточных кадров"
              value={tweenCount}
              min={1}
              max={maxTween}
              onChange={setTweenCount}
            />
          </div>
          <Button
            variant="violet"
            icon="tween"
            iconSize={14}
            className="h-[30px] shrink-0 px-2 py-0 text-[11px]"
            disabled={!canTween}
            onClick={() => editorActions.interpolateFrames(tweenCount)}
            title="Создать промежуточные кадры между текущим и следующим"
          >
            Создать
          </Button>
        </div>
        <p className="mt-1.5 text-[10px] leading-[1.45] text-dim">
          Между текущим и следующим кадром.
        </p>
      </div>
    </Panel>
  );
}

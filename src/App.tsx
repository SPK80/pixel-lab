/* Корневой компонент: каркас, панели и глобальные подписки. */
import { useEffect } from 'react';
import { editorState } from './core/state';
import { toast } from './core/feedback';
import { useAutosave } from './hooks/useAutosave';
import { useHotkeys } from './hooks/useHotkeys';
import { Header } from './components/Header';
import { ToolRail } from './components/ToolRail';
import { CanvasStage } from './components/CanvasStage';
import { ColorPanel } from './components/ColorPanel';
import { PalettePanel } from './components/PalettePanel';
import { PreviewPanel } from './components/PreviewPanel';
import { FramesPanel } from './components/FramesPanel';
import { BrushPanel } from './components/BrushPanel';
import { CanvasPanel } from './components/CanvasPanel';
import { SheetPanel } from './components/SheetPanel';
import { ExportPanel } from './components/ExportPanel';
import { StatusBar } from './components/StatusBar';
import { Toasts } from './components/Toasts';
import { HelpDialog } from './components/HelpDialog';
import { SheetDialog } from './components/SheetDialog';

interface AppProps {
  restored: boolean;
}

export function App({ restored }: AppProps) {
  useHotkeys();
  useAutosave();

  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        if (restored) {
          toast(
            editorState.frames.length > 1
              ? 'Рисунок и кадры восстановлены из автосохранения'
              : 'Рисунок восстановлен из автосохранения',
            'info'
          );
        } else {
          toast('Нарисуйте что-нибудь! N — новый кадр, «?» в шапке — все клавиши', 'info');
        }
      },
      restored ? 600 : 900
    );
    return () => clearTimeout(timer);
  }, [restored]);

  return (
    <div className="relative z-[1] flex min-h-dvh flex-col select-none min-[921px]:grid min-[921px]:h-dvh min-[921px]:min-h-0 min-[921px]:grid-rows-[auto_1fr_auto]">
      <Header />

      <main className="flex min-h-0 flex-col min-[921px]:grid min-[921px]:grid-cols-[auto_1fr_280px] min-[1151px]:grid-cols-[auto_1fr_306px]">
        <ToolRail />
        <CanvasStage />

        <aside className="grid grid-cols-[repeat(auto-fit,minmax(255px,1fr))] items-start gap-[13px] overflow-visible border-t border-line bg-bg1/72 p-[13px] backdrop-blur-[8px] min-[921px]:flex min-[921px]:flex-col min-[921px]:items-stretch min-[921px]:overflow-x-hidden min-[921px]:overflow-y-auto min-[921px]:border-t-0 min-[921px]:border-l">
          <ColorPanel />
          <PalettePanel />
          <PreviewPanel />
          <FramesPanel />
          <BrushPanel />
          <CanvasPanel />
          <ExportPanel />
          <SheetPanel />
        </aside>
      </main>

      <StatusBar />
      <Toasts />
      <HelpDialog />
      <SheetDialog />
    </div>
  );
}

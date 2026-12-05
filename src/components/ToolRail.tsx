/* Рельса инструментов: выбор кисти/фигуры. */
import { config } from '../core/config';
import { editorActions, useEditor } from '../store/editor';
import { ToolButton } from './ToolButton';

export function ToolRail() {
  const tool = useEditor((s) => s.tool);

  return (
    <nav
      className="sticky top-[58px] z-30 flex flex-row items-center gap-[7px] overflow-x-auto overflow-y-hidden border-b border-line bg-bg1/72 px-2.5 py-2 backdrop-blur-[8px] min-[921px]:static min-[921px]:flex-col min-[921px]:items-center min-[921px]:overflow-x-visible min-[921px]:overflow-y-auto min-[921px]:border-r min-[921px]:border-b-0 min-[921px]:px-2 min-[921px]:py-3"
      aria-label="Инструменты"
    >
      {config.TOOLS.map((item, i) => (
        <div key={item.id} className="contents">
          {i === 5 && (
            <hr className="my-[3px] h-px w-8 flex-none border-0 border-t border-line2 max-[920px]:h-7 max-[920px]:w-px max-[920px]:border-t-0 max-[920px]:border-l" />
          )}
          <ToolButton
            tool={item}
            active={tool === item.id}
            onSelect={(id) => editorActions.setTool(id, true)}
            animationDelay={`${i * 45 + 100}ms`}
          />
        </div>
      ))}
    </nav>
  );
}

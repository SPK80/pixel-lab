/* Рейл инструментов: физические горячие клавиши и подсказки. */
import { config } from '../core/config';
import { editorActions, useEditor } from '../store/editor';
import { cn } from '../lib/cn';
import { Icon } from './ui/Icon';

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
          <button
            type="button"
            onClick={() => editorActions.setTool(item.id, true)}
            title={`${item.name} (${item.key})`}
            aria-label={item.name}
            aria-pressed={tool === item.id}
            className={cn(
              'anim-pop relative flex h-[46px] w-[46px] flex-none items-center justify-center border transition duration-[130ms]',
              'hover:border-line2 hover:bg-surface2 hover:text-ink hover:shadow-[0_3px_0_var(--color-shadow)]',
              tool === item.id
                ? 'border-cyan/55 bg-[linear-gradient(160deg,rgba(82,229,255,0.15),rgba(123,92,255,0.12))] text-cyan shadow-[0_3px_0_var(--color-shadow),0_0_14px_rgba(82,229,255,0.2)]'
                : 'border-transparent text-muted'
            )}
            style={{ animationDelay: `${i * 45 + 100}ms` }}
          >
            <Icon name={item.id} size={22} />
            <span
              className={cn(
                'pointer-events-none absolute right-[3px] bottom-[2px] font-px text-[7px]',
                tool === item.id ? 'text-cyan' : 'text-dim'
              )}
            >
              {item.key}
            </span>
          </button>
        </div>
      ))}
    </nav>
  );
}

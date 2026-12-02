/* Точка входа: восстановление состояния, стартовый спрайт и монтаж React. */
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { storage } from './core/storage';
import { seedInvader } from './core/seed';
import { frames } from './core/frames';
import { subscribeUI } from './core/ui-signal';
import { syncEditor } from './store/editor';
import { App } from './App';

const restored = storage.load();
if (!restored) seedInvader();
frames.ensure();

/* ядро уведомляет React-слой об изменениях, не импортируя его */
subscribeUI(syncEditor);
syncEditor();

const host = document.getElementById('root');
if (!host) throw new Error('Не найден #root');

createRoot(host).render(<App restored={restored} />);

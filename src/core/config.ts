/* Данные: палитры, инструменты, ключ автосохранения. */
import type { Palette, PaletteId, Tool } from './types';

export interface AppConfig {
  LSKEY: string;
  MAX_FRAMES: number;
  FRAME_KEYS: { add: string; play: string; prev: string; next: string };
  PALETTES: Record<PaletteId, Palette>;
  TOOLS: Tool[];
}

export const config: AppConfig = {
  LSKEY: 'pixel-lab-v1',
  MAX_FRAMES: 32,
  FRAME_KEYS: { add: 'KeyN', play: 'KeyP', prev: 'Comma', next: 'Period' },

  PALETTES: {
    sweetie: {
      name: 'Sweetie 16',
      colors: [
        '#1a1c2c', '#5d275d', '#b13e53', '#ef7d57',
        '#ffcd75', '#a7f070', '#38b764', '#257179',
        '#29366f', '#3b5dc9', '#41a6f6', '#73eff7',
        '#f4f4f4', '#94b0c2', '#566c86', '#333c57'
      ]
    },
    pico8: {
      name: 'PICO-8',
      colors: [
        '#000000', '#1d2b53', '#7e2553', '#008751',
        '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8',
        '#ff004d', '#ffa300', '#ffec27', '#00e436',
        '#29adff', '#83769c', '#ff77a8', '#ffccaa'
      ]
    },
    gameboy: {
      name: 'Game Boy',
      colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f']
    },
    neon: {
      name: 'Neon Byte',
      colors: [
        '#1a1c2c', '#ff4d9d', '#ff8a5c', '#ffcd75',
        '#a7f070', '#52e5ff', '#3b5dc9', '#f4f4f4'
      ]
    }
  },

  TOOLS: [
    {
      id: 'pencil', code: 'KeyB', key: 'B', name: 'Карандаш',
      hint: 'ЛКМ — рисовать · ПКМ — вторичный цвет · Alt+клик — пипетка'
    },
    {
      id: 'eraser', code: 'KeyE', key: 'E', name: 'Ластик',
      hint: 'ЛКМ / ПКМ — стирать пиксели до прозрачности'
    },
    {
      id: 'spray', code: 'KeyS', key: 'S', name: 'Спрей',
      hint: 'Дизеринг-шум · размер кисти задаёт радиус разброса'
    },
    {
      id: 'fill', code: 'KeyG', key: 'G', name: 'Заливка',
      hint: 'Клик — залить область · ПКМ — вторичным цветом'
    },
    {
      id: 'picker', code: 'KeyI', key: 'I', name: 'Пипетка',
      hint: 'Клик — взять цвет с холста · ПКМ — во вторичный'
    },
    {
      id: 'select', code: 'KeyV', key: 'V', name: 'Выделение',
      hint: 'Тяните — рамка · внутри — перенос · Enter / клик вне — применить · Esc — отменить · Alt — копия'
    },
    {
      id: 'wand', code: 'KeyW', key: 'W', name: 'Объект',
      hint: 'Клик — выделить фигуру · внутри — перенос · Shift — добавить · Alt / ПКМ — вычесть'
    },
    {
      id: 'line', code: 'KeyL', key: 'L', name: 'Линия',
      hint: 'Тяните — живое превью · отпустите — применить'
    },
    {
      id: 'rect', code: 'KeyR', key: 'R', name: 'Прямоугольник',
      hint: 'Тяните — превью · тумблер «Заливка фигур» — внутрь'
    },
    {
      id: 'ellipse', code: 'KeyO', key: 'O', name: 'Эллипс',
      hint: 'Тяните — превью · тумблер «Заливка фигур» — внутрь'
    }
  ]
};

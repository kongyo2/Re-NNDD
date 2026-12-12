// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';

import { bindShortcuts, type PlayerActions } from './shortcuts';

function actions(): PlayerActions & { calls: string[] } {
  const calls: string[] = [];
  const rec = (name: string) => () => {
    calls.push(name);
  };
  return {
    calls,
    togglePlay: rec('togglePlay'),
    seekDelta: (d) => calls.push(`seek:${d}`),
    jumpToFraction: (f) => calls.push(`jump:${f}`),
    toggleComments: rec('toggleComments'),
    toggleFullscreen: rec('toggleFullscreen'),
    toggleMute: rec('toggleMute'),
    setAbIn: rec('setAbIn'),
    setAbOut: rec('setAbOut'),
    toggleAbLoop: rec('toggleAbLoop'),
    volumeDelta: (d) => calls.push(`volume:${d}`),
    frameStep: (f) => calls.push(`frame:${f}`),
  };
}

function press(target: HTMLElement, key: string) {
  const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  target.dispatchEvent(ev);
  return ev;
}

describe('bindShortcuts', () => {
  let unbind: (() => void) | null = null;
  afterEach(() => {
    unbind?.();
    unbind = null;
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  test('シークバーや音量のスライダーにフォーカスがあってもショートカットが効く', () => {
    const a = actions();
    unbind = bindShortcuts(window, a);
    const range = document.createElement('input');
    range.type = 'range';
    document.body.appendChild(range);
    const ev = press(range, ' ');
    press(range, 'f');
    press(range, 'ArrowRight');
    expect(a.calls).toEqual(['togglePlay', 'toggleFullscreen', 'seek:5']);
    expect(ev.defaultPrevented).toBe(true);
  });

  test('ボタンやチェックボックスにフォーカスがあっても効く', () => {
    const a = actions();
    unbind = bindShortcuts(window, a);
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    document.body.appendChild(cb);
    press(cb, 'c');
    expect(a.calls).toEqual(['toggleComments']);
  });

  test('文字入力欄・テキストエリア・セレクトでは効かない', () => {
    const a = actions();
    unbind = bindShortcuts(window, a);
    const text = document.createElement('input');
    text.type = 'text';
    const area = document.createElement('textarea');
    const select = document.createElement('select');
    document.body.append(text, area, select);
    press(text, ' ');
    press(area, 'f');
    press(select, 'ArrowDown');
    expect(a.calls).toEqual([]);
  });
});

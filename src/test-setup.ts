import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => cleanup());

// The canvas graph needs ResizeObserver, which jsdom does not have.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// The canvas graph draws on a 2D context, which jsdom does not provide: any call is accepted and ignored.
const noop = () => undefined;
const context2d = new Proxy({} as Record<string, unknown>, {
  get: (target, key: string) => (key in target ? target[key] : key === 'measureText' ? () => ({ width: 10 }) : noop),
  set: (target, key: string, value) => { target[key] = value; return true; },
});
HTMLCanvasElement.prototype.getContext = (() => context2d) as unknown as typeof HTMLCanvasElement.prototype.getContext;

import '@testing-library/jest-dom';

// jsdom 兼容 ResizeObserver（供 Recharts ResponsiveContainer 使用）
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverStub;
}

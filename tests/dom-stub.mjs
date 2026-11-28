// Minimal DOM/external stubs for executing three.js scene code under `node --test`.
// Only the handful of browser APIs the 3D modules touch are provided.
const style = { getPropertyValue: (name) => (name === '--ink' ? '#e7ece8' : '') };

globalThis.window = globalThis.window ?? {
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  devicePixelRatio: 1,
};
globalThis.document = globalThis.document ?? {
  documentElement: { getAttribute: () => 'dark' },
  querySelector: () => null,
  createElement: () => ({ getContext: () => null }),
};
globalThis.getComputedStyle = () => style;

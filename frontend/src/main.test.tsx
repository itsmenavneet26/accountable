import { vi } from 'vitest';

const { render, createRoot } = vi.hoisted(() => {
  const render = vi.fn();
  return { render, createRoot: vi.fn<(element: Element) => { render: typeof render }>(() => ({ render })) };
});
vi.mock('react-dom/client', () => ({ createRoot }));
vi.mock('./App', () => ({ App: () => null }));

beforeEach(() => {
  vi.resetModules();
  render.mockClear();
  createRoot.mockClear();
});

test('renders the app into the #root element', async () => {
  document.body.innerHTML = '<div id="root"></div>';
  await import('./main');
  expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
  expect(render).toHaveBeenCalledOnce();
});

test('stops with a clear error when the page has no #root element', async () => {
  document.body.innerHTML = '';
  await expect(import('./main')).rejects.toThrow('The page has no #root element to render the app into.');
});

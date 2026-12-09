import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { App } from './App';

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const lists = ['/api/organizations', '/api/contacts', '/api/deals'];
      if (lists.includes(url)) return new Response('[]', { status: 200 });
      return new Response(JSON.stringify({ detail: 'Not here' }), { status: 404 });
    }),
  );
});

test('the sidebar opens each section, and an unknown address says the page was not found', async () => {
  render(<App />);
  for (const section of ['Organizations', 'Contacts', 'Deals']) {
    await userEvent.click(screen.getByRole('link', { name: section }));
    expect(await screen.findByRole('heading', { name: section })).toBeInTheDocument();
  }

  window.history.pushState({}, '', '/no-such-page');
  window.dispatchEvent(new PopStateEvent('popstate'));
  expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
});

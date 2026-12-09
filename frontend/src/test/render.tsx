import * as Tooltip from '@radix-ui/react-tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';

/** Renders with the app's providers. `responses` answers fetch calls by path. */
export function renderApp(ui: ReactElement, responses: Record<string, unknown> = {}) {
  const fetchMock = vi.fn(async (url: string) => {
    const path = url.replace(/^\/api/, '');
    if (!(path in responses)) return new Response(JSON.stringify({ detail: `No mock for ${path}` }), { status: 404 });
    return new Response(JSON.stringify(responses[path]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const result = render(
    <QueryClientProvider client={client}>
      <Tooltip.Provider>
        <MemoryRouter>{ui}</MemoryRouter>
      </Tooltip.Provider>
    </QueryClientProvider>,
  );
  return { ...result, fetchMock };
}

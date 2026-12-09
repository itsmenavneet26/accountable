import { QueryClient, QueryClientProvider, type UseQueryResult } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { MouseEvent, ReactNode } from 'react';
import { toast } from 'sonner';
import { STAGES, type StageKey } from '../lib/stages';
import {
  useChange,
  useChangeStage,
  useClock,
  useContact,
  useContacts,
  useDashboard,
  useDeal,
  useDeals,
  useDelete,
  useDeleteActivity,
  useDeleteImpact,
  useMarkDone,
  useMoveDeal,
  useOrganization,
  useOrganizations,
  usePipeline,
} from './hooks';
import type { Board, Deal, Entry } from './types';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

interface Call {
  method: string;
  path: string;
  body: unknown;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Answers fetch with `reply` and records every call. */
function mockFetch(reply: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const call = {
      method: init?.method ?? 'GET',
      path: String(input).replace(/^\/api/, ''),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    };
    calls.push(call);
    return reply(call);
  });
  return calls;
}

/** A reply the test sends when it chooses. */
function deferred() {
  let send: (response: Response) => void = () => {};
  const promise = new Promise<Response>((resolve) => {
    send = resolve;
  });
  return { promise, send };
}

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

/** Puts data in the cache for each key, so we can see which ones a change marks stale. */
function seed(client: QueryClient, keys: unknown[][]) {
  for (const key of keys) client.setQueryData(key, { seeded: true });
}
const stale = (client: QueryClient, key: unknown[]) => client.getQueryState(key)?.isInvalidated;

const deal = (id: number, stage: StageKey, value = 1000): Deal => ({
  id,
  name: `Deal ${id}`,
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage,
  value,
  probability: 10,
  expected: value / 10,
  close_date: null,
  late: false,
  position: 0,
});

function board(placement: Partial<Record<StageKey, number[]>>): Board {
  return {
    columns: STAGES.map((s) => {
      const deals = (placement[s.key] ?? []).map((id, position) => ({ ...deal(id, s.key), position }));
      return { stage: s.key, name: s.name, count: deals.length, total: 0, expected: 0, deals };
    }),
    open_total: 0,
    open_expected: 0,
  };
}
const entry = (id: number): Entry => ({
  id,
  kind: 'call',
  description: 'Call back',
  occurred_at: '2026-01-05',
  contact_id: null,
  contact_name: null,
  deal_id: null,
  deal_name: null,
  from_stage: null,
  to_stage: null,
  follow_up_date: '2026-01-10',
  follow_up_done: false,
  follow_up_state: 'today',
  follow_up_days: 0,
});
const ids = (b: Board | undefined, s: StageKey) => b?.columns.find((c) => c.stage === s)?.deals.map((d) => d.id);

beforeEach(() => {
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe('queries', () => {
  const queries: [string, () => UseQueryResult<unknown>, string][] = [
    ['organizations', () => useOrganizations(), '/organizations'],
    ['contacts', () => useContacts(), '/contacts'],
    ['deals', () => useDeals(), '/deals'],
    ['pipeline', () => usePipeline(), '/pipeline'],
    ['dashboard', () => useDashboard(), '/dashboard'],
    ['clock', () => useClock(), '/clock'],
    ['one organization', () => useOrganization(3), '/organizations/3'],
    ['one contact', () => useContact(4), '/contacts/4'],
    ['one deal', () => useDeal(5), '/deals/5'],
    ['a delete impact', () => useDeleteImpact('deals', 6), '/deals/6/delete-impact'],
  ];
  test.each(queries)('%s are fetched from the server', async (_name, hook, path) => {
    const calls = mockFetch((call) => json({ from: call.path }));
    const { wrapper } = setup();
    const { result } = renderHook(hook, { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ from: path });
    expect(calls).toEqual([{ method: 'GET', path, body: undefined }]);
  });

  test('a server error is shown as the query error', async () => {
    mockFetch(() => json({ detail: 'Deal not found.' }, 404));
    const { wrapper } = setup();
    const { result } = renderHook(() => useDeal(99), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Deal not found.');
  });

  test('no delete impact is fetched until there is a record to delete', () => {
    const calls = mockFetch(() => json({}));
    const { wrapper } = setup();
    const { result } = renderHook(() => useDeleteImpact('contacts', null), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(calls).toEqual([]);
  });
});

describe('changes', () => {
  test('a change marks every query stale except the clock, then confirms with a toast', async () => {
    mockFetch(() => json({ ok: true }));
    const { client, wrapper } = setup();
    seed(client, [['deals'], ['contacts', 2], ['dashboard'], ['clock']]);
    const { result } = renderHook(() => useChange(() => Promise.resolve('done'), 'Saved'), { wrapper });
    await act(() => result.current.mutateAsync(undefined));
    expect(stale(client, ['deals'])).toBe(true);
    expect(stale(client, ['contacts', 2])).toBe(true);
    expect(stale(client, ['dashboard'])).toBe(true);
    expect(stale(client, ['clock'])).toBe(false);
    expect(toast.success).toHaveBeenCalledWith('Saved');
  });

  test('the confirmation can be worked out from the result and the input', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(
      () =>
        useChange(
          (n: number) => Promise.resolve(n * 2),
          (doubled, n) => `${n} became ${doubled}`,
        ),
      { wrapper },
    );
    await act(() => result.current.mutateAsync(4));
    expect(toast.success).toHaveBeenCalledWith('4 became 8');
  });

  test('a change without a confirmation shows no toast', async () => {
    const { client, wrapper } = setup();
    seed(client, [['deals']]);
    const { result } = renderHook(() => useChange(() => Promise.resolve()), { wrapper });
    await act(() => result.current.mutateAsync(undefined));
    expect(stale(client, ['deals'])).toBe(true);
    expect(toast.success).not.toHaveBeenCalled();
  });

  test('a failed change shows its message and refreshes nothing', async () => {
    mockFetch(() => json({ detail: 'That email is already in use.' }, 409));
    const { client, wrapper } = setup();
    seed(client, [['contacts']]);
    const { result } = renderHook(() => useMarkDone(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(entry(1)).catch(() => {});
    });
    expect(toast.error).toHaveBeenCalledWith('That email is already in use.');
    expect(toast.success).not.toHaveBeenCalled();
    expect(stale(client, ['contacts'])).toBe(false);
  });

  test("deleting a record refreshes everything but that record's own queries", async () => {
    const calls = mockFetch(() => new Response(null, { status: 204 }));
    const { client, wrapper } = setup();
    seed(client, [['deals'], ['deals', 5], ['deals', 5, 'delete-impact'], ['deals', 6], ['contacts', 5]]);
    const { result } = renderHook(() => useDelete('deals', 'Deal'), { wrapper });
    await act(() => result.current.mutateAsync(5));
    expect(calls).toEqual([{ method: 'DELETE', path: '/deals/5', body: undefined }]);
    expect(stale(client, ['deals', 5])).toBe(false);
    expect(stale(client, ['deals', 5, 'delete-impact'])).toBe(false);
    expect(stale(client, ['deals'])).toBe(true);
    expect(stale(client, ['deals', 6])).toBe(true);
    expect(stale(client, ['contacts', 5])).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Deal deleted');
  });

  test('marking a follow-up done saves it and confirms', async () => {
    const calls = mockFetch(() => json({ id: 8, follow_up_done: true }));
    const { wrapper } = setup();
    const { result } = renderHook(() => useMarkDone(), { wrapper });
    await act(() => result.current.mutateAsync(entry(8)));
    expect(calls).toEqual([{ method: 'PATCH', path: '/activities/8', body: { follow_up_done: true } }]);
    expect(toast.success).toHaveBeenCalledWith('Follow-up marked done');
  });

  test('deleting an activity removes it and confirms', async () => {
    const calls = mockFetch(() => new Response(null, { status: 204 }));
    const { wrapper } = setup();
    const { result } = renderHook(() => useDeleteActivity(), { wrapper });
    await act(() => result.current.mutateAsync(9));
    expect(calls).toEqual([{ method: 'DELETE', path: '/activities/9', body: undefined }]);
    expect(toast.success).toHaveBeenCalledWith('Activity deleted');
  });

  test("changing a deal's stage saves it and names the new stage", async () => {
    const calls = mockFetch(() => json(deal(3, 'proposal')));
    const { wrapper } = setup();
    const { result } = renderHook(() => useChangeStage(), { wrapper });
    await act(() => result.current.mutateAsync({ id: 3, to: 'proposal' }));
    expect(calls).toEqual([{ method: 'PATCH', path: '/deals/3', body: { stage: 'proposal' } }]);
    expect(toast.success).toHaveBeenCalledWith('Deal moved to Proposal');
  });
});

describe('moving a deal on the pipeline', () => {
  test('the board changes at once, then the server board replaces it and other screens refresh', async () => {
    const reply = deferred();
    const calls = mockFetch(() => reply.promise);
    const { client, wrapper } = setup();
    client.setQueryData(['pipeline'], board({ new: [1, 2], proposal: [3] }));
    seed(client, [['deals'], ['clock']]);
    const { result } = renderHook(() => useMoveDeal(), { wrapper });

    act(() => result.current.mutate({ id: 1, to: 'proposal', index: 0, changedStage: true }));
    await waitFor(() => expect(ids(client.getQueryData(['pipeline']), 'proposal')).toEqual([1, 3]));
    expect(ids(client.getQueryData(['pipeline']), 'new')).toEqual([2]);
    expect(calls).toEqual([{ method: 'POST', path: '/deals/1/move', body: { stage: 'proposal', index: 0 } }]);

    await act(async () => reply.send(json(board({ new: [2], proposal: [3, 1] }))));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(ids(client.getQueryData(['pipeline']), 'proposal')).toEqual([3, 1]);
    expect(stale(client, ['pipeline'])).toBe(false);
    expect(stale(client, ['deals'])).toBe(true);
    expect(stale(client, ['clock'])).toBe(false);
    expect(toast.success).toHaveBeenCalledWith('Deal moved to Proposal');
  });

  test('reordering within a column shows no toast', async () => {
    mockFetch(() => json(board({ new: [2, 1] })));
    const { client, wrapper } = setup();
    client.setQueryData(['pipeline'], board({ new: [1, 2] }));
    const { result } = renderHook(() => useMoveDeal(), { wrapper });
    await act(() => result.current.mutateAsync({ id: 1, to: 'new', index: 1, changedStage: false }));
    expect(ids(client.getQueryData(['pipeline']), 'new')).toEqual([2, 1]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  test('a move before the board has loaded still saves and uses the server board', async () => {
    mockFetch(() => json(board({ won: [1] })));
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useMoveDeal(), { wrapper });
    await act(() => result.current.mutateAsync({ id: 1, to: 'won', index: 0, changedStage: true }));
    expect(ids(client.getQueryData(['pipeline']), 'won')).toEqual([1]);
  });

  test('a failed move puts the board back and offers to try again', async () => {
    let attempts = 0;
    const calls = mockFetch(() => {
      attempts += 1;
      return attempts === 1 ? json({ detail: 'That deal was deleted.' }, 404) : json(board({ new: [2], won: [1] }));
    });
    const { client, wrapper } = setup();
    client.setQueryData(['pipeline'], board({ new: [1, 2] }));
    const { result } = renderHook(() => useMoveDeal(), { wrapper });

    act(() => result.current.mutate({ id: 1, to: 'won', index: 0, changedStage: true }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(ids(client.getQueryData(['pipeline']), 'new')).toEqual([1, 2]);
    expect(ids(client.getQueryData(['pipeline']), 'won')).toEqual([]);
    const [message, options] = vi.mocked(toast.error).mock.calls[0];
    expect(message).toBe("The deal couldn't be moved. That deal was deleted.");
    expect(options?.action).toMatchObject({ label: 'Try again' });

    const action = options?.action;
    if (!action || typeof action !== 'object' || !('onClick' in action)) throw new Error('no Try again action');
    act(() => action.onClick({} as MouseEvent<HTMLButtonElement>));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toEqual(calls[0]);
    await waitFor(() => expect(ids(client.getQueryData(['pipeline']), 'won')).toEqual([1]));
  });

  test('overlapping moves keep the local board, then fetch the whole board once they have all settled', async () => {
    const first = deferred();
    const second = deferred();
    const latest = board({ qualified: [2], proposal: [1] });
    const calls = mockFetch((call) => {
      if (call.path === '/deals/1/move') return first.promise;
      if (call.path === '/deals/2/move') return second.promise;
      return json(latest);
    });
    const { client, wrapper } = setup();
    client.setQueryData(['pipeline'], board({ new: [1, 2] }));
    const { result } = renderHook(() => useMoveDeal(), { wrapper });

    act(() => result.current.mutate({ id: 1, to: 'proposal', index: 0, changedStage: true }));
    act(() => result.current.mutate({ id: 2, to: 'qualified', index: 0, changedStage: true }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(ids(client.getQueryData(['pipeline']), 'proposal')).toEqual([1]);
    expect(ids(client.getQueryData(['pipeline']), 'qualified')).toEqual([2]);

    // The first reply only knows about the first move, so it must not replace the board.
    await act(async () => first.send(json(board({ new: [2], proposal: [1] }))));
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(ids(client.getQueryData(['pipeline']), 'qualified')).toEqual([2]);

    // The second fails: no rollback, because that would undo the first move too.
    await act(async () => second.send(json({ detail: 'Busy.' }, 500)));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(ids(client.getQueryData(['pipeline']), 'qualified')).toEqual([2]);
    expect(stale(client, ['pipeline'])).toBe(true);
  });
});

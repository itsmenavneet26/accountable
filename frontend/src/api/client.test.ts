import { ApiError, api } from './client';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.restoreAllMocks());

test('a successful call returns the parsed body and sends JSON when there is a body', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ id: 7 }));
  await expect(api<{ id: number }>('POST', '/deals', { name: 'Big' })).resolves.toEqual({ id: 7 });
  expect(fetchMock).toHaveBeenCalledWith('/api/deals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Big' }),
  });
});

test('a call without a body sends no body or content type', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json([]));
  await api('GET', '/contacts');
  expect(fetchMock).toHaveBeenCalledWith('/api/contacts', { method: 'GET', headers: undefined, body: undefined });
});

test('a 204 reply returns nothing', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
  await expect(api('DELETE', '/deals/1')).resolves.toBeUndefined();
});

test("the server's own message is passed on with the status", async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ detail: 'That name is taken.' }, 409));
  const error = await api('POST', '/organizations', {}).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ message: 'That name is taken.', status: 409 });
});

test('an error without a readable message gets a general one', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('oops', { status: 500 }));
  await expect(api('GET', '/dashboard')).rejects.toMatchObject({
    message: 'Something went wrong on the server (error 500). Try again.',
    status: 500,
  });
});

test('an error whose detail is not text gets a general one', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ detail: [{ msg: 'bad' }] }, 422));
  await expect(api('POST', '/deals', {})).rejects.toMatchObject({
    message: 'Something went wrong on the server (error 422). Try again.',
    status: 422,
  });
});

test('when the server cannot be reached the message says so', async () => {
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(api('GET', '/deals')).rejects.toMatchObject({
    message: "Can't reach Accountable. Check it's still running, then try again.",
    status: 0,
  });
});

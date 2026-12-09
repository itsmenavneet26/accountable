import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { focusManager } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import type { Board, Deal } from '../api/types';
import { STAGES, type StageKey } from '../lib/stages';
import { renderApp } from '../test/render';
import { Pipeline } from './Pipeline';

const deal = (over: Partial<Deal>): Deal => ({
  id: 1,
  name: 'Pilot',
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: 'new',
  value: 1000,
  probability: 10,
  expected: 100,
  close_date: null,
  late: false,
  position: 0,
  ...over,
});

const boardOf = (deals: Deal[]): Board => ({
  columns: STAGES.map((s) => {
    const inStage = deals.filter((d) => d.stage === s.key);
    const total = inStage.reduce((sum, d) => sum + d.value, 0);
    return { stage: s.key, name: s.name, count: inStage.length, total, expected: total, deals: inStage };
  }),
  open_total: 0,
  open_expected: 0,
});

const board = boardOf([
  deal({ id: 1, name: 'Pilot', stage: 'new' }),
  deal({ id: 2, name: 'Rollout', stage: 'new', position: 1 }),
  deal({ id: 3, name: 'Renewal', stage: 'qualified', probability: 25 }),
  deal({ id: 4, name: 'Old deal', stage: 'won', probability: 100 }),
]);

// jsdom lays nothing out, so give the columns and cards the places they have on screen:
// columns side by side, cards stacked inside them.
const COLUMN_WIDTH = 300;
const CARD_HEIGHT = 100;
const rect = (left: number, top: number, width: number, height: number): DOMRect => ({
  x: left,
  y: top,
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  toJSON: () => ({}),
});

function layOut(this: Element): DOMRect {
  // The lifted card starts where the card being dragged is.
  if (this.classList.contains('lifted')) {
    const slot = document.querySelector('.slot');
    return slot ? layOut.call(slot) : rect(0, 0, 0, 0);
  }
  const column = this.closest('[data-stage]');
  if (!column) return rect(0, 0, 0, 0);
  const left = STAGES.findIndex((s) => s.key === column.getAttribute('data-stage')) * COLUMN_WIDTH;
  if (this.hasAttribute('data-deal-id')) {
    const index = [...column.querySelectorAll('[data-deal-id]')].indexOf(this);
    return rect(left + 10, 100 + index * CARD_HEIGHT, COLUMN_WIDTH - 20, CARD_HEIGHT - 10);
  }
  return rect(left, 0, COLUMN_WIDTH - 20, 1000);
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(layOut);
});

afterEach(() => {
  focusManager.setFocused(undefined);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderPipeline(responses: Record<string, unknown> = { '/pipeline': board }) {
  return renderApp(
    <Routes>
      <Route path="/" element={<Pipeline />} />
      <Route path="/deals/:id" element={<p>Deal page</p>} />
    </Routes>,
    { '/organizations': [], '/contacts': [], ...responses },
  );
}

const card = (name: string) => {
  const found = screen.getByText(name).closest<HTMLElement>('[data-deal-id]');
  if (!found) throw new Error(`No card for ${name}`);
  return found;
};
const column = (name: string) => screen.getByRole('region', { name: `${name} column` });

/** Press keys where the focus is, pausing after each one: dnd-kit starts listening just after a card is picked up. */
async function press(...codes: string[]) {
  for (const code of codes) {
    await act(async () => {
      fireEvent.keyDown(document.activeElement ?? document.body, { code, key: code === 'Space' ? ' ' : code });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

/** The moves sent to the server: the fetch mock is called with the url and the request. */
function moves(fetchMock: ReturnType<typeof renderApp>['fetchMock']) {
  const calls: unknown[][] = fetchMock.mock.calls;
  return calls
    .filter(([url]) => String(url).endsWith('/move'))
    .map(([url, init]) => ({
      url: String(url),
      body: init && typeof init === 'object' && 'body' in init ? JSON.parse(String(init.body)) : undefined,
    }));
}

test('shows each stage as a column with its deals', async () => {
  renderPipeline();
  expect(await screen.findByText('Pilot')).toBeInTheDocument();
  expect(within(column('New')).getByText('Rollout')).toBeInTheDocument();
  expect(within(column('Qualified')).getByText('Renewal')).toBeInTheDocument();
  expect(within(column('Won')).getByText('Old deal')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Pipeline', level: 1 })).toBeInTheDocument();
});

test('says when the pipeline could not be loaded, and tries again', async () => {
  const { fetchMock } = renderPipeline({});
  expect(await screen.findByText(/The pipeline couldn't be loaded/)).toBeInTheDocument();
  const before = fetchMock.mock.calls.length;
  await userEvent.click(screen.getByRole('button', { name: /Try again/ }));
  expect(fetchMock.mock.calls.length).toBeGreaterThan(before);
});

test('adding a deal from a column starts it in that column', async () => {
  renderPipeline();
  await userEvent.click(await screen.findByRole('button', { name: 'Add deal to Proposal' }));
  const dialog = await screen.findByRole('dialog', { name: 'Add deal' });
  expect(within(dialog).getByLabelText(/Stage/)).toHaveValue('proposal');
});

test('the Add deal button starts a deal as New, and Cancel closes it', async () => {
  renderPipeline();
  await screen.findByText('Pilot');
  await userEvent.click(screen.getAllByRole('button', { name: 'Add deal' })[0]);
  const dialog = await screen.findByRole('dialog', { name: 'Add deal' });
  expect(within(dialog).getByLabelText(/Stage/)).toHaveValue('new');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('clicking a card opens the deal', async () => {
  renderPipeline();
  await userEvent.click(await screen.findByText('Renewal'));
  expect(await screen.findByText('Deal page')).toBeInTheDocument();
});

test('Enter on a card opens the deal', async () => {
  renderPipeline();
  await screen.findByText('Renewal');
  card('Renewal').focus();
  await userEvent.keyboard('{Enter}');
  expect(await screen.findByText('Deal page')).toBeInTheDocument();
});

test('a keyboard user can move a card to the next stage', async () => {
  const { fetchMock } = renderPipeline({
    '/pipeline': board,
    '/deals/1/move': board,
  });
  await screen.findByText('Pilot');
  const pilot = card('Pilot');
  pilot.focus();
  await press('Space');
  await press('ArrowRight');
  expect(within(column('Qualified')).getByText('Pilot')).toBeInTheDocument();
  await press('Space');
  await waitFor(() =>
    expect(moves(fetchMock)).toEqual([{ url: '/api/deals/1/move', body: { stage: 'qualified', index: 0 } }]),
  );
  expect(await screen.findByText('Pilot dropped in Qualified.')).toBeInTheDocument();
});

test('a keyboard user can reorder cards in a column', async () => {
  const { fetchMock } = renderPipeline({ '/pipeline': board, '/deals/1/move': board });
  await screen.findByText('Pilot');
  const pilot = card('Pilot');
  pilot.focus();
  await press('Space', 'ArrowDown', 'Space');
  await waitFor(() =>
    expect(moves(fetchMock)).toEqual([{ url: '/api/deals/1/move', body: { stage: 'new', index: 1 } }]),
  );
});

test('dropping a card where it started saves nothing', async () => {
  const { fetchMock } = renderPipeline();
  await screen.findByText('Pilot');
  const pilot = card('Pilot');
  pilot.focus();
  await press('Space', 'Space');
  expect(moves(fetchMock)).toEqual([]);
});

test('Escape puts a moving card back', async () => {
  const { fetchMock } = renderPipeline();
  await screen.findByText('Pilot');
  const pilot = card('Pilot');
  pilot.focus();
  await press('Space', 'ArrowRight', 'Escape');
  expect(within(column('New')).getByText('Pilot')).toBeInTheDocument();
  expect(moves(fetchMock)).toEqual([]);
  expect(await screen.findByText('Moving Pilot was cancelled.')).toBeInTheDocument();
});

test('a deal deleted elsewhere while it is being dragged leaves the board', async () => {
  const responses: Record<string, unknown> = { '/pipeline': board, '/organizations': [], '/contacts': [] };
  renderApp(<Pipeline />, responses);
  await screen.findByText('Pilot');
  card('Pilot').focus();
  await press('Space', 'ArrowRight');
  responses['/pipeline'] = boardOf([deal({ id: 3, name: 'Renewal', stage: 'qualified' })]);
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await waitFor(() => expect(screen.queryByText('Pilot')).not.toBeInTheDocument());
  await press('Space');
  expect(await screen.findByText('The deal dropped in Qualified.')).toBeInTheDocument();
});

test.each<[StageKey, string]>([
  ['won', 'Won'],
  ['lost', 'Lost'],
])('the closed %s column shows compact cards', async (key, name) => {
  renderPipeline({ '/pipeline': boardOf([deal({ id: 9, name: 'Closed one', stage: key })]) });
  await screen.findByText('Closed one');
  expect(column(name)).toHaveClass('closed');
  expect(card('Closed one')).toHaveClass('mini');
});

/** Drag a card with the pointer to a point on the board and let go there. */
async function drag(name: string, to: { x: number; y: number }) {
  const from = card(name).getBoundingClientRect();
  const start = { clientX: from.left + 20, clientY: from.top + 20 };
  await act(async () => {
    fireEvent.pointerDown(card(name), { ...start, isPrimary: true, button: 0 });
  });
  for (const step of [
    { clientX: start.clientX + 10, clientY: start.clientY + 10 },
    { clientX: to.x, clientY: to.y },
    { clientX: to.x + 1, clientY: to.y + 1 },
  ]) {
    await act(async () => {
      fireEvent.pointerMove(document, step);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
  expect(document.querySelector('.lifted')).toHaveClass('tilted');
  await act(async () => {
    fireEvent.pointerUp(document, { clientX: to.x + 1, clientY: to.y + 1 });
  });
}

test.each([
  ['onto a card in another column', { x: 400, y: 130 }, 'qualified'],
  ['into the gap below the cards of another column', { x: 400, y: 700 }, 'qualified'],
  ['into an empty column', { x: 700, y: 500 }, 'proposal'],
  ['past the last column', { x: 5000, y: 500 }, 'lost'],
])('dragging a card with the pointer %s moves it there', async (_, to, stage) => {
  const { fetchMock } = renderPipeline({ '/pipeline': board, '/deals/1/move': board });
  await screen.findByText('Pilot');
  await drag('Pilot', to);
  await waitFor(() => expect(moves(fetchMock)).toEqual([expect.objectContaining({ url: '/api/deals/1/move' })]));
  expect(moves(fetchMock)[0].body.stage).toBe(stage);
});

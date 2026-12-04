import { API, expect, getJson, test } from './fixtures';
import { STAGES } from '../frontend/src/lib/stages';

// The stage rules live in the backend (rules.py) and are repeated in the frontend (lib/stages.ts). This keeps them in step.
test('the frontend has the same stages, in the same order, as the API', async ({ request }) => {
  const board = await getJson<{ columns: { stage: string; name: string }[] }>(request, '/pipeline');
  expect(STAGES.map((s) => [s.key, s.name])).toEqual(board.columns.map((c) => [c.stage, c.name]));
});

test('each stage starts at the same probability in the frontend as in the API', async ({ request }) => {
  for (const s of STAGES) {
    const response = await request.post(`${API}/deals`, {
      data: { name: `Probe ${s.key}`, value: 1, stage: s.key },
    });
    expect((await response.json()).probability, s.key).toBe(s.probability);
  }
});

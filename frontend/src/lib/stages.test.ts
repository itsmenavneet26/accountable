import { isOpen, OPEN_STAGES, stage, STAGES, STATUSES } from './stages';

test('stages are in order with the spec probabilities', () => {
  expect(STAGES.map((s) => [s.key, s.name, s.probability])).toEqual([
    ['new', 'New', 10],
    ['qualified', 'Qualified', 25],
    ['proposal', 'Proposal', 50],
    ['negotiation', 'Negotiation', 75],
    ['won', 'Won', 100],
    ['lost', 'Lost', 0],
  ]);
});

test('stage colors follow the brand order', () => {
  expect(STAGES.map((s) => s.fill)).toEqual([
    'var(--info)',
    'var(--tertiary)',
    'var(--secondary)',
    'var(--primary)',
    'var(--primary-ink)',
    'var(--ink-muted)',
  ]);
});

test('open stages and statuses', () => {
  expect(OPEN_STAGES).toEqual(['new', 'qualified', 'proposal', 'negotiation']);
  expect(isOpen('won')).toBe(false);
  expect(stage('proposal').name).toBe('Proposal');
  expect(STATUSES.map((s) => s.name)).toEqual(['Lead', 'Qualified', 'Customer']);
});

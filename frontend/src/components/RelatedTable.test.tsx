import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { renderApp } from '../test/render';
import { RelatedTable, type RelatedColumn } from './RelatedTable';

interface Row {
  id: number;
  name: string;
  value: number;
}
const rows: Row[] = [
  { id: 1, name: 'Pilot', value: 500 },
  { id: 2, name: 'Renewal', value: 900 },
];
const columns: RelatedColumn<Row>[] = [
  { header: 'Name', cell: (r) => r.name },
  { header: 'Value', cell: (r) => r.value, numeric: true },
];

function setup() {
  renderApp(
    <Routes>
      <Route
        path="/"
        element={<RelatedTable label="Deals" rows={rows} columns={columns} href={(r) => `/deals/${r.id}`} />}
      />
      <Route path="/deals/:id" element={<p>Deal page</p>} />
    </Routes>,
  );
}

test('the table lists the rows under their headings', () => {
  setup();
  const table = screen.getByRole('table', { name: 'Deals' });
  expect(within(table).getByRole('columnheader', { name: 'Value' })).toHaveClass('numeric');
  expect(within(table).getByRole('cell', { name: 'Renewal' })).toBeInTheDocument();
  expect(within(table).getByRole('cell', { name: '900' })).toHaveClass('numeric');
});

test('a click opens the record', async () => {
  setup();
  await userEvent.click(screen.getByRole('cell', { name: 'Pilot' }));
  expect(screen.getByText('Deal page')).toBeInTheDocument();
});

test('Enter opens the record, other keys do not', () => {
  setup();
  const row = screen.getAllByRole('row')[2];
  fireEvent.keyDown(row, { key: 'a' });
  expect(screen.queryByText('Deal page')).not.toBeInTheDocument();
  fireEvent.keyDown(row, { key: 'Enter' });
  expect(screen.getByText('Deal page')).toBeInTheDocument();
});

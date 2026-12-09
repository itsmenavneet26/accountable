import type { ColumnDef } from '@tanstack/react-table';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderApp } from '../test/render';
import { DataTable } from './DataTable';

interface Row {
  id: number;
  name: string;
  value: number;
}
const rows: Row[] = [
  { id: 1, name: 'Beta', value: 300 },
  { id: 2, name: 'Alpha', value: 100 },
  { id: 3, name: 'Gamma', value: 200 },
];
const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'value', header: 'Value', meta: { numeric: true } },
];
const names = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((r) => r.firstChild?.textContent);

function setup(onOpen = vi.fn()) {
  renderApp(<DataTable label="Things" searchLabel="Search things" data={rows} columns={columns} onOpen={onOpen} />);
  return onOpen;
}

test('searching filters the rows as you type', async () => {
  setup();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search things' }), 'amm');
  expect(names()).toEqual(['Gamma']);
  await userEvent.clear(screen.getByRole('searchbox'));
  await userEvent.type(screen.getByRole('searchbox'), 'zzz');
  expect(screen.getByText('Nothing matches your search.')).toBeInTheDocument();
});

test('clicking a heading sorts, and clicking again reverses', async () => {
  setup();
  const header = screen.getByRole('button', { name: /Name/ });
  await userEvent.click(header);
  expect(names()).toEqual(['Alpha', 'Beta', 'Gamma']);
  await userEvent.click(header);
  expect(names()).toEqual(['Gamma', 'Beta', 'Alpha']);
  expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending');
});

test('numbers sort as numbers', async () => {
  setup();
  await userEvent.click(screen.getByRole('button', { name: /Value/ }));
  const values = within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((r) => r.lastChild?.textContent);
  expect(values).toEqual(['300', '200', '100']);
});

test('Enter or a click opens a row', async () => {
  const onOpen = setup();
  const row = within(screen.getByRole('table')).getAllByRole('row')[1];
  row.focus();
  fireEvent.keyDown(row, { key: 'Enter' });
  expect(onOpen).toHaveBeenCalledWith(rows[0]);
  await userEvent.click(within(screen.getByRole('table')).getByText('Gamma'));
  expect(onOpen).toHaveBeenLastCalledWith(rows[2]);
});

test('/ focuses the search box', async () => {
  setup();
  await userEvent.keyboard('/');
  expect(screen.getByRole('searchbox')).toHaveFocus();
});

test('row actions and the toolbar show, and an action does not open the row', async () => {
  const onOpen = vi.fn();
  const onAction = vi.fn();
  renderApp(
    <DataTable
      label="Things"
      searchLabel="Search things"
      data={rows}
      columns={columns}
      onOpen={onOpen}
      toolbar={<button>Add thing</button>}
      actions={(row) => <button onClick={() => onAction(row)}>Edit {row.name}</button>}
    />,
  );
  expect(screen.getByRole('button', { name: 'Add thing' })).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
  const edit = screen.getByRole('button', { name: 'Edit Alpha' });
  await userEvent.click(edit);
  fireEvent.keyDown(edit, { key: 'Enter' });
  expect(onAction).toHaveBeenCalledWith(rows[1]);
  expect(onOpen).not.toHaveBeenCalled();
});

test('typing / in the search box types it, and a custom no-matches line shows', async () => {
  renderApp(
    <DataTable
      label="Things"
      searchLabel="Search things"
      data={rows}
      columns={columns}
      onOpen={vi.fn()}
      noMatches="No things match."
    />,
  );
  const search = screen.getByRole('searchbox');
  await userEvent.type(search, 'a/b');
  expect(search).toHaveValue('a/b');
  expect(screen.getByText('No things match.')).toBeInTheDocument();
});

test('a column that cannot sort shows its plain heading', () => {
  const plain: ColumnDef<Row, unknown>[] = [{ id: 'label', header: 'Label', cell: ({ row }) => row.original.name }];
  renderApp(<DataTable label="Things" searchLabel="Search things" data={rows} columns={plain} onOpen={vi.fn()} />);
  expect(screen.getByRole('columnheader', { name: 'Label' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Label' })).not.toBeInTheDocument();
});

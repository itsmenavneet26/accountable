import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { screen } from '@testing-library/react';
import type { Deal } from '../../api/types';
import { renderApp } from '../../test/render';
import { CardBody, cardClass, SortableCard } from './Card';

const deal = (over: Partial<Deal>): Deal => ({
  id: 1,
  name: 'Pilot',
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: 'proposal',
  value: 12500,
  probability: 50,
  expected: 6250,
  close_date: null,
  late: false,
  position: 0,
  ...over,
});

const renderCard = (d: Deal) =>
  renderApp(
    <DndContext>
      <SortableContext items={[d.id]}>
        <SortableCard deal={d} />
      </SortableContext>
    </DndContext>,
  );

test('an open deal shows its organization, value, probability and close date', () => {
  renderCard(deal({ organization_name: 'Acme', close_date: '2026-12-20' }));
  const card = screen.getByRole('button', { name: /Pilot/ });
  expect(card).toHaveTextContent('Acme');
  expect(card).toHaveTextContent('$12.5k');
  expect(card).toHaveTextContent('50%');
  expect(card).toHaveTextContent('20 Dec 2026');
  expect(screen.queryByText('Overdue')).not.toBeInTheDocument();
  expect(card).toHaveClass('card');
  expect(card).not.toHaveClass('late');
});

test('a late deal is marked overdue', () => {
  renderCard(deal({ close_date: '2026-11-01', late: true }));
  expect(screen.getByText('Overdue')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Pilot/ })).toHaveClass('late');
});

test('a deal with no close date has no footer', () => {
  renderApp(<CardBody deal={deal({})} />);
  expect(screen.queryByText('Overdue')).not.toBeInTheDocument();
  expect(document.querySelector('.card-foot')).toBeNull();
});

test('a closed deal shows only its name and value', () => {
  renderCard(deal({ stage: 'won', organization_name: 'Acme', probability: 100 }));
  const card = screen.getByRole('button', { name: /Pilot/ });
  expect(card).toHaveClass('mini');
  expect(card).toHaveTextContent('$12.5k');
  expect(card).not.toHaveTextContent('Acme');
});

test('the card class adds the extra classes it is given', () => {
  expect(cardClass(deal({ late: true }), 'lifted')).toBe('card late lifted');
  expect(cardClass(deal({ stage: 'lost' }))).toBe('card mini');
});

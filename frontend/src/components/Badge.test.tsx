import { render, screen } from '@testing-library/react';
import { OverdueBadge, StageBadge, StatusBadge } from './Badge';

test('stage badges show the stage name in its color', () => {
  render(<StageBadge value="negotiation" />);
  expect(screen.getByText('Negotiation')).toHaveClass('badge', 'b-negotiation');
});

test('status badges use the status colors, not the stage ones', () => {
  render(
    <>
      <StatusBadge value="qualified" />
      <StatusBadge value="customer" />
      <StatusBadge value="lead" />
    </>,
  );
  expect(screen.getByText('Qualified')).toHaveClass('b-status-qualified');
  expect(screen.getByText('Customer')).toHaveClass('b-customer');
  expect(screen.getByText('Lead')).toHaveClass('b-lead');
});

test('the overdue badge has words as well as color', () => {
  render(<OverdueBadge />);
  expect(screen.getByText('Overdue')).toHaveClass('b-late');
});

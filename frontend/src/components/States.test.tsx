import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { EmptyState, ErrorState, Skeleton, SkeletonRows } from './States';

test('loading shows the asked number of placeholder rows', () => {
  render(<SkeletonRows rows={3} />);
  expect(screen.getByRole('status', { name: 'Loading' }).children).toHaveLength(3);
});

test('loading shows six rows by default', () => {
  render(<SkeletonRows />);
  expect(screen.getByRole('status', { name: 'Loading' }).children).toHaveLength(6);
});

test('a skeleton takes the size it is given', () => {
  const { container } = render(<Skeleton height={20} width={120} />);
  expect(container.firstChild).toHaveStyle({ height: '20px', width: '120px' });
});

test('the empty state shows its line and action', () => {
  render(<EmptyState line="No deals yet." action={<button>Add deal</button>} />);
  expect(screen.getByText('No deals yet.')).toHaveClass('serif');
  expect(screen.getByRole('button', { name: 'Add deal' })).toBeInTheDocument();
});

test('the compact empty state uses the smaller line', () => {
  render(<EmptyState line="Nothing due." compact />);
  expect(screen.getByText('Nothing due.')).toHaveClass('line');
});

test('the error state says what went wrong and can try again', async () => {
  const onRetry = vi.fn();
  render(<ErrorState message="Can't load deals." onRetry={onRetry} />);
  expect(screen.getByRole('alert')).toHaveTextContent("Can't load deals.");
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalledOnce();
});

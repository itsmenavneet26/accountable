import { render, screen } from '@testing-library/react';
import { PageHeader } from './PageHeader';

test('the header shows the title, description and action', () => {
  render(<PageHeader title="Deals" description="Every deal in progress." action={<button>Add deal</button>} />);
  expect(screen.getByRole('heading', { level: 1, name: 'Deals' })).toBeInTheDocument();
  expect(screen.getByText('Every deal in progress.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add deal' })).toBeInTheDocument();
});

test('the description is optional', () => {
  const { container } = render(<PageHeader title="Deals" />);
  expect(container.querySelector('.desc')).toBeNull();
});

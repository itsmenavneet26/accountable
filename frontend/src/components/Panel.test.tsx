import { render, screen } from '@testing-library/react';
import { Panel } from './Panel';

test('a panel with a title is a labelled region with its heading, description and aside', () => {
  render(
    <Panel title="Pipeline" description="Open deals by stage." aside={<button>See all</button>} className="wide">
      <p>Body</p>
    </Panel>,
  );
  const region = screen.getByRole('region', { name: 'Pipeline' });
  expect(region).toHaveClass('panel', 'wide');
  expect(screen.getByRole('heading', { level: 2, name: 'Pipeline' })).toBeInTheDocument();
  expect(screen.getByText('Open deals by stage.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'See all' })).toBeInTheDocument();
  expect(screen.getByText('Body')).toBeInTheDocument();
});

test('a panel without a title has no heading', () => {
  render(<Panel data-testid="plain">Body</Panel>);
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  expect(screen.getByTestId('plain')).toHaveTextContent('Body');
});

test('a title without a description or aside shows just the heading', () => {
  render(<Panel title="Tasks" />);
  expect(screen.getByRole('heading', { name: 'Tasks' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Tasks' }).querySelector('.desc')).toBeNull();
});

import { screen } from '@testing-library/react';
import { renderApp } from '../test/render';
import { NotFound } from './NotFound';

test('says the page does not exist and links back to the dashboard', () => {
  renderApp(<NotFound />);
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute('href', '/');
});

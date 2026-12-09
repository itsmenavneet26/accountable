import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { renderApp } from '../test/render';
import { Layout } from './Layout';

test('the sidebar links to every section and marks the current one', () => {
  renderApp(
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<p>Dashboard content</p>} />
      </Route>
    </Routes>,
  );
  const nav = within(screen.getByRole('navigation', { name: 'Sections' }));
  for (const [name, href] of [
    ['Organizations', '/organizations'],
    ['Contacts', '/contacts'],
    ['Deals', '/deals'],
    ['Pipeline', '/pipeline'],
  ])
    expect(nav.getByRole('link', { name })).toHaveAttribute('href', href);
  expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
  expect(nav.getByRole('link', { name: 'Deals' })).not.toHaveAttribute('aria-current');
  expect(within(screen.getByRole('main')).getByText('Dashboard content')).toBeInTheDocument();
});

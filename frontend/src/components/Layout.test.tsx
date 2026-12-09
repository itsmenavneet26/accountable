import userEvent from '@testing-library/user-event';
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

function renderLayout() {
  renderApp(
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<p>Dashboard content</p>} />
      </Route>
    </Routes>,
  );
  return screen.getByRole('button', { name: 'Dark mode' });
}

test('the sidebar has a dark mode toggle, off in light mode', () => {
  const toggle = renderLayout();
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(toggle.querySelector('.lucide-moon')).toBeInTheDocument();
  expect(toggle.querySelector('.lucide-sun')).not.toBeInTheDocument();
});

test('the toggle switches to dark mode and back, and saves the choice', async () => {
  const toggle = renderLayout();
  await userEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  expect(localStorage.getItem('accountable-theme')).toBe('dark');
  expect(toggle.querySelector('.lucide-sun')).toBeInTheDocument();
  expect(toggle.querySelector('.lucide-moon')).not.toBeInTheDocument();

  await userEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  expect(localStorage.getItem('accountable-theme')).toBe('light');
});

test('the toggle opens pressed when dark mode was saved', () => {
  localStorage.setItem('accountable-theme', 'dark');
  const toggle = renderLayout();
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(toggle.querySelector('.lucide-sun')).toBeInTheDocument();
});

test('the toggle is not a primary button', () => {
  const toggle = renderLayout();
  expect(toggle).not.toHaveClass('btn-primary');
  expect(document.querySelectorAll('.btn-primary')).toHaveLength(0);
});

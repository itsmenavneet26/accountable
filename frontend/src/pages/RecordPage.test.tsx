import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Tooltip from '@radix-ui/react-tooltip';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { vi } from 'vitest';
import type { Contact, ContactDetail, Deal, DealDetail, Entry, OrganizationDetail } from '../api/types';
import { ContactPage } from './ContactPage';
import { DealPage } from './DealPage';
import { OrganizationPage } from './OrganizationPage';
import { RecordState } from './RecordPage';

function Location() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

/** Renders the record pages at `path`. `responses` answers GET calls by path; other calls get an empty reply. */
function renderAt(path: string, responses: Record<string, unknown>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = url.replace(/^\/api/, '');
    if (init?.method !== 'GET') return new Response(JSON.stringify({}), { status: 200 });
    if (!(key in responses)) return new Response(JSON.stringify({ detail: `No mock for ${key}` }), { status: 404 });
    return new Response(JSON.stringify(responses[key]), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Tooltip.Provider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/contacts/:id" element={<ContactPage />} />
            <Route path="/deals/:id" element={<DealPage />} />
            <Route path="/organizations/:id" element={<OrganizationPage />} />
          </Routes>
          <Location />
        </MemoryRouter>
      </Tooltip.Provider>
    </QueryClientProvider>,
  );
  return fetchMock;
}

const lists = { '/organizations': [], '/contacts': [], '/clock': { today: '2026-12-09', now: '2026-12-09T09:00:00' } };

const deal: Deal = {
  id: 7,
  name: 'Pilot',
  organization_id: 3,
  organization_name: 'Acme',
  contact_id: 5,
  contact_name: 'Dana Lee',
  stage: 'proposal',
  value: 12500,
  probability: 50,
  expected: 6250,
  close_date: '2026-11-30',
  late: true,
  position: 0,
};

const contact: Contact = {
  id: 5,
  first_name: 'Dana',
  last_name: 'Lee',
  name: 'Dana Lee',
  email: 'dana@acme.test',
  phone: '555-0100',
  job_title: 'Buyer',
  organization_id: 3,
  organization_name: 'Acme',
  status: 'customer',
};

const entry: Entry = {
  id: 1,
  kind: 'call',
  description: 'Called about the pilot',
  occurred_at: '2026-12-03T10:00:00',
  contact_id: 5,
  contact_name: 'Dana Lee',
  deal_id: 7,
  deal_name: 'Pilot',
  from_stage: null,
  to_stage: null,
  follow_up_date: null,
  follow_up_done: false,
  follow_up_state: null,
  follow_up_days: null,
};

const detail = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling;

async function openAndCancel(button: string, dialogName: string) {
  await userEvent.click(screen.getByRole('button', { name: button }));
  const dialog = await screen.findByRole('dialog', { name: dialogName });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

describe('the contact page', () => {
  const full: ContactDetail = { ...contact, deals: [deal], timeline: [entry] };
  const bare: ContactDetail = {
    ...contact,
    email: '',
    phone: '',
    job_title: '',
    organization_id: null,
    organization_name: null,
    deals: [],
    timeline: [],
  };

  test('shows the contact, links to their organization, email and phone, and opens their deals', async () => {
    renderAt('/contacts/5', { ...lists, '/contacts/5': full });
    expect(await screen.findByRole('heading', { name: 'Dana Lee' })).toBeInTheDocument();
    expect(screen.getByText('Buyer at Acme')).toBeInTheDocument();
    expect(detail('Status')).toHaveTextContent('Customer');
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/organizations/3');
    expect(screen.getByRole('link', { name: 'dana@acme.test' })).toHaveAttribute('href', 'mailto:dana@acme.test');
    expect(screen.getByRole('link', { name: '555-0100' })).toHaveAttribute('href', 'tel:555-0100');
    expect(screen.getByText('Called about the pilot')).toBeInTheDocument();

    const deals = screen.getByRole('table', { name: 'Deals' });
    expect(within(deals).getByText('$12,500')).toBeInTheDocument();
    expect(within(deals).getByText('Overdue')).toBeInTheDocument();
    await userEvent.click(within(deals).getByText('Pilot'));
    expect(screen.getByTestId('location')).toHaveTextContent('/deals/7');
  });

  test('says what is not set yet and offers to add the first deal and activity', async () => {
    renderAt('/contacts/5', { ...lists, '/contacts/5': bare });
    expect(await screen.findByText('Contact')).toBeInTheDocument();
    for (const label of ['Organization', 'Job title', 'Email', 'Phone'])
      expect(detail(label)).toHaveTextContent('Not set');
    await openAndCancel('Add deal', 'Add deal');
    await openAndCancel('Log the first activity', 'Log activity');
  });

  test('logs, edits and deletes from the page', async () => {
    renderAt('/contacts/5', { ...lists, '/contacts/5': full, '/contacts/5/delete-impact': {} });
    await screen.findByRole('heading', { name: 'Dana Lee' });
    await openAndCancel('Log activity', 'Log activity');
    await openAndCancel('Edit contact', 'Edit contact');
    await openAndCancel('Delete contact', 'Delete contact');
  });

  test('shows a loading state, then says when the contact cannot be shown', async () => {
    renderAt('/contacts/99', lists);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: "This contact couldn't be shown" })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('No mock for /contacts/99');
  });
});

describe('the deal page', () => {
  const full: DealDetail = { ...deal, timeline: [entry] };
  const bare: DealDetail = {
    ...deal,
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    close_date: null,
    late: false,
    timeline: [],
  };

  test('shows the deal with its numbers and links', async () => {
    renderAt('/deals/7', { ...lists, '/deals/7': full });
    expect(await screen.findByRole('heading', { name: 'Pilot' })).toBeInTheDocument();
    expect(screen.getByText('A deal with Acme, Dana Lee.')).toBeInTheDocument();
    expect(detail('Value')).toHaveTextContent('$12,500');
    expect(detail('Probability of close')).toHaveTextContent('50%');
    expect(detail('Expected revenue')).toHaveTextContent('$6,250');
    expect(detail('Close date')).toHaveTextContent('30 Nov 2026');
    expect(detail('Close date')).toHaveTextContent('Overdue');
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/organizations/3');
    expect(screen.getByRole('link', { name: 'Dana Lee' })).toHaveAttribute('href', '/contacts/5');
    expect(screen.getByText('Called about the pilot')).toBeInTheDocument();
  });

  test('changing the stage saves it', async () => {
    const fetchMock = renderAt('/deals/7', { ...lists, '/deals/7': full });
    await userEvent.selectOptions(await screen.findByLabelText('Stage'), 'won');
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/deals/7',
        expect.objectContaining({ method: 'PATCH', body: '{"stage":"won"}' }),
      ),
    );
  });

  test('says what is not set yet and offers to log the first activity', async () => {
    renderAt('/deals/7', { ...lists, '/deals/7': bare });
    expect(await screen.findByText('A deal with no organization or contact yet.')).toBeInTheDocument();
    for (const label of ['Close date', 'Organization', 'Main contact'])
      expect(detail(label)).toHaveTextContent('Not set');
    await openAndCancel('Log the first activity', 'Log activity');
  });

  test('logs, edits and deletes from the page', async () => {
    renderAt('/deals/7', { ...lists, '/deals/7': full, '/deals/7/delete-impact': {} });
    await screen.findByRole('heading', { name: 'Pilot' });
    await openAndCancel('Log activity', 'Log activity');
    await openAndCancel('Edit deal', 'Edit deal');
    await openAndCancel('Delete deal', 'Delete deal');
  });
});

describe('the organization page', () => {
  const full: OrganizationDetail = {
    id: 3,
    name: 'Acme',
    website: 'acme.test',
    industry: 'Manufacturing',
    notes: 'Met at the fair',
    contact_count: 1,
    open_deal_count: 1,
    open_value: 12500,
    contacts: [contact],
    deals: [deal],
  };
  const bare: OrganizationDetail = {
    ...full,
    website: '',
    industry: '',
    notes: '',
    contact_count: 0,
    open_deal_count: 0,
    open_value: 0,
    contacts: [],
    deals: [],
  };

  test('shows the organization with its contacts and deals, and opens them', async () => {
    renderAt('/organizations/3', { ...lists, '/organizations/3': full });
    expect(await screen.findByRole('heading', { name: 'Acme' })).toBeInTheDocument();
    expect(screen.getByText('Manufacturing. 1 contact and 1 open deal worth $12,500.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'acme.test' })).toHaveAttribute('href', 'https://acme.test');
    expect(detail('Notes')).toHaveTextContent('Met at the fair');

    const contacts = screen.getByRole('table', { name: 'Contacts' });
    expect(
      within(contacts)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['Dana Lee', 'Buyer', 'dana@acme.test', 'Customer']);
    await userEvent.click(within(contacts).getByText('Dana Lee'));
    expect(screen.getByTestId('location')).toHaveTextContent('/contacts/5');
  });

  test('opens a deal from its deals', async () => {
    renderAt('/organizations/3', { ...lists, '/organizations/3': full });
    const deals = await screen.findByRole('table', { name: 'Deals' });
    expect(within(deals).getByText('Proposal')).toBeInTheDocument();
    await userEvent.click(within(deals).getByText('Pilot'));
    expect(screen.getByTestId('location')).toHaveTextContent('/deals/7');
  });

  test('keeps a website that already has its scheme', async () => {
    renderAt('/organizations/3', { ...lists, '/organizations/3': { ...full, website: 'http://acme.test' } });
    expect(await screen.findByRole('link', { name: 'http://acme.test' })).toHaveAttribute('href', 'http://acme.test');
  });

  test('says what is not set yet and offers to add the first contact and deal', async () => {
    renderAt('/organizations/3', { ...lists, '/organizations/3': bare });
    expect(await screen.findByText('0 contacts and 0 open deals worth $0.')).toBeInTheDocument();
    for (const label of ['Industry', 'Website', 'Notes']) expect(detail(label)).toHaveTextContent('Not set');
    // The page header also has an Add contact button; the empty state's is the second one.
    await userEvent.click(screen.getAllByRole('button', { name: 'Add contact' })[1]);
    const dialog = await screen.findByRole('dialog', { name: 'Add contact' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await openAndCancel('Add deal', 'Add deal');
  });

  test('adds a contact, edits and deletes from the page', async () => {
    renderAt('/organizations/3', { ...lists, '/organizations/3': full, '/organizations/3/delete-impact': {} });
    await screen.findByRole('heading', { name: 'Acme' });
    await openAndCancel('Add contact', 'Add contact');
    await openAndCancel('Edit organization', 'Edit organization');
    await openAndCancel('Delete organization', 'Delete organization');
  });
});

test('a record that failed without a message gets a general one', async () => {
  const refetch = vi.fn();
  render(
    <MemoryRouter>
      <RecordState query={{ isPending: false, isError: true, error: null, refetch }} label="deal" />
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { name: "This deal couldn't be shown" })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(refetch).toHaveBeenCalled();
});

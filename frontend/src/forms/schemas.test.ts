import { activitySchema, contactSchema, dealSchema, organizationSchema } from './schemas';

const errors = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((result.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));

test('an organization needs a name', () => {
  expect(errors(organizationSchema.safeParse({ name: '  ', industry: '', website: '', notes: '' }))).toEqual({
    name: 'Enter the organization’s name.',
  });
});

test('a contact needs a last name and a valid email if one is given', () => {
  const base = {
    first_name: '',
    last_name: 'Smith',
    email: '',
    phone: '',
    job_title: '',
    organization_id: '',
    status: 'lead',
  };
  expect(contactSchema.safeParse(base).success).toBe(true);
  expect(errors(contactSchema.safeParse({ ...base, last_name: '' }))).toHaveProperty('last_name');
  expect(errors(contactSchema.safeParse({ ...base, email: 'dana@' }))).toEqual({
    email: 'Enter an email address like name@company.com.',
  });
  expect(contactSchema.safeParse({ ...base, email: 'dana@acme.com' }).success).toBe(true);
});

test('a deal needs a name, a value of zero or more, and a probability from 0 to 100', () => {
  const base = {
    name: 'Pilot',
    organization_id: '',
    contact_id: '',
    stage: 'new',
    value: '12500',
    probability: '10',
    close_date: '',
  };
  expect(dealSchema.safeParse(base).success).toBe(true);
  expect(dealSchema.safeParse({ ...base, value: '0' }).success).toBe(true);
  expect(dealSchema.safeParse({ ...base, value: '$12,500' }).success).toBe(true);
  expect(errors(dealSchema.safeParse({ ...base, name: '' }))).toHaveProperty('name');
  expect(errors(dealSchema.safeParse({ ...base, value: '' }))).toEqual({ value: 'Enter the value in dollars, or 0.' });
  expect(errors(dealSchema.safeParse({ ...base, value: '-5' }))).toEqual({
    value: 'Enter a value of zero or more, like 12500.',
  });
  expect(errors(dealSchema.safeParse({ ...base, value: '1e20' }))).toEqual({
    value: 'Enter a value under 1,000,000,000,000.',
  });
  expect(errors(dealSchema.safeParse({ ...base, value: 'Infinity' }))).toHaveProperty('value');
  expect(errors(dealSchema.safeParse({ ...base, probability: '101' }))).toHaveProperty('probability');
  expect(errors(dealSchema.safeParse({ ...base, probability: '5.5' }))).toHaveProperty('probability');
});

test('an activity needs a description and a time', () => {
  const base = {
    kind: 'call',
    description: 'Called',
    occurred_at: '2026-12-04T10:00',
    follow_up_date: '',
    follow_up_done: false,
  };
  expect(activitySchema.safeParse(base).success).toBe(true);
  expect(errors(activitySchema.safeParse({ ...base, description: ' ' }))).toHaveProperty('description');
});

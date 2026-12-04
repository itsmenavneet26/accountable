// Form validation. Values stay as strings in the forms and become numbers when sent.
import { z } from 'zod';

const text = z.string().trim();
const required = (message: string) => z.string().trim().min(1, message);
const optionalId = z.string();

export const organizationSchema = z.object({
  name: required('Enter the organization’s name.'),
  industry: text,
  website: text,
  notes: text,
});

export const contactSchema = z.object({
  first_name: text,
  last_name: required('Enter the last name.'),
  email: text.refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter an email address like name@company.com.'),
  phone: text,
  job_title: text,
  organization_id: optionalId,
  status: z.enum(['lead', 'qualified', 'customer']),
});

export const dealSchema = z.object({
  name: required('Enter a name for the deal.'),
  organization_id: optionalId,
  contact_id: optionalId,
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']),
  value: text
    .min(1, 'Enter the value in dollars, or 0.')
    .refine((v) => v === '' || (!Number.isNaN(Number(v.replace(/[$,]/g, ''))) && Number(v.replace(/[$,]/g, '')) >= 0), 'Enter a value of zero or more, like 12500.'),
  probability: text.refine((v) => /^\d{1,3}$/.test(v) && Number(v) <= 100, 'Enter a whole number from 0 to 100.'),
  close_date: text,
});

export const activitySchema = z.object({
  kind: z.enum(['note', 'call', 'email']),
  description: required('Describe what happened, or what needs doing.'),
  occurred_at: required('Enter when it happened.'),
  follow_up_date: text,
  follow_up_done: z.boolean(),
});

export type OrganizationValues = z.infer<typeof organizationSchema>;
export type ContactValues = z.infer<typeof contactSchema>;
export type DealValues = z.infer<typeof dealSchema>;
export type ActivityValues = z.infer<typeof activitySchema>;

export const idOrNull = (v: string) => (v === '' ? null : Number(v));
export const dollars = (v: string) => Number(v.replace(/[$,]/g, ''));

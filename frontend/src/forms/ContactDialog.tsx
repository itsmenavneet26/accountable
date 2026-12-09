import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { api } from '../api/client';
import { useChange, useOrganizations } from '../api/hooks';
import type { Contact, ContactDetail } from '../api/types';
import { Button } from '../components/Button';
import { Dialog, DialogActions } from '../components/Dialog';
import { Field, Input, Select } from '../components/fields';
import { STATUSES } from '../lib/stages';
import { contactSchema, idOrNull, type ContactValues } from './schemas';
import { useAutoFocus } from './useAutoFocus';
import { useKeepSelection } from './useKeepSelection';

interface Props {
  open: boolean;
  onClose: () => void;
  contact?: Contact;
  organizationId?: number;
}

export function ContactDialog({ open, onClose, contact, organizationId }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={contact ? 'Edit contact' : 'Add contact'}
      description={
        contact
          ? `Change the details of ${contact.name}.`
          : 'A person you deal with: a lead, a qualified contact or a customer.'
      }
    >
      {open && <ContactForm contact={contact} organizationId={organizationId} onClose={onClose} />}
    </Dialog>
  );
}

/** The form's starting values: the contact's own, or a new lead in the given organization. */
function contactValues(contact: Contact | undefined, organizationId: number | undefined): ContactValues {
  if (contact) {
    return {
      first_name: contact.first_name,
      last_name: contact.last_name,
      email: contact.email,
      phone: contact.phone,
      job_title: contact.job_title,
      organization_id: String(contact.organization_id ?? organizationId ?? ''),
      status: contact.status,
    };
  }
  return {
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    job_title: '',
    organization_id: String(organizationId ?? ''),
    status: 'lead',
  };
}

function ContactForm({ contact, organizationId, onClose }: Omit<Props, 'open'>) {
  const organizations = useOrganizations();
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: 'onBlur',
    defaultValues: contactValues(contact, organizationId),
  });
  useKeepSelection('organization_id', organizations.data, { getValues, setValue });
  const save = useChange(
    (values: ContactValues) => {
      const body = { ...values, organization_id: idOrNull(values.organization_id) };
      return contact
        ? api<ContactDetail>('PATCH', `/contacts/${contact.id}`, body)
        : api<ContactDetail>('POST', '/contacts', body);
    },
    contact ? 'Contact saved' : 'Contact added',
  );
  const focusFirst = useAutoFocus<HTMLInputElement>();
  const submit = handleSubmit((values) => save.mutate(values, { onSuccess: onClose }));

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form-row">
        <Field label="First name" error={errors.first_name}>
          {(p) => <Input {...p} {...focusFirst(register('first_name'))} />}
        </Field>
        <Field label="Last name" required error={errors.last_name}>
          {(p) => <Input {...p} {...register('last_name')} />}
        </Field>
      </div>
      <Field label="Organization" error={errors.organization_id}>
        {(p) => (
          <Select {...p} {...register('organization_id')}>
            <option value="">No organization</option>
            {organizations.data?.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Job title" error={errors.job_title}>
        {(p) => <Input {...p} {...register('job_title')} />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(p) => <Input {...p} type="email" {...register('email')} />}
      </Field>
      <Field label="Phone" error={errors.phone}>
        {(p) => <Input {...p} type="tel" {...register('phone')} />}
      </Field>
      <Field label="Status" required error={errors.status}>
        {(p) => (
          <Select {...p} {...register('status')}>
            {STATUSES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {contact ? 'Save contact' : 'Add contact'}
        </Button>
      </DialogActions>
    </form>
  );
}

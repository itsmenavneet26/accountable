import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useChange } from '../api/hooks';
import { api } from '../api/client';
import type { Organization, OrganizationDetail } from '../api/types';
import { Button } from '../components/Button';
import { Dialog, DialogActions } from '../components/Dialog';
import { Field, Input, TextArea } from '../components/fields';
import { organizationSchema, type OrganizationValues } from './schemas';
import { useAutoFocus } from './useAutoFocus';

interface Props {
  open: boolean;
  onClose: () => void;
  organization?: Organization;
  onSaved?: (org: OrganizationDetail) => void;
}

export function OrganizationDialog({ open, onClose, organization, onSaved }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={organization ? 'Edit organization' : 'Add organization'}
      description={organization ? `Change the details of ${organization.name}.` : 'A company you do business with.'}
    >
      {open && <OrganizationForm organization={organization} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}

function OrganizationForm({ organization, onClose, onSaved }: Omit<Props, 'open'>) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrganizationValues>({
    resolver: zodResolver(organizationSchema),
    mode: 'onBlur',
    defaultValues: {
      name: organization?.name ?? '',
      industry: organization?.industry ?? '',
      website: organization?.website ?? '',
      notes: organization?.notes ?? '',
    },
  });
  const save = useChange(
    (values: OrganizationValues) =>
      organization
        ? api<OrganizationDetail>('PATCH', `/organizations/${organization.id}`, values)
        : api<OrganizationDetail>('POST', '/organizations', values),
    organization ? 'Organization saved' : 'Organization added',
  );
  const focusFirst = useAutoFocus<HTMLInputElement>();
  const submit = handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: (org) => {
        onClose();
        onSaved?.(org);
      },
    }),
  );

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Name" required error={errors.name}>
        {(p) => <Input {...p} {...focusFirst(register('name'))} />}
      </Field>
      <Field label="Industry" error={errors.industry}>
        {(p) => <Input {...p} {...register('industry')} />}
      </Field>
      <Field label="Website" error={errors.website}>
        {(p) => <Input {...p} {...register('website')} placeholder="company.com" />}
      </Field>
      <Field label="Notes" error={errors.notes}>
        {(p) => <TextArea {...p} {...register('notes')} />}
      </Field>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {organization ? 'Save organization' : 'Add organization'}
        </Button>
      </DialogActions>
    </form>
  );
}

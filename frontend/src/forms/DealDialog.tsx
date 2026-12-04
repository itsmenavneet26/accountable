import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { api } from '../api/client';
import { useChange, useContacts, useOrganizations } from '../api/hooks';
import type { Deal, DealDetail } from '../api/types';
import { Button } from '../components/Button';
import { Dialog, DialogActions } from '../components/Dialog';
import { Field, Input, Select } from '../components/fields';
import { stage, STAGES, type StageKey } from '../lib/stages';
import { dealSchema, dollars, idOrNull, type DealValues } from './schemas';

interface Props {
  open: boolean;
  onClose: () => void;
  deal?: Deal;
  /** Defaults for a new deal, such as the stage of the column it's added in */
  preset?: { stage?: StageKey; organization_id?: number; contact_id?: number };
}

export function DealDialog({ open, onClose, deal, preset }: Props) {
  const presetStage = preset?.stage ? ` It starts at ${stage(preset.stage).name}.` : '';
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={deal ? 'Edit deal' : 'Add deal'}
      description={deal ? `Change the details of ${deal.name}.` : `A potential sale.${presetStage}`}
    >
      {open && <DealForm deal={deal} preset={preset} onClose={onClose} />}
    </Dialog>
  );
}

export function DealForm({ deal, preset, onClose }: Omit<Props, 'open'>) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const initialStage = deal?.stage ?? preset?.stage ?? 'new';
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<DealValues>({
    resolver: zodResolver(dealSchema),
    mode: 'onBlur',
    defaultValues: {
      name: deal?.name ?? '',
      organization_id: String(deal?.organization_id ?? preset?.organization_id ?? ''),
      contact_id: String(deal?.contact_id ?? preset?.contact_id ?? ''),
      stage: initialStage,
      value: deal ? String(deal.value) : '',
      probability: String(deal?.probability ?? stage(initialStage).probability),
      close_date: deal?.close_date ?? '',
    },
  });
  const save = useChange(
    (values: DealValues) => {
      const body = {
        ...values,
        organization_id: idOrNull(values.organization_id),
        contact_id: idOrNull(values.contact_id),
        value: dollars(values.value),
        probability: Number(values.probability),
        close_date: values.close_date || null,
      };
      return deal ? api<DealDetail>('PATCH', `/deals/${deal.id}`, body) : api<DealDetail>('POST', '/deals', body);
    },
    deal ? 'Deal saved' : 'Deal added',
  );
  const submit = handleSubmit((values) => save.mutate(values, { onSuccess: onClose }));
  const stageField = register('stage', {
    onChange: (e) => setValue('probability', String(stage(e.target.value as StageKey).probability)),
  });

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Name" required error={errors.name}>{(p) => <Input {...p} {...register('name')} autoFocus />}</Field>
      <Field label="Organization" error={errors.organization_id}>
        {(p) => (
          <Select {...p} {...register('organization_id')}>
            <option value="">No organization</option>
            {organizations.data?.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Main contact" error={errors.contact_id}>
        {(p) => (
          <Select {...p} {...register('contact_id')}>
            <option value="">No main contact</option>
            {contacts.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.organization_name ? `${c.name}, ${c.organization_name}` : c.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="form-row">
        <Field label="Stage" required error={errors.stage}>
          {(p) => (
            <Select {...p} {...stageField}>
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>{s.name}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Close date" error={errors.close_date}>{(p) => <Input {...p} type="date" {...register('close_date')} />}</Field>
      </div>
      <div className="form-row">
        <Field label="Value in dollars" required error={errors.value}>
          {(p) => <Input {...p} inputMode="decimal" placeholder="12500" {...register('value')} />}
        </Field>
        <Field label="Probability of close (%)" required error={errors.probability} help={errors.probability ? undefined : 'Set by the stage'}>
          {(p) => <Input {...p} inputMode="numeric" {...register('probability')} />}
        </Field>
      </div>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {deal ? 'Save deal' : 'Add deal'}
        </Button>
      </DialogActions>
    </form>
  );
}

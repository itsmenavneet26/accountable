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
import { useAutoFocus } from './useAutoFocus';
import { useKeepSelection } from './useKeepSelection';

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

/** The form's starting values: the deal's own, or a new deal from the preset, at its stage's probability. */
function dealValues(deal: Deal | undefined, preset: Props['preset']): DealValues {
  if (deal) {
    return {
      name: deal.name,
      organization_id: String(deal.organization_id ?? preset?.organization_id ?? ''),
      contact_id: String(deal.contact_id ?? preset?.contact_id ?? ''),
      stage: deal.stage,
      value: String(deal.value),
      probability: String(deal.probability),
      close_date: deal.close_date ?? '',
    };
  }
  const initialStage = preset?.stage ?? 'new';
  return {
    name: '',
    organization_id: String(preset?.organization_id ?? ''),
    contact_id: String(preset?.contact_id ?? ''),
    stage: initialStage,
    value: '',
    probability: String(stage(initialStage).probability),
    close_date: '',
  };
}

function saveDeal(values: DealValues, deal: Deal | undefined) {
  const body = {
    ...values,
    organization_id: idOrNull(values.organization_id),
    contact_id: idOrNull(values.contact_id),
    value: dollars(values.value),
    probability: Number(values.probability),
    close_date: values.close_date || null,
  };
  return deal ? api<DealDetail>('PATCH', `/deals/${deal.id}`, body) : api<DealDetail>('POST', '/deals', body);
}

export function DealForm({ deal, preset, onClose }: Omit<Props, 'open'>) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<DealValues>({
    resolver: zodResolver(dealSchema),
    mode: 'onBlur',
    defaultValues: dealValues(deal, preset),
  });
  useKeepSelection('organization_id', organizations.data, { getValues, setValue });
  useKeepSelection('contact_id', contacts.data, { getValues, setValue });
  const save = useChange((values: DealValues) => saveDeal(values, deal), deal ? 'Deal saved' : 'Deal added');
  const focusFirst = useAutoFocus<HTMLInputElement>();
  const submit = handleSubmit((values) => save.mutate(values, { onSuccess: onClose }));
  const stageField = register('stage', {
    onChange: (e) => setValue('probability', String(stage(e.target.value as StageKey).probability)),
  });

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Name" required error={errors.name}>
        {(p) => <Input {...p} {...focusFirst(register('name'))} />}
      </Field>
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
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Close date" error={errors.close_date}>
          {(p) => <Input {...p} type="date" {...register('close_date')} />}
        </Field>
      </div>
      <div className="form-row">
        <Field label="Value in dollars" required error={errors.value}>
          {(p) => <Input {...p} inputMode="decimal" placeholder="12500" {...register('value')} />}
        </Field>
        <Field
          label="Probability of close (%)"
          required
          error={errors.probability}
          help={errors.probability ? undefined : 'Set by the stage'}
        >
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

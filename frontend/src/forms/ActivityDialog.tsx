import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, Mail, Phone } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { api } from '../api/client';
import { useChange, useClock } from '../api/hooks';
import type { Entry } from '../api/types';
import { Button } from '../components/Button';
import { Dialog, DialogActions } from '../components/Dialog';
import { Field, Input, TextArea } from '../components/fields';
import { activitySchema, type ActivityValues } from './schemas';
import { useAutoFocus } from './useAutoFocus';

const KINDS = [
  { key: 'note', name: 'Note', icon: FileText },
  { key: 'call', name: 'Call', icon: Phone },
  { key: 'email', name: 'Email', icon: Mail },
] as const;

interface Props {
  open: boolean;
  onClose: () => void;
  /** Where a new activity is logged */
  target?: { contact_id: number } | { deal_id: number };
  /** The name of the contact or deal, for the description */
  targetName?: string;
  activity?: Entry;
}

export function ActivityDialog({ open, onClose, target, targetName, activity }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={activity ? 'Edit activity' : 'Log activity'}
      description={
        activity
          ? 'Change what happened, or the follow-up.'
          : `A note, call or email with ${targetName}. Add a follow-up date to see it on the dashboard.`
      }
    >
      {open && <ActivityForm target={target} activity={activity} onClose={onClose} />}
    </Dialog>
  );
}

/** The form's starting values: the activity's own, or a new note at the server's current time. */
function activityValues(activity: Entry | undefined, now: string | undefined): ActivityValues {
  return {
    kind: (activity?.kind as ActivityValues['kind']) ?? 'note',
    description: activity?.description ?? '',
    occurred_at: (activity?.occurred_at ?? now ?? '').slice(0, 16),
    follow_up_date: activity?.follow_up_date ?? '',
    follow_up_done: activity?.follow_up_done ?? false,
  };
}

function saveActivity(values: ActivityValues, activity: Entry | undefined, target: Props['target']) {
  const body = {
    kind: values.kind,
    description: values.description,
    occurred_at: values.occurred_at,
    follow_up_date: values.follow_up_date || null,
  };
  return activity
    ? api<Entry>('PATCH', `/activities/${activity.id}`, {
        ...body,
        follow_up_done: values.follow_up_date ? values.follow_up_done : false,
      })
    : api<Entry>('POST', '/activities', { ...body, ...target });
}

function ActivityForm({ target, activity, onClose }: Omit<Props, 'open' | 'targetName'>) {
  const clock = useClock();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ActivityValues>({
    resolver: zodResolver(activitySchema),
    mode: 'onBlur',
    values: activityValues(activity, clock.data?.now),
    resetOptions: { keepDirtyValues: true },
  });
  const save = useChange(
    (values: ActivityValues) => saveActivity(values, activity, target),
    activity ? 'Activity saved' : 'Activity logged',
  );
  const focusFirst = useAutoFocus<HTMLTextAreaElement>();
  const submit = handleSubmit((values) => save.mutate(values, { onSuccess: onClose }));
  const hasFollowUp = Boolean(useWatch({ control, name: 'follow_up_date' }));

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <span className="field-label" id="kind-label">
          Type
        </span>
        <div className="segmented" role="radiogroup" aria-labelledby="kind-label">
          {KINDS.map(({ key, name, icon: Icon }) => (
            <label key={key}>
              <input type="radio" value={key} {...register('kind')} />
              <Icon strokeWidth={1.75} aria-hidden />
              {name}
            </label>
          ))}
        </div>
      </div>
      <Field label="Description" required error={errors.description}>
        {(p) => <TextArea {...p} {...focusFirst(register('description'))} />}
      </Field>
      <div className="form-row">
        <Field label="When" required error={errors.occurred_at}>
          {(p) => <Input {...p} type="datetime-local" {...register('occurred_at')} />}
        </Field>
        <Field label="Follow-up date" error={errors.follow_up_date} help="Optional">
          {(p) => <Input {...p} type="date" {...register('follow_up_date')} />}
        </Field>
      </div>
      {activity && hasFollowUp && (
        <label className="checkbox">
          <input type="checkbox" {...register('follow_up_done')} />
          Follow-up done
        </label>
      )}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {activity ? 'Save activity' : 'Log activity'}
        </Button>
      </DialogActions>
    </form>
  );
}

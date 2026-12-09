// TanStack Query hooks. After any change every query is marked stale, so every screen stays in step.
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { moveCard } from '../lib/board';
import { stage, type StageKey } from '../lib/stages';
import { api } from './client';
import type {
  Board,
  Clock,
  Contact,
  ContactDetail,
  Dashboard,
  Deal,
  DealDetail,
  Entry,
  Impact,
  Organization,
  OrganizationDetail,
} from './types';

export type RecordKind = 'organizations' | 'contacts' | 'deals';

export const useOrganizations = () =>
  useQuery({ queryKey: ['organizations'], queryFn: () => api<Organization[]>('GET', '/organizations') });
export const useContacts = () =>
  useQuery({ queryKey: ['contacts'], queryFn: () => api<Contact[]>('GET', '/contacts') });
export const useDeals = () => useQuery({ queryKey: ['deals'], queryFn: () => api<Deal[]>('GET', '/deals') });
export const usePipeline = () => useQuery({ queryKey: ['pipeline'], queryFn: () => api<Board>('GET', '/pipeline') });
export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('GET', '/dashboard') });
export const useClock = () =>
  useQuery({ queryKey: ['clock'], queryFn: () => api<Clock>('GET', '/clock'), staleTime: 60_000 });

export const useOrganization = (id: number) =>
  useQuery({ queryKey: ['organizations', id], queryFn: () => api<OrganizationDetail>('GET', `/organizations/${id}`) });
export const useContact = (id: number) =>
  useQuery({ queryKey: ['contacts', id], queryFn: () => api<ContactDetail>('GET', `/contacts/${id}`) });
export const useDeal = (id: number) =>
  useQuery({ queryKey: ['deals', id], queryFn: () => api<DealDetail>('GET', `/deals/${id}`) });

export const useDeleteImpact = (kind: RecordKind, id: number | null) =>
  useQuery({
    queryKey: [kind, id, 'delete-impact'],
    queryFn: () => api<Impact>('GET', `/${kind}/${id}/delete-impact`),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
  });

/** Mark every query stale and refetch the ones on screen, except the clock and any that are left out. */
function refreshAll(client: QueryClient, leaveOut: (key: readonly unknown[]) => boolean = () => false) {
  return client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'clock' && !leaveOut(q.queryKey) });
}

/** A change that refreshes every screen and confirms itself with a toast. */
export function useChange<TInput, TResult = unknown>(
  call: (input: TInput) => Promise<TResult>,
  confirm?: string | ((result: TResult, input: TInput) => string),
  leaveOut?: (key: readonly unknown[], input: TInput) => boolean,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: call,
    onSuccess: async (result, input) => {
      await refreshAll(client, leaveOut && ((key) => leaveOut(key, input)));
      if (confirm) toast.success(typeof confirm === 'string' ? confirm : confirm(result, input));
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useDelete(kind: RecordKind, label: string) {
  // The deleted record's own queries would only find it gone, so they aren't refetched.
  return useChange(
    (id: number) => api<void>('DELETE', `/${kind}/${id}`),
    `${label} deleted`,
    (key, id) => key[0] === kind && key[1] === id,
  );
}

export function useMarkDone() {
  return useChange(
    (entry: Entry) => api<Entry>('PATCH', `/activities/${entry.id}`, { follow_up_done: true }),
    'Follow-up marked done',
  );
}

export function useDeleteActivity() {
  return useChange((id: number) => api<void>('DELETE', `/activities/${id}`), 'Activity deleted');
}

export function useChangeStage() {
  return useChange(
    ({ id, to }: { id: number; to: StageKey }) => api<DealDetail>('PATCH', `/deals/${id}`, { stage: to }),
    (_r, { to }) => `Deal moved to ${stage(to).name}`,
  );
}

export interface Move {
  id: number;
  to: StageKey;
  index: number;
  changedStage: boolean;
}

/**
 * A pipeline move: the board changes at once, then the server's board replaces it.
 * When moves overlap, no single reply knows the whole board, so the board is fetched again once they've all settled.
 */
export function useMoveDeal() {
  const client = useQueryClient();
  const pending = useRef({ count: 0, overlapped: false });
  const mutation = useMutation({
    mutationFn: (move: Move) => api<Board>('POST', `/deals/${move.id}/move`, { stage: move.to, index: move.index }),
    onMutate: async (move) => {
      pending.current.count += 1;
      if (pending.current.count > 1) pending.current.overlapped = true;
      await client.cancelQueries({ queryKey: ['pipeline'] });
      const before = client.getQueryData<Board>(['pipeline']);
      if (before) client.setQueryData(['pipeline'], moveCard(before, move.id, move.to, move.index));
      return { before };
    },
    onSuccess: (board, move) => {
      if (!pending.current.overlapped) client.setQueryData(['pipeline'], board);
      refreshAll(client, (key) => key[0] === 'pipeline');
      if (move.changedStage) toast.success(`Deal moved to ${stage(move.to).name}`);
    },
    onSettled: () => {
      pending.current.count -= 1;
      if (pending.current.count === 0 && pending.current.overlapped) {
        pending.current.overlapped = false;
        client.invalidateQueries({ queryKey: ['pipeline'] });
      }
    },
    onError: (error, move, context) => {
      // Rolling back an overlapped move would also undo the others; the refetch in onSettled puts it right.
      if (context?.before && !pending.current.overlapped) client.setQueryData(['pipeline'], context.before);
      toast.error(`The deal couldn't be moved. ${error.message}`, {
        action: { label: 'Try again', onClick: () => mutation.mutate(move) },
      });
    },
  });
  return mutation;
}

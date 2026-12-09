import { Minus, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useDashboard } from '../api/hooks';
import type { Dashboard as Figures } from '../api/types';
import { Button } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { Panel } from '../components/Panel';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { DealDialog } from '../forms/DealDialog';
import { money, shortMoney } from '../lib/format';
import { stage } from '../lib/stages';
import { ClosedChart, RevenueChart } from './dashboard/charts';
import { FollowUps, RecentActivity } from './dashboard/Lists';

export function Dashboard() {
  const dashboard = useDashboard();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="How sales are going, and what needs doing next."
        action={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Add deal
          </Button>
        }
      />
      {dashboard.isPending ? (
        <Loading />
      ) : dashboard.isError ? (
        <Panel>
          <ErrorState
            message={`The dashboard couldn't be loaded. ${dashboard.error.message}`}
            onRetry={() => dashboard.refetch()}
          />
        </Panel>
      ) : (
        <Panels figures={dashboard.data} />
      )}
      <DealDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function Loading() {
  return (
    <div className="grid-12" role="status" aria-label="Loading">
      <div className="panel span-12">
        <Skeleton height={380} />
      </div>
      <div className="panel span-7">
        <Skeleton height={300} />
      </div>
      <div className="panel span-5">
        <Skeleton height={300} />
      </div>
    </div>
  );
}

function Trend({ now, before }: { now: number; before: number }) {
  if (!before) return null;
  const change = Math.round(((now - before) / before) * 100);
  const Icon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;
  const text = change > 0 ? `Up ${change}%` : change < 0 ? `Down ${-change}%` : 'The same as';
  return (
    <div className={`trend t-small${change < 0 ? ' down' : ''}`}>
      <Icon strokeWidth={1.75} aria-hidden />
      {text} {change === 0 ? '' : 'on '}the 12 months before
    </div>
  );
}

function Panels({ figures: f }: { figures: Figures }) {
  const hasRevenue = f.months.some((m) => m.revenue > 0);
  const hasClosed = f.months.some((m) => m.won + m.lost > 0);
  const hasFunnel = f.funnel[0].value > 0;
  return (
    <div className="grid-12 even">
      <section className="panel span-12 hero" aria-label="Revenue won">
        <div>
          <h2 className="t-section">Revenue won</h2>
          <p className="t-small muted" style={{ marginTop: 'var(--space-1)' }}>
            The last 12 months, by the month each deal closed.
          </p>
          <div className="hero-figure" data-testid="revenue-won">
            {money(f.revenue_won)}
          </div>
          <Trend now={f.revenue_won} before={f.revenue_won_previous} />
          <div className="sub-figures">
            <Figure label="Open pipeline" value={money(f.open_pipeline)} testId="open-pipeline" />
            <Figure label="Expected revenue" value={money(f.expected_revenue)} testId="expected-revenue" />
            <Figure label="Deals won" value={String(f.deals_won)} testId="deals-won" />
            <Figure
              label="Overdue follow-ups"
              value={String(f.overdue_follow_ups)}
              testId="overdue-follow-ups"
              alert={f.overdue_follow_ups > 0}
            />
          </div>
        </div>
        {hasRevenue ? (
          <RevenueChart months={f.months} />
        ) : (
          <EmptyState line="Revenue won each month will show here once you win your first deal." />
        )}
      </section>

      <Panel
        title="Sales funnel"
        description="Value of deals that reached each stage. Lost deals are left out."
        className="span-7"
      >
        {hasFunnel ? (
          <Funnel funnel={f.funnel} />
        ) : (
          <EmptyState compact line="How much value reaches each stage will show here once you add deals." />
        )}
      </Panel>
      <Panel
        title="Deals closed"
        description="Deals won and lost each month."
        className="span-5"
        aside={
          <div className="chart-legend t-small" aria-hidden>
            <span>
              <i style={{ background: 'var(--primary)' }} />
              Won
            </span>
            <span>
              <i style={{ background: 'var(--tertiary)' }} />
              Lost
            </span>
          </div>
        }
      >
        {hasClosed ? (
          <ClosedChart months={f.months} />
        ) : (
          <EmptyState compact line="Deals won and lost each month will show here." />
        )}
      </Panel>

      <Panel title="Follow-ups" description="Overdue first, then the next 14 days." className="span-6">
        <FollowUps entries={f.follow_ups} />
      </Panel>
      <Panel
        title="Recent activity"
        description="The latest calls, emails, notes and stage changes."
        className="span-6"
      >
        <RecentActivity entries={f.recent_activity} />
      </Panel>
    </div>
  );
}

function Figure({ label, value, testId, alert }: { label: string; value: string; testId: string; alert?: boolean }) {
  return (
    <div>
      <span className="t-label muted">{label}</span>
      <span className={`num figure${alert ? ' alert-ink' : ''}`} data-testid={testId}>
        {value}
      </span>
    </div>
  );
}

function Funnel({ funnel }: { funnel: Figures['funnel'] }) {
  const max = funnel[0].value;
  return (
    <div role="list" aria-label="Sales funnel">
      {funnel.map((step, i) => (
        <div className="funnel-row" role="listitem" key={step.stage} data-stage={step.stage}>
          <div className="funnel-label t-small">
            <span>{stage(step.stage).name}</span>
            <span>
              <span className="num">{shortMoney(step.value)}</span>
              {step.share_of_previous !== null && (
                <span className="muted share">
                  {step.share_of_previous}% of {stage(funnel[i - 1].stage).name}
                </span>
              )}
            </span>
          </div>
          <div className="funnel-track">
            <span
              className="funnel-bar"
              style={{ width: `${max ? (step.value / max) * 100 : 0}%`, background: stage(step.stage).fill }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

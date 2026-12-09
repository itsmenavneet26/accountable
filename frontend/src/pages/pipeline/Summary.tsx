import type { Board } from '../../api/types';
import { money, percent } from '../../lib/format';
import { isOpen, stage } from '../../lib/stages';

/** Open pipeline and expected revenue, beside the open value split by stage. */
export function Summary({ board }: { board: Board }) {
  const open = board.columns.filter((c) => isOpen(c.stage) && c.total > 0);
  return (
    <section className="panel pipeline-summary" aria-label="Open pipeline">
      <div className="summary-figures">
        <div>
          <span className="t-label muted">Open pipeline</span>
          <span className="num figure" data-testid="board-total">
            {money(board.open_total)}
          </span>
        </div>
        <div>
          <span className="t-label muted">Expected revenue</span>
          <span className="num figure" data-testid="board-expected">
            {money(board.open_expected)}
          </span>
        </div>
      </div>
      <div className="split-wrap">
        {open.length > 0 ? (
          <>
            <div
              className="split"
              role="img"
              aria-label={open.map((c) => `${c.name} ${percent((c.total / board.open_total) * 100)}`).join(', ')}
            >
              {open.map((c) => (
                <span key={c.stage} style={{ flex: c.total, background: stage(c.stage).fill }} />
              ))}
            </div>
            <div className="split-legend t-small" aria-hidden>
              {open.map((c) => (
                <span key={c.stage} style={{ flex: c.total }}>
                  <span className="muted">{c.name}</span>
                  <span className="num">{percent((c.total / board.open_total) * 100)}</span>
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="muted">No open deals yet. Add one to see where your pipeline value sits.</p>
        )}
      </div>
    </section>
  );
}

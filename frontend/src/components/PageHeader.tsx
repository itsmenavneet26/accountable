import type { ReactNode } from 'react';

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1 className="t-page">{title}</h1>
        {description && <p className="desc">{description}</p>}
      </div>
      {action}
    </header>
  );
}

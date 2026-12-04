import type { HTMLAttributes, ReactNode } from 'react';

interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: string;
  description?: ReactNode;
  aside?: ReactNode;
}

/** A white panel with the brand's heading and description pair. */
export function Panel({ title, description, aside, className = '', children, ...rest }: PanelProps) {
  return (
    <section className={`panel ${className}`} aria-label={title} {...rest}>
      {title && (
        <div className={`panel-head${aside ? ' row' : ''}`}>
          <div>
            <h2 className="t-section">{title}</h2>
            {description && <p className="desc">{description}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

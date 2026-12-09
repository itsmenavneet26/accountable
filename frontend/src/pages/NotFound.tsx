import { Link } from 'react-router';
import { PageHeader } from '../components/PageHeader';

export function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" description="This page doesn't exist. It may have been deleted." />
      <Link className="link" to="/">
        Go to the dashboard
      </Link>
    </>
  );
}

import * as Tooltip from '@radix-ui/react-tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { Layout } from './components/Layout';
import { ContactPage } from './pages/ContactPage';
import { Contacts } from './pages/Contacts';
import { Dashboard } from './pages/Dashboard';
import { DealPage } from './pages/DealPage';
import { Deals } from './pages/Deals';
import { NotFound } from './pages/NotFound';
import { OrganizationPage } from './pages/OrganizationPage';
import { Organizations } from './pages/Organizations';
import { Pipeline } from './pages/Pipeline';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/organizations', element: <Organizations /> },
      { path: '/organizations/:id', element: <OrganizationPage /> },
      { path: '/contacts', element: <Contacts /> },
      { path: '/contacts/:id', element: <ContactPage /> },
      { path: '/deals', element: <Deals /> },
      { path: '/deals/:id', element: <DealPage /> },
      { path: '/pipeline', element: <Pipeline /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Tooltip.Provider delayDuration={300}>
        <RouterProvider router={router} />
        <Toaster
          position="bottom-right"
          duration={4000}
          toastOptions={{ unstyled: true, classNames: { toast: 'toast' } }}
        />
      </Tooltip.Provider>
    </QueryClientProvider>
  );
}

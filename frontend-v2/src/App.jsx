import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useSession } from './context/SessionContext';
import { ActionsProvider } from './context/ActionsContext';
import { AppShell, Page } from './components/layout/AppShell';
import WelcomePage from './pages/WelcomePage';
import VerifyPage from './pages/VerifyPage';
import HomePage from './pages/HomePage';
import CustomersPage from './pages/CustomersPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import KhataPage from './pages/KhataPage';
import AssistantPage from './pages/AssistantPage';
import RemindersPage from './pages/RemindersPage';
import SettingsPage from './pages/SettingsPage';

function RequireSession({ children }) {
  const { session } = useSession();
  return session ? children : <Navigate to="/welcome" replace />;
}

function NotFound() {
  return (
    <Page className="items-start">
      <h1 className="font-serif text-4xl font-semibold text-ink">This page isn&apos;t in the khata.</h1>
      <Link to="/" className="font-medium text-primary hover:underline">Back to home</Link>
    </Page>
  );
}

export default function App() {
  const { session } = useSession();
  return (
    <Routes>
      <Route path="/welcome" element={session ? <Navigate to="/" replace /> : <WelcomePage />} />
      <Route path="/verify" element={session ? <Navigate to="/" replace /> : <VerifyPage />} />
      <Route
        element={
          <RequireSession>
            <ActionsProvider>
              <AppShell />
            </ActionsProvider>
          </RequireSession>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="khata" element={<KhataPage />} />
        <Route path="ledger" element={<KhataPage />} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route path="reminders" element={<RemindersPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.js";
import AppShell from "./components/layout/AppShell.js";
import LoginPage from "./pages/Login/LoginPage.js";
import DashboardPage from "./pages/Dashboard/DashboardPage.js";
import LostItemsPage from "./pages/LostItems/LostItemsPage.js";
import FoundItemsPage from "./pages/FoundItems/FoundItemsPage.js";
import ClaimsPage from "./pages/Claims/ClaimsPage.js";
import MatchesPage from "./pages/Matches/MatchesPage.js";
import NotificationsPage from "./pages/Notifications/NotificationsPage.js";
import UserManagementPage from "./pages/Admin/UserManagementPage.js";
import AdminPage from "./pages/Admin/AdminPage.js";
import AdminShell from "./components/layout/AdminShell.js";


function LoadingScreen() {
  return (
    <main className="loading-screen">
      <div className="loading-spinner" />
      <p>Checking authentication...</p>
    </main>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <section className="placeholder-page">
      <p className="eyebrow">Coming next</p>
      <h1>{title}</h1>
      <p>This section will be implemented in the next frontend stage.</p>
    </section>
  );
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkAdminAccess() {
      if (!user) {
        if (active) {
          setIsAdmin(false);
          setChecking(false);
        }
        return;
      }

      try {
        const tokenResult = await user.getIdTokenResult();
        const admin = tokenResult.claims.admin === true;

        if (active) {
          setIsAdmin(admin);
        }
      } catch (error) {
        console.error("Unable to verify administrator access.", error);

        if (active) {
          setIsAdmin(false);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void checkAdminAccess();

    return () => {
      active = false;
    };
  }, [user]);

  if (checking) {
    return <LoadingScreen />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

    return (
    <AdminShell>
      {children}
    </AdminShell>
  );
}

function AuthenticatedRoutes() {
  return (
    <Routes>
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminPage />
          </AdminRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <AdminRoute>
            <UserManagementPage />
          </AdminRoute>
        }
      />
      <Route
        path="*"
        element={
          <AppShell>
            <Routes>
              <Route path="/" element={<DashboardPage />} />

              <Route
                path="/lost"
                element={<LostItemsPage />}
              />

              <Route
                path="/found"
                element={<FoundItemsPage />}
              />

              <Route
                path="/claims"
                element={<ClaimsPage />}
              />

              <Route
                path="/matches"
                element={<MatchesPage />}
              />

              <Route
                path="/notifications"
                element={<NotificationsPage />}
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        }
      />
    </Routes>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <LoginPage />;
  }

  return <AuthenticatedRoutes />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
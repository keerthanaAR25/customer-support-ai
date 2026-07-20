import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { useOnlineStatus } from "./hooks/useOnlineStatus";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ChatPage from "./pages/ChatPage";
import ThemeToggle from "./components/ThemeToggle";
import ErrorBoundary, { OfflineBanner } from "./components/ErrorBoundary";

// Performance: Admin & Analytics are admin-only and heavier (recharts, extra
// panels) — code-split so guests/regular users never download that JS.
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AnalyticsDashboard = lazy(() => import("./pages/AnalyticsDashboard"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

function PageSkeleton() {
  return (
    <div className="content-scroll">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-[104px] rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse-soft" />
        ))}
      </div>
    </div>
  );
}

function Shell({ children }) {
  const { user, logout } = useAuth();
  const isOnline = useOnlineStatus();
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand">
          <span className="brand-dot" /> Nova Support
        </div>
        <nav role="navigation" aria-label="Primary">
          <NavLink to="/chat" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} aria-label="Chat">
            💬 Chat
          </NavLink>
          {user?.isAdmin && (
            <>
              <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} aria-label="Knowledge Base and Tickets">
                🗂️ Knowledge Base &amp; Tickets
              </NavLink>
              <NavLink to="/analytics" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} aria-label="Analytics">
                📊 Analytics
              </NavLink>
              <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} aria-label="Settings">
                ⚙️ Settings
              </NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-footer">
          <ThemeToggle />
          {user ? (
            <>
              signed in as {user.name}
              <button className="nav-item" style={{ marginTop: 8 }} onClick={logout} aria-label="Log out">Log out</button>
            </>
          ) : (
            <>
              guest session
              <NavLink to="/login" className="nav-item" style={{ marginTop: 8, display: "block" }} aria-label="Log in">Log in</NavLink>
            </>
          )}
        </div>
      </aside>
      <div className="main-area">
        {!isOnline && <OfflineBanner />}
        <ErrorBoundary>{children}</ErrorBoundary>
      </div>
    </div>
  );
}

function RequireAdmin({ children }) {
  const { user } = useAuth();
  if (!user?.isAdmin) return <Navigate to="/chat" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/chat" element={<Shell><ChatPage /></Shell>} />
      <Route
        path="/admin"
        element={
          <Shell>
            <RequireAdmin>
              <Suspense fallback={<PageSkeleton />}>
                <AdminDashboard />
              </Suspense>
            </RequireAdmin>
          </Shell>
        }
      />
      <Route
        path="/analytics"
        element={
          <Shell>
            <RequireAdmin>
              <Suspense fallback={<PageSkeleton />}>
                <AnalyticsDashboard />
              </Suspense>
            </RequireAdmin>
          </Shell>
        }
      />
      <Route
        path="/settings"
        element={
          <Shell>
            <RequireAdmin>
              <Suspense fallback={<PageSkeleton />}>
                <SettingsPage />
              </Suspense>
            </RequireAdmin>
          </Shell>
        }
      />
      <Route path="*" element={<Navigate to="/chat" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}


import {
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./auth/AuthContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

const navigation = [
  { label: "Overview", path: "/dashboard", icon: "▦", end: true },
  { label: "Events", path: "/dashboard/events", icon: "◷" },
  { label: "Landing Pages", path: "/dashboard/landing-pages", icon: "▤" },
  { label: "Registrations", path: "/dashboard/registrations", icon: "♙" },
  { label: "Settings", path: "/dashboard/settings", icon: "⚙" },
];

function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-10 text-center">Loading your account...</div>;
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="flex w-full flex-col border-r border-slate-200 bg-white md:fixed md:inset-y-0 md:w-64">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-lg font-bold text-white">
            E
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            EventFlow
          </span>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-violet-50 text-violet-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }
              >
                <span className="w-5 text-center text-base">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-200 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 font-semibold text-violet-700">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {user?.name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {user?.organization.name}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="mt-3 w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 md:ml-64">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <p className="text-sm font-medium text-slate-500">
            Event Management Platform
          </p>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
            {user?.name.charAt(0).toUpperCase()}
          </div>
        </header>

        <main className="p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function OverviewPage() {
  const statistics = [
    { label: "Total Events", value: "—", description: "All created events" },
    { label: "Published Events", value: "—", description: "Currently published" },
    { label: "Registrations", value: "—", description: "Total participants" },
    { label: "Draft Events", value: "—", description: "Work in progress" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your events and track registrations.
          </p>
        </div>

        <NavLink
          to="/dashboard/events"
          className="inline-flex items-center justify-center rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          + Create Event
        </NavLink>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((statistic) => (
          <div
            key={statistic.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">
              {statistic.label}
            </p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {statistic.value}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              {statistic.description}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recent Events
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your recently created events will appear here.
            </p>
          </div>
          <NavLink
            to="/dashboard/events"
            className="text-sm font-semibold text-violet-600 hover:text-violet-700"
          >
            View all events →
          </NavLink>
        </div>

        <div className="mt-6 rounded-lg border border-dashed border-slate-300 px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-violet-50 text-2xl text-violet-600">
            ◷
          </div>
          <h3 className="mt-4 font-semibold text-slate-800">
            No events displayed yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Your event data will appear here once we connect the dashboard API.
          </p>
        </div>
      </section>
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {title}
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        This section will be implemented in an upcoming development milestone.
      </p>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="events" element={<PlaceholderPage title="Events" />} />
          <Route
            path="landing-pages"
            element={<PlaceholderPage title="Landing Pages" />}
          />
          <Route
            path="registrations"
            element={<PlaceholderPage title="Registrations" />}
          />
          <Route
            path="settings"
            element={<PlaceholderPage title="Settings" />}
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;

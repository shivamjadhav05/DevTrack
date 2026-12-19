import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Layers } from "lucide-react";
import { useAuth } from "./authContext";

// Full-page loading state while a saved session is being checked
export function AuthLoading() {
  return (
    <div className="auth-page">
      <div className="auth-loading" role="status">
        <span className="logo-icon">
          <Layers size={24} strokeWidth={2.2} />
        </span>
        <p>Loading DevTrack...</p>
      </div>
    </div>
  );
}

// Only renders its routes for logged-in users; others go to /login.
// The page they wanted is remembered and opened after login.
export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthLoading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

// Login and register pages: logged-in users are sent on to the page they
// originally asked for (remembered by ProtectedRoute), or the dashboard.
// This also handles the redirect right after a successful login.
export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthLoading />;
  if (user) {
    const from = location.state?.from;
    const target = from ? `${from.pathname}${from.search || ""}` : "/dashboard";
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}

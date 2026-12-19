import { useState } from "react";
import { Link } from "react-router-dom";
import { Layers, Mail, Lock, CircleAlert, LoaderCircle } from "lucide-react";
import { useAuth } from "../auth/authContext";
import { getApiError } from "../services/api";
import "../auth/Auth.css";

export default function LoginPage() {
  const { login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState({ message: "", fields: {} });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError({ message: "", fields: {} });
    setIsSubmitting(true);

    try {
      // On success the user is set, and PublicOnlyRoute redirects to the
      // page they originally wanted (or the dashboard)
      await login(form.email, form.password);
    } catch (err) {
      setError(getApiError(err, "Login failed. Please try again."));
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="logo-icon">
            <Layers size={20} strokeWidth={2.2} />
          </span>
          <h2>DevTrack</h2>
        </div>

        <h1>Welcome back</h1>
        <p className="auth-subtitle">Log in to manage your projects, tasks and deployments.</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {error.message && (
            <div className="auth-error" role="alert">
              <CircleAlert size={16} />
              <span>{error.message}</span>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="login-email">Email</label>
            <div className="auth-input">
            <Mail size={16} />
            <input
              id="login-email"
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              className={error.fields.email ? "has-error" : ""}
              required
              autoFocus
            />
            </div>
            {error.fields.email && <span className="auth-field-error">{error.fields.email}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <div className="auth-input">
            <Lock size={16} />
            <input
              id="login-password"
              name="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              className={error.fields.password ? "has-error" : ""}
              required
            />
            </div>
            {error.fields.password && <span className="auth-field-error">{error.fields.password}</span>}
          </div>

          <button type="submit" className="primary-button auth-submit" disabled={isSubmitting}>
            {isSubmitting && <LoaderCircle size={16} className="spin" />}
            {isSubmitting ? "Logging in..." : "Log In"}
          </button>
        </form>

        <p className="auth-switch">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}

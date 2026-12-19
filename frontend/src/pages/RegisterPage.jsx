import { useState } from "react";
import { Link } from "react-router-dom";
import { Layers, UserRound, Mail, Lock, ShieldCheck, CircleAlert, LoaderCircle } from "lucide-react";
import { useAuth } from "../auth/authContext";
import { getApiError } from "../services/api";
import "../auth/Auth.css";

const PASSWORD_MIN_LENGTH = 8;

export default function RegisterPage() {
  const { register } = useAuth();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState({ message: "", fields: {} });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();

    // Quick checks before calling the server (the server validates too)
    const fields = {};
    if (form.password.length < PASSWORD_MIN_LENGTH) {
      fields.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
    }
    if (form.password !== form.confirmPassword) {
      fields.confirmPassword = "Passwords do not match";
    }
    if (Object.keys(fields).length > 0) {
      setError({ message: "", fields });
      return;
    }

    setError({ message: "", fields: {} });
    setIsSubmitting(true);

    try {
      // On success the user is set and PublicOnlyRoute opens the dashboard
      await register(form.name, form.email, form.password);
    } catch (err) {
      setError(getApiError(err, "Registration failed. Please try again."));
      setIsSubmitting(false);
    }
  }

  const fieldError = (name) =>
    error.fields[name] && <span className="auth-field-error">{error.fields[name]}</span>;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="logo-icon">
            <Layers size={20} strokeWidth={2.2} />
          </span>
          <h2>DevTrack</h2>
        </div>

        <h1>Create your account</h1>
        <p className="auth-subtitle">Start tracking your projects, tasks and deployments.</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {error.message && (
            <div className="auth-error" role="alert">
              <CircleAlert size={16} />
              <span>{error.message}</span>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="register-name">Full Name</label>
            <div className="auth-input">
              <UserRound size={16} />
              <input
                id="register-name"
                name="name"
                type="text"
                placeholder="Enter your name"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                className={error.fields.name ? "has-error" : ""}
                required
                autoFocus
              />
            </div>
            {fieldError("name")}
          </div>

          <div className="auth-field">
            <label htmlFor="register-email">Email</label>
            <div className="auth-input">
              <Mail size={16} />
              <input
                id="register-email"
                name="email"
                type="email"
                placeholder="you@company.com"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                className={error.fields.email ? "has-error" : ""}
                required
              />
            </div>
            {fieldError("email")}
          </div>

          <div className="auth-field">
            <label htmlFor="register-password">Password</label>
            <div className="auth-input">
              <Lock size={16} />
              <input
                id="register-password"
                name="password"
                type="password"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                className={error.fields.password ? "has-error" : ""}
                required
              />
            </div>
            {fieldError("password")}
          </div>

          <div className="auth-field">
            <label htmlFor="register-confirm">Confirm Password</label>
            <div className="auth-input">
              <ShieldCheck size={16} />
              <input
                id="register-confirm"
                name="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                className={error.fields.confirmPassword ? "has-error" : ""}
                required
              />
            </div>
            {fieldError("confirmPassword")}
          </div>

          <button type="submit" className="primary-button auth-submit" disabled={isSubmitting}>
            {isSubmitting && <LoaderCircle size={16} className="spin" />}
            {isSubmitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

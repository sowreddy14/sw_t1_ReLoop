import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  ReLoopMark,
  ShieldIcon,
} from '../components/Icons.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordStrength(password) {
  if (!password) return { label: '', score: 0, barClass: 'bg-slate-200' };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak', score: 1, barClass: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', score: 2, barClass: 'bg-amber-500' };
  if (score === 3) return { label: 'Good', score: 3, barClass: 'bg-emerald-500' };
  return { label: 'Strong', score: 4, barClass: 'bg-forest-700' };
}

export default function AuthPage({ initialMode }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, login, register } = useAuth();

  const resolvedInitialMode =
    initialMode || (searchParams.get('mode') === 'register' ? 'register' : 'login');

  const [mode, setMode] = useState(resolvedInitialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(resolvedInitialMode);
    setFieldErrors({});
    setServerError('');
  }, [resolvedInitialMode]);

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setFieldErrors({});
    setServerError('');
    navigate(nextMode === 'register' ? '/register' : '/login', { replace: true });
  };

  const validate = () => {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (mode === 'register') {
      if (trimmedName.length < 2) {
        errors.name = 'Name must be at least 2 characters.';
      } else if (trimmedName.length > 120) {
        errors.name = 'Name must be 120 characters or fewer.';
      }
    }

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (mode === 'login') {
      if (!password) {
        errors.password = 'Password is required.';
      }
    } else {
      if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      } else if (password.length > 100) {
        errors.password = 'Password must be 100 characters or fewer.';
      }
      if (confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match.';
      }
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
        });
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(
        getApiErrorMessage(
          err,
          mode === 'login'
            ? 'Unable to sign in. Please check your credentials.'
            : 'Unable to create your account. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isRegister = mode === 'register';
  const passwordStrength = getPasswordStrength(password);

  return (
    <div className="hero-grid flex min-h-[calc(100vh-4.25rem)] items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft lg:grid-cols-12">
        {/* Left brand panel */}
        <aside className="flex flex-col justify-between bg-forest-950 p-8 text-white sm:p-10 lg:col-span-5">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-lg text-white transition-opacity hover:opacity-90"
            >
              <ReLoopMark className="h-9 w-9" />
              <span className="text-xl font-bold tracking-tight">ReLoop</span>
            </Link>

            <h1 className="mt-8 font-display text-3xl font-semibold leading-tight text-white">
              {isRegister
                ? 'Join your campus reuse community.'
                : 'Welcome back to your campus exchange.'}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
              Donate usable essentials for free or list them at fixed prices—without buried chats
              or conflicting claims.
            </p>

            <ul className="mt-8 space-y-4 text-sm text-emerald-50/90">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
                  <ShieldIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-semibold text-white">JWT + bcrypt authentication</p>
                  <p className="text-xs text-emerald-100/75">
                    Passwords are hashed with bcrypt and sessions use signed tokens.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
                  <LockIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-semibold text-white">Conflict-free reservations</p>
                  <p className="text-xs text-emerald-100/75">
                    Row-level locking guarantees one accepted requester per item.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
                  <CheckCircleIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-semibold text-white">STUDENT &amp; ADMIN access</p>
                  <p className="text-xs text-emerald-100/75">
                    Role-based permissions protect dashboards, listings, and exchanges.
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="mt-10 border-t border-white/10 pt-5 text-xs text-emerald-100/70">
            <p className="font-semibold text-emerald-200">Team Doomforge &middot; The Apollo University</p>
            <p className="mt-1">Sprint 1 – DevOps Implementation &middot; v2.0</p>
          </div>
        </aside>

        {/* Right form panel */}
        <section className="p-6 sm:p-10 lg:col-span-7" aria-label="Authentication form">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              className="text-xs font-semibold text-slate-500 transition-colors hover:text-forest-800"
            >
              &larr; Back to ReLoop
            </Link>
            <span className="rounded-full bg-forest-50 px-2.5 py-1 text-[11px] font-semibold text-forest-800 ring-1 ring-inset ring-forest-200">
              {isRegister ? 'STUDENT role' : 'Secure sign in'}
            </span>
          </div>

          {/* Mode tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              id="tab-login"
              aria-selected={!isRegister}
              aria-controls="auth-form-panel"
              onClick={() => switchMode('login')}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                !isRegister
                  ? 'bg-white text-forest-950 shadow-sm'
                  : 'text-slate-600 hover:text-ink'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              id="tab-register"
              aria-selected={isRegister}
              aria-controls="auth-form-panel"
              onClick={() => switchMode('register')}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                isRegister
                  ? 'bg-white text-forest-950 shadow-sm'
                  : 'text-slate-600 hover:text-ink'
              }`}
            >
              Create Account
            </button>
          </div>

          <div
            id="auth-form-panel"
            role="tabpanel"
            aria-labelledby={isRegister ? 'tab-register' : 'tab-login'}
            className="mt-7"
          >
            <h2 className="text-2xl font-bold tracking-tight text-forest-950">
              {isRegister ? 'Create your student account' : 'Sign in to ReLoop'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {isRegister
                ? 'Register with your campus email to start sharing and discovering essentials.'
                : 'Enter your registered email and password to continue.'}
            </p>

            {serverError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              {isRegister && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-semibold text-ink">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g. Ananya Rao"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                    className={`mt-1.5 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink placeholder:text-slate-400 transition-colors ${
                      fieldErrors.name
                        ? 'border-rose-400 bg-rose-50/40'
                        : 'border-slate-300 hover:border-slate-400'
                    }`}
                  />
                  {fieldErrors.name && (
                    <p id="auth-name-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-semibold text-ink">
                  Email address
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="student@apollo.edu"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                  className={`mt-1.5 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink placeholder:text-slate-400 transition-colors ${
                    fieldErrors.email
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-slate-300 hover:border-slate-400'
                  }`}
                />
                {fieldErrors.email && (
                  <p id="auth-email-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-semibold text-ink">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                    className={`block w-full rounded-xl border bg-white py-2.5 pl-4 pr-11 text-sm text-ink placeholder:text-slate-400 transition-colors ${
                      fieldErrors.password
                        ? 'border-rose-400 bg-rose-50/40'
                        : 'border-slate-300 hover:border-slate-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-forest-800"
                  >
                    {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                  </button>
                </div>

                {isRegister && password && (
                  <div className="mt-2" aria-live="polite">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full transition-colors ${
                            passwordStrength.score >= step
                              ? passwordStrength.barClass
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      Password strength:{' '}
                      <span className="text-ink">{passwordStrength.label}</span>
                    </p>
                  </div>
                )}

                {fieldErrors.password && (
                  <p id="auth-password-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-sm font-semibold text-ink"
                  >
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) {
                        setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={
                      fieldErrors.confirmPassword ? 'auth-confirm-password-error' : undefined
                    }
                    className={`mt-1.5 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink placeholder:text-slate-400 transition-colors ${
                      fieldErrors.confirmPassword
                        ? 'border-rose-400 bg-rose-50/40'
                        : 'border-slate-300 hover:border-slate-400'
                    }`}
                  />
                  {fieldErrors.confirmPassword && (
                    <p
                      id="auth-confirm-password-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-rose-700"
                    >
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting && (
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    aria-hidden="true"
                  />
                )}
                {submitting
                  ? isRegister
                    ? 'Creating account...'
                    : 'Signing in...'
                  : isRegister
                    ? 'Create student account'
                    : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              {isRegister ? 'Already have an account?' : 'New to ReLoop?'}{' '}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="font-semibold text-forest-800 underline-offset-4 hover:underline"
              >
                {isRegister ? 'Sign in' : 'Create a student account'}
              </button>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

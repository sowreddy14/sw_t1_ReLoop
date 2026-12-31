import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Gift,
  MessageSquare,
  Recycle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';

const ABOUT_HIGHLIGHTS = [
  {
  icon: Gift,
  title: 'Donate or sell easily',
  description: 'Pass on textbooks, stationery, clothes, and room essentials for free or a fair fixed price.',
  },
  {
  icon: MessageSquare,
  title: 'Private pickup chat',
  description: 'Once an owner accepts your request, coordinate handover directly through private chat.',
  },
  {
  icon: ShieldCheck,
  title: 'Built for hostel students',
  description: 'No lost WhatsApp posts, no duplicate claims, and offline fee-free exchanges on campus.',
  },
];

export default function AuthPage({ initialMode = 'login' }) {
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [errors, setErrors] = useState({});

  const [loginForm, setLoginForm] = useState({ email: '', password: ''});
  const [registerForm, setRegisterForm] = useState({
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  });

  useEffect(() => {
  setMode(initialMode);
  setErrors({});
  setServerError('');
  setShowPassword(false);
  }, [initialMode]);

  const switchMode = (nextMode) => {
  if (nextMode === mode) return;
  setMode(nextMode);
  setErrors({});
  setServerError('');
  setShowPassword(false);
  navigate(nextMode === 'register' ? '/register': '/login', {
  replace: true,
  state: location.state,
    });
  };

  const handleLoginChange = (e) => {
  const { name, value } = e.target;
  setLoginForm((prev) => ({ ...prev, [name]: value }));
  setErrors((prev) => ({ ...prev, [name]: ''}));
  setServerError('');
  };

  const handleRegisterChange = (e) => {
  const { name, value } = e.target;
  setRegisterForm((prev) => ({ ...prev, [name]: value }));
  setErrors((prev) => ({ ...prev, [name]: ''}));
  setServerError('');
  };

  const validateLogin = () => {
  const next = {};
  if (!loginForm.email.trim()) {
  next.email ='Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginForm.email.trim())) {
  next.email ='Please enter a valid email address.';
    }
  if (!loginForm.password) {
  next.password ='Password is required.';
    }
  setErrors(next);
  return Object.keys(next).length === 0;
  };

  const validateRegister = () => {
  const next = {};
  if (registerForm.name.trim().length < 2) {
  next.name ='Name must be at least 2 characters.';
    }
  if (!registerForm.email.trim()) {
  next.email ='Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email.trim())) {
  next.email ='Please enter a valid email address.';
    }
  if (registerForm.password.length < 6) {
  next.password ='Password must be at least 6 characters.';
    }
  if (registerForm.confirmPassword !== registerForm.password) {
  next.confirmPassword ='Passwords do not match.';
    }
  setErrors(next);
  return Object.keys(next).length === 0;
  };

  const handleLoginSubmit = async (e) => {
  e.preventDefault();
  if (!validateLogin()) return;

  setSubmitting(true);
  setServerError('');
  try {
  const user = await login({
  email: loginForm.email.trim().toLowerCase(),
  password: loginForm.password,
      });
  toast.success(`Welcome back, ${user.name}!`);
  const fallback = user.role === 'ADMIN' ? '/admin': '/dashboard';
  navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
  setServerError(getErrorMessage(err,'Invalid email or password.'));
    } finally {
  setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
  e.preventDefault();
  if (!validateRegister()) return;

  setSubmitting(true);
  setServerError('');
  try {
  const user = await register({
  name: registerForm.name.trim(),
  email: registerForm.email.trim().toLowerCase(),
  password: registerForm.password,
      });
  toast.success(`Account created! Welcome to ReLoop, ${user.name}.`);
  navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
  setServerError(getErrorMessage(err,'Could not create your account.'));
    } finally {
  setSubmitting(false);
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl items-center justify-center px-4 py-6 sm:px-6">
      <div className="card grid w-full overflow-hidden lg:grid-cols-12">
        {/* Left Side: Login / Sign Up Toggle & Form */}
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6">
          {/* Sideways Toggle */}
          <div
  className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface/80 p-1"
  role="tablist"
  aria-label="Authentication mode"
          >
            <button
  type="button"
  role="tab"
  aria-selected={isLogin}
  onClick={() => switchMode('login')}
  className={`rounded-lg py-2 text-sm font-semibold transition duration-200 ${
  isLogin
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
  Login
            </button>
            <button
  type="button"
  role="tab"
  aria-selected={!isLogin}
  onClick={() => switchMode('register')}
  className={`rounded-lg py-2 text-sm font-semibold transition duration-200 ${
                !isLogin
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
  Sign Up
            </button>
          </div>

          {/* Heading */}
          <div className="mt-5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              {isLogin ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {isLogin
                ? 'Sign in to manage your listings, requests, and chats.'
                : 'Join ReLoop to donate, sell, or claim hostel essentials.'}
            </p>
          </div>

          {serverError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">
              {serverError}
            </div>
          )}

          {isLogin ? (
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="label-text">
  Email address
                </label>
                <input
  id="login-email"
  name="email"
  type="email"
  autoComplete="email"
  value={loginForm.email}
  onChange={handleLoginChange}
  placeholder="student@university.edu"
  className="input-field py-2"
  />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="label-text">
  Password
                </label>
                <div className="relative">
                  <input
  id="login-password"
  name="password"
  type={showPassword ? 'text': 'password'}
  autoComplete="current-password"
  value={loginForm.password}
  onChange={handleLoginChange}
  placeholder="Enter your password"
  className="input-field py-2 pr-10"
  />
                  <button
  type="button"
  onClick={() => setShowPassword((prev) => !prev)}
  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
  aria-label={showPassword ? 'Hide password': 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.password}
                  </p>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting ? 'Signing in...' : 'Sign in'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5" noValidate>
              <div>
                <label htmlFor="register-name" className="label-text">
  Full name
                </label>
                <input
  id="register-name"
  name="name"
  type="text"
  autoComplete="name"
  value={registerForm.name}
  onChange={handleRegisterChange}
  placeholder="e.g., Ananya Sharma"
  className="input-field py-2"
  />
                {errors.name && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="register-email" className="label-text">
  Email address
                </label>
                <input
  id="register-email"
  name="email"
  type="email"
  autoComplete="email"
  value={registerForm.email}
  onChange={handleRegisterChange}
  placeholder="student@university.edu"
  className="input-field py-2"
  />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="register-password" className="label-text">
  Password
                  </label>
                  <div className="relative">
                    <input
  id="register-password"
  name="password"
  type={showPassword ? 'text': 'password'}
  autoComplete="new-password"
  value={registerForm.password}
  onChange={handleRegisterChange}
  placeholder="Min. 6 chars"
  className="input-field py-2 pr-9"
  />
                    <button
  type="button"
  onClick={() => setShowPassword((prev) => !prev)}
  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
  aria-label={showPassword ? 'Hide password': 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="register-confirm-password" className="label-text">
  Confirm password
                  </label>
                  <input
  id="register-confirm-password"
  name="confirmPassword"
  type={showPassword ? 'text': 'password'}
  autoComplete="new-password"
  value={registerForm.confirmPassword}
  onChange={handleRegisterChange}
  placeholder="Re-enter"
  className="input-field py-2"
  />
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <button
  type="submit"
  disabled={submitting}
  className="btn-primary mt-1 w-full py-2.5"
              >
                {submitting ? 'Creating account...' : 'Create account'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          )}
        </div>

        {/* Right Side: About ReLoop */}
        <div className="flex flex-col justify-between border-t border-line bg-gradient-to-br from-[#2563EB] to-[#1E3A8A] p-6 text-white sm:p-8 lg:col-span-6 lg:border-l lg:border-t-0">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-sm">
                <Recycle className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight">ReLoop</span>
            </div>

            <h2 className="mt-5 font-display text-2xl font-bold leading-snug tracking-tight sm:text-[1.75rem]">
  Campus reuse made simple.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-blue-100/90">
  Every semester, usable hostel items get left behind while new students buy the same
  things again. ReLoop keeps essentials circulating inside your campus community.
            </p>
          </div>

          <div className="mt-6 space-y-3.5">
            {ABOUT_HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <div
  key={title}
  className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-blue-100">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-blue-100/85">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Loader2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Toasts } from '../components/shared/Toasts';

const FEATURES = [
  { title: 'Real-time Monitoring', description: 'Track livestock health 24/7' },
  { title: 'Disease Detection', description: 'AI-powered early warnings' },
  { title: 'Smart Analytics', description: 'Data-driven insights' },
  { title: 'Instant Alerts', description: 'Never miss critical updates' },
];

const Login = () => {
  const navigate = useNavigate();
  const { login, isLoading: authLoading } = useAuth();
  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isFormDisabled = isLoading || authLoading;
    if (isFormDisabled) return;

    if (!formData.identifier || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    toast.loading('Signing in...', { id: 'login' });

    try {
      const result = await login(formData.identifier, formData.password);

      if (result.success) {
        toast.success('Welcome back!', { id: 'login' });
        navigate('/dashboard');
      } else {
        toast.error(result.message || 'Login failed. Please try again.', { id: 'login' });
      }
    } catch (error) {
      console.error('Login error:', error);
      toast.error('An unexpected error occurred. Please try again.', { id: 'login' });
    } finally {
      setIsLoading(false);
    }
  };

  const isFormDisabled = isLoading || authLoading;

  return (
    <div className="grid min-h-screen bg-white text-ink lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <Toasts />

      {/* What the app does. On phones the form comes first. */}
      <div className="flex flex-col border-rule px-4 py-10 max-lg:order-2 max-lg:border-t sm:px-6 lg:border-r lg:px-16 lg:py-12">
        <div className="hidden lg:block">
          <Link to="/" className="notranslate font-display text-[31px] font-medium leading-none">PashuMitra</Link>
          <p className="mt-1.5 text-stone">Livestock Management System</p>
        </div>

        <div className="my-auto lg:py-12">
          <h2 className="font-display text-[34px] font-medium leading-[1.06] tracking-[-0.018em] lg:text-[52px]">
            Smarter Farming,<br />Healthier Livestock
          </h2>
          <p className="mt-3 max-w-[46ch] text-lg leading-normal">
            AI-powered biosecurity monitoring and disease prevention for modern farms.
          </p>
          <ul className="mt-8 grid border-b border-t-[1.5px] border-b-rule border-t-ink sm:grid-cols-2">
            {FEATURES.map(({ title, description }) => (
              <li key={title} className="border-rule px-3 py-4 max-sm:border-t max-sm:first:border-t-0 sm:even:border-l sm:[&:nth-child(n+3)]:border-t">
                <h3 className="font-display text-xl font-medium">{title}</h3>
                <p className="text-stone">{description}</p>
              </li>
            ))}
          </ul>
        </div>

        <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-3 lg:mt-0">
          {[['10K+', 'Active Farms'], ['99.9%', 'Uptime'], ['24/7', 'Monitoring']].map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-stone">{label}</dt>
              <dd className="font-display text-[32px] leading-tight">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="w-full max-w-md">
          <div className="mb-9 lg:hidden">
            <h1 className="notranslate font-display text-[27px] font-medium leading-none">PashuMitra</h1>
            <p className="mt-1.5 text-stone">Livestock Management</p>
          </div>

          <h2 className="font-display text-[34px] font-medium leading-tight tracking-[-0.01em]">Welcome Back</h2>
          <p className="mt-1 text-stone">Sign in to access your farm dashboard</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label htmlFor="identifier" className="field-label">Aadhar / Phone Number</label>
              <input
                id="identifier"
                type="text"
                value={formData.identifier}
                onChange={(e) => handleInputChange('identifier', e.target.value)}
                disabled={isFormDisabled}
                className="field min-h-[48px] disabled:opacity-60"
                placeholder="Enter your Aadhar or phone number"
              />
            </div>

            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                disabled={isFormDisabled}
                className="field min-h-[48px] disabled:opacity-60"
                placeholder="Enter your password"
              />
            </div>

            <button type="submit" disabled={isFormDisabled} className="btn-primary min-h-[48px] w-full text-[17px]">
              {isFormDisabled ? (
                <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Signing In...</>
              ) : (
                <>Sign In to Dashboard <ArrowRight className="h-[18px] w-[18px]" aria-hidden /></>
              )}
            </button>
          </form>

          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-stone">
            <span className="flex items-center gap-2"><Lock className="h-4 w-4" aria-hidden /> Secure Login</span>
            <span>Secure</span>
            <span>Encrypted</span>
            <span>Protected</span>
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
            <div>
              <p className="font-semibold">New to PashuMitra?</p>
              <p className="text-stone">Create your farm account today</p>
            </div>
            <Link to="/register" className="btn-outline">
              Register <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Phone,
  Lock,
  LogIn,
  Loader2,
  Shield,
  Activity,
  BarChart3,
  Bell,
  Cpu,
  Stethoscope,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import toast, { Toaster } from 'react-hot-toast';

const Login = () => {
  const navigate = useNavigate();
  const { login, isLoading: authLoading } = useAuth();
  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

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

  const features = [
    {
      icon: Activity,
      title: 'Real-time Monitoring',
      description: 'Track livestock health 24/7',
    },
    {
      icon: Stethoscope,
      title: 'Disease Detection',
      description: 'AI-powered early warnings',
    },
    {
      icon: BarChart3,
      title: 'Smart Analytics',
      description: 'Data-driven insights',
    },
    {
      icon: Bell,
      title: 'Instant Alerts',
      description: 'Never miss critical updates',
    },
  ];

  return (
    <div className="min-h-screen flex">
      <Toaster position="top-right" />

      {/* Left Panel - Branding & Features */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-teal-400/20 rounded-full blur-3xl animate-pulse delay-1000" />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-emerald-300/10 rounded-full blur-3xl animate-pulse delay-500" />

          {/* Grid Pattern */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:60px_60px]" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 xl:p-20 w-full">
          {/* Logo & Brand */}
          <div>
            <div className="flex items-center gap-5 mb-6">
              <div className="w-16 h-16 xl:w-20 xl:h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-xl border border-white/30">
                <Shield className="w-8 h-8 xl:w-10 xl:h-10 text-white" />
              </div>
              <div>
                <h1 className="text-3xl xl:text-4xl font-bold text-white">PashuMitra</h1>
                <p className="text-base xl:text-lg text-emerald-100">Livestock Management System</p>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex flex-col justify-center max-w-2xl">
            <div className="mb-12">
              <h2 className="text-5xl xl:text-6xl font-bold text-white leading-tight mb-6">
                Smarter Farming,{' '}
                <span className="text-emerald-200">
                  Healthier Livestock
                </span>
              </h2>
              <p className="text-xl xl:text-2xl text-emerald-100/80 leading-relaxed">
                AI-powered biosecurity monitoring and disease prevention for modern farms.
              </p>
            </div>

            {/* Feature Grid */}
            <div className="grid grid-cols-2 gap-5">
              {features.map((feature, idx) => (
                <div
                  key={idx}
                  className="group p-5 xl:p-6 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 hover:border-white/30 transition-all duration-300"
                >
                  <div className="w-12 h-12 xl:w-14 xl:h-14 rounded-xl bg-white/20 flex items-center justify-center shadow-lg mb-4 border border-white/30">
                    <feature.icon className="w-6 h-6 xl:w-7 xl:h-7 text-white" />
                  </div>
                  <h3 className="font-semibold text-white text-base xl:text-lg mb-1">{feature.title}</h3>
                  <p className="text-sm xl:text-base text-emerald-100/70">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Stats */}
          <div className="flex items-center gap-10 xl:gap-12 pt-10 border-t border-white/20">
            <div>
              <p className="text-4xl xl:text-5xl font-bold text-white">10K+</p>
              <p className="text-base xl:text-lg text-emerald-100/70">Active Farms</p>
            </div>
            <div className="w-px h-14 bg-white/20" />
            <div>
              <p className="text-4xl xl:text-5xl font-bold text-white">99.9%</p>
              <p className="text-base xl:text-lg text-emerald-100/70">Uptime</p>
            </div>
            <div className="w-px h-14 bg-white/20" />
            <div>
              <p className="text-4xl xl:text-5xl font-bold text-white">24/7</p>
              <p className="text-base xl:text-lg text-emerald-100/70">Monitoring</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 xl:w-2/5 flex items-center justify-center p-6 sm:p-12 bg-gradient-to-br from-slate-50 via-white to-slate-50">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-10">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">PashuMitra</h1>
              <p className="text-xs text-slate-500">Livestock Management</p>
            </div>
          </div>

          {/* Form Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Secure Login</span>
            </div>
            <h2 className="text-3xl font-bold text-slate-800 mb-2">Welcome Back</h2>
            <p className="text-slate-500">Sign in to access your farm dashboard</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Identifier Field */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                  <Phone className="w-3.5 h-3.5 text-white" />
                </div>
                Aadhar / Phone Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.identifier}
                  onChange={(e) => handleInputChange('identifier', e.target.value)}
                  onFocus={() => setFocusedField('identifier')}
                  onBlur={() => setFocusedField(null)}
                  disabled={isFormDisabled}
                  className={cn(
                    'w-full px-4 py-4 rounded-xl border-2 bg-white',
                    'text-slate-800 placeholder-slate-400 text-sm',
                    'transition-all duration-200 outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    focusedField === 'identifier'
                      ? 'border-emerald-500 shadow-lg shadow-emerald-500/10'
                      : 'border-slate-200 hover:border-slate-300'
                  )}
                  placeholder="Enter your Aadhar or phone number"
                />
                {focusedField === 'identifier' && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Cpu className="w-5 h-5 text-emerald-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
                  <Lock className="w-3.5 h-3.5 text-white" />
                </div>
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  disabled={isFormDisabled}
                  className={cn(
                    'w-full px-4 py-4 rounded-xl border-2 bg-white',
                    'text-slate-800 placeholder-slate-400 text-sm',
                    'transition-all duration-200 outline-none',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    focusedField === 'password'
                      ? 'border-teal-500 shadow-lg shadow-teal-500/10'
                      : 'border-slate-200 hover:border-slate-300'
                  )}
                  placeholder="Enter your password"
                />
                {focusedField === 'password' && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Shield className="w-5 h-5 text-teal-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isFormDisabled}
              className={cn(
                'w-full py-4 rounded-xl font-semibold text-white text-sm',
                'bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600',
                'shadow-lg shadow-emerald-500/30',
                'transform transition-all duration-200',
                'hover:shadow-xl hover:shadow-emerald-500/40 hover:-translate-y-0.5',
                'active:translate-y-0',
                'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-lg',
                'flex items-center justify-center gap-3'
              )}
            >
              {isFormDisabled ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  <span>Sign In to Dashboard</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Register Section */}
          <div className="mt-8 pt-8 border-t border-slate-200">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <p className="font-medium text-slate-800 text-sm">New to PashuMitra?</p>
                <p className="text-xs text-slate-500">Create your farm account today</p>
              </div>
              <Link
                to="/register"
                className={cn(
                  'px-5 py-2.5 rounded-lg font-medium text-sm',
                  'bg-white border-2 border-slate-200',
                  'text-slate-700 hover:text-emerald-700',
                  'hover:border-emerald-300 hover:bg-emerald-50',
                  'transition-all duration-200',
                  'flex items-center gap-2'
                )}
              >
                Register
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Trust Badges */}
          <div className="mt-8 flex items-center justify-center gap-6">
            <div className="flex items-center gap-1.5 text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-xs">Secure</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-xs">Encrypted</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-xs">Protected</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Users,
  Stethoscope,
  GraduationCap,
  Gamepad2,
  Landmark,
  Bell,
  Phone,
  LogOut,
  User,
  CheckCircle,
  XCircle,
  X,
  PawPrint,
  Brain
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { mockAlerts } from '../data/mockData';
import { cn } from '../lib/utils';
import LanguageSelector from './LanguageSelector';

interface LayoutProps {
  children: ReactNode;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, farmer } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [isCallLoading, setIsCallLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: 'success' | 'error') => {
    const id = Date.now();
    const newToast = { id, message, type };
    setToasts(prev => [...prev, newToast]);

    // Auto-remove toast after 3 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  };

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const handleCall = async () => {
    setIsCallLoading(true);
    try {
      const response = await fetch('https://375370ddd186.ngrok-free.app/start-therapy-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber: "+918850532989"
        }),
      });

      if (response.ok) {
        console.log('Call initiated successfully');
        showToast('Call placed successfully!', 'success');
      } else {
        console.error('Failed to initiate call');
        showToast('Failed to place call. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error initiating call:', error);
      showToast('Could not execute call. Please check your connection.', 'error');
    } finally {
      setIsCallLoading(false);
    }
  };

  const navItems = [
    {
      name: 'Dashboard',
      link: '/dashboard',
      icon: <LayoutDashboard className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Logs',
      link: '/logs',
      icon: <FileText className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'AI Assistant',
      link: '/ai-assistant',
      icon: <MessageSquare className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Community',
      link: '/community',
      icon: <Users className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Vet',
      link: '/ai-vet',
      icon: <Stethoscope className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Education',
      link: '/education',
      icon: <GraduationCap className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    // {
    //   name: 'AR/VR',
    //   link: '/gamification',
    //   icon: <Gamepad2 className="h-4 w-4 text-neutral-500 dark:text-white" />
    // },
    {
      name: 'Gov Schemes',
      link: '/schemes',
      icon: <Landmark className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    // {
    //   name: 'Expert System',
    //   link: '/expert-system',
    //   icon: <Brain className="h-4 w-4 text-neutral-500 dark:text-white" />
    // }
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const unreadAlerts = mockAlerts.filter(alert => !alert.read);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Floating Navigation */}
      <div
        className={cn(
          "flex max-w-5xl fixed top-10 inset-x-0 mx-auto border border-transparent rounded-full bg-white shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.1),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.08)] z-[5000] px-4 py-3 items-center justify-between space-x-2"
        )}
      >
        {/* Logo */}
        <Link
          to="/dashboard"
          className="flex items-center space-x-2 text-lg font-bold text-green-600 hover:text-green-700 transition-colors flex-shrink-0"
        >
          <div className="bg-green-100 rounded-full p-1.5">
            <PawPrint className="h-5 w-5 text-green-600" />
          </div>
          <span className="hidden sm:block">PashuMitra</span>
        </Link>

        {/* Navigation Items */}
        <div className="flex items-center space-x-0 flex-1 justify-center">
          {navItems.map((navItem, idx) => (
            <Link
              key={`link=${idx}`}
              to={navItem.link}
              className={cn(
                "relative items-center flex px-1.5 py-2 rounded-lg text-neutral-600 hover:text-neutral-500 transition-colors whitespace-nowrap"
              )}
            >
              <span
                className={cn(
                  "text-sm font-medium whitespace-nowrap",
                  location.pathname === navItem.link
                    ? "text-green-600 font-semibold"
                    : ""
                )}
              >
                {navItem.name}
              </span>
            </Link>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 flex-shrink-0">
          {/* Notifications */}
          <div
            className="relative"
            onMouseEnter={() => setShowNotifications(true)}
            onMouseLeave={() => setShowNotifications(false)}
          >
            <button className="p-2.5 text-neutral-600 hover:text-green-600 transition-colors relative">
              <Bell className="h-5 w-5" />
              {unreadAlerts.length > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-red-500 text-white rounded-full text-xs w-4 h-4 flex items-center justify-center font-semibold">
                  {unreadAlerts.length}
                </span>
              )}
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl py-2 z-50 border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 rounded-t-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-800">Notifications</h3>
                    {unreadAlerts.length > 0 && (
                      <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                        {unreadAlerts.length}
                      </span>
                    )}
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {mockAlerts.length === 0 ? (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center">No notifications</div>
                  ) : (
                    mockAlerts.map((alert) => (
                      <div key={alert.id} className="px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 cursor-pointer transition-colors">
                        <div className="flex items-start space-x-2">
                          <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${alert.severity === 'critical'
                            ? 'bg-red-500'
                            : alert.severity === 'warning'
                              ? 'bg-yellow-500'
                              : 'bg-blue-500'
                            }`}></div>
                          <div className="flex-1">
                            <p className="leading-relaxed">{alert.message}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(alert.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Call Button */}
          <button
            className="p-2.5 text-neutral-600 hover:text-green-600 transition-colors"
            onClick={handleCall}
            disabled={isCallLoading}
          >
            {isCallLoading ? (
              <div className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Phone className="h-5 w-5" />
            )}
          </button>

          {/* Language Selector */}
          <LanguageSelector />

          {/* Profile */}
          <div className="relative">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="p-2.5 text-neutral-600 hover:text-green-600 transition-colors"
            >
              <User className="h-5 w-5" />
            </button>
            {showProfile && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl py-2 z-50 border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 rounded-t-xl">
                  <p className="text-sm font-semibold text-gray-800">
                    {farmer?.name || 'User'}
                  </p>
                  <p className="text-xs text-gray-500">PashuMitra Account</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content with top padding to account for floating navbar */}
      <main className="max-w-7xl mx-auto px-4 pt-28 pb-6">{children}</main>

      {/* Toast Container */}
      <div className="fixed top-24 right-4 z-[6000] space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center p-4 rounded-lg shadow-xl border transform transition-all duration-300 ease-in-out animate-in slide-in-from-right-5 ${toast.type === 'success'
              ? 'bg-green-50 text-green-800 border-green-200'
              : 'bg-red-50 text-red-800 border-red-200'
              }`}
          >
            <div className="flex items-center space-x-3">
              {toast.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm font-medium">{toast.message}</span>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className={`ml-4 hover:opacity-70 transition-opacity ${toast.type === 'success' ? 'text-green-600' : 'text-red-600'
                }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Layout;

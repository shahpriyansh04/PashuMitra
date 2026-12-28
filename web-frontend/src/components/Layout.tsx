import { ReactNode, useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Users,
  Stethoscope,
  GraduationCap,
  Landmark,
  Bell,
  Phone,
  LogOut,
  User,
  CheckCircle,
  XCircle,
  X,
  PawPrint,
  Brain,
  Package,
  AlertCircle,
  Shield,
  Settings as SettingsIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import LanguageSelector from './LanguageSelector';
import api, { errorMessage } from '../services/api';
import { useFarmAlerts } from '../hooks/useFarmAlerts';
import { DemoCall, DemoCallDialog } from './shared/DemoCallDialog';
import { VetNotice } from './shared/VetNotice';

interface LayoutProps {
  children: ReactNode;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

interface PendingInventoryVerification {
  id: string;
  name_of_product?: string;
  quantity_of_purchase?: string;
  source_of_purchase?: string;
  type?: string;
  date_of_purchase?: string;
  transcribed_text?: string;
  timestamp: string;
}

const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, farmer } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [isCallLoading, setIsCallLoading] = useState(false);
  const [demoCall, setDemoCall] = useState<DemoCall | null>(null);
  const { alerts, error: alertsError } = useFarmAlerts();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pendingVerifications, setPendingVerifications] = useState<PendingInventoryVerification[]>([]);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [selectedVerification, setSelectedVerification] = useState<PendingInventoryVerification | null>(null);
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState<Record<number, string>>({});
  const [isSubmittingQuestionnaire, setIsSubmittingQuestionnaire] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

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
      const { data } = await api.post('/vapi/call-me');
      if (data.data.demo) setDemoCall(data.data);
      else showToast(data.message, 'success');
    } catch (error) {
      showToast(errorMessage(error, 'The call could not be placed.'), 'error');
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
      name: 'Disease',
      link: '/expert-system',
      icon: <Brain className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Vet',
      link: '/ai-vet',
      icon: <Stethoscope className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'AI Assistant',
      link: '/ai-assistant',
      icon: <MessageSquare className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Education',
      link: '/education',
      icon: <GraduationCap className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Community',
      link: '/community',
      icon: <Users className="h-4 w-4 text-neutral-500 dark:text-white" />
    },

    {
      name: 'Gov Schemes',
      link: '/schemes',
      icon: <Landmark className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
    {
      name: 'Risk Analysis',
      link: '/risk-analysis',
      icon: <Shield className="h-4 w-4 text-neutral-500 dark:text-white" />
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Load pending verifications from localStorage
  useEffect(() => {
    const loadPendingVerifications = () => {
      const stored = localStorage.getItem('pendingInventoryVerifications');
      if (stored) {
        try {
          setPendingVerifications(JSON.parse(stored));
        } catch (error) {
          console.error('Error parsing pending verifications:', error);
        }
      }
    };

    loadPendingVerifications();

    // Listen for custom event when new verification is added
    const handleInventoryVerificationPending = () => {
      loadPendingVerifications();
    };

    window.addEventListener('inventoryVerificationPending', handleInventoryVerificationPending);
    return () => {
      window.removeEventListener('inventoryVerificationPending', handleInventoryVerificationPending);
    };
  }, []);

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  const handleVerificationClick = (verification: PendingInventoryVerification) => {
    setSelectedVerification(verification);
    setShowVerificationModal(true);
    setShowNotifications(false);
  };

  const handleCompleteVerification = () => {
    if (!selectedVerification) return;
    // Close the details modal and open questionnaire
    setShowVerificationModal(false);
    setShowQuestionnaire(true);
    setQuestionnaireAnswers({});
  };

  const handleQuestionnaireSubmit = async () => {
    if (!selectedVerification) return;

    // Validate that type and source_of_purchase exist
    if (!selectedVerification.type || !selectedVerification.source_of_purchase) {
      showToast('Missing required information (type or source of purchase).', 'error');
      return;
    }

    setIsSubmittingQuestionnaire(true);

    try {
      // Build notes from questionnaire answers
      const questions = [
        'Is this supplier officially registered/licensed?',
        'Has this supplier been used by your farm before?',
        'Does the supplier provide a Certificate of Quality / Lab Test reports?',
        'Is the packaging clean and sealed on arrival?',
        'Did the supplier follow farm entry rules?',
        'Do you have records of this supplier\'s previous deliveries or invoices?'
      ];

      const notesParts = questions.map((q, idx) => {
        const answer = questionnaireAnswers[idx + 1];
        return answer ? `${q}\nAnswer: ${answer}` : null;
      }).filter(Boolean);

      const notes = notesParts.length > 0
        ? `Verification Questionnaire Answers:\n\n${notesParts.join('\n\n')}`
        : `Verified from inventory log - ${selectedVerification.name_of_product || 'Product'}`;

      // Send request to create trusted supplier
      await api.post('/activity/create-trusted-supplier', {
        type: selectedVerification.type,
        source_of_purchase: selectedVerification.source_of_purchase,
        notes: notes
      });

      // Remove from localStorage
      const pendingItems = JSON.parse(localStorage.getItem('pendingInventoryVerifications') || '[]');
      const updatedItems = pendingItems.filter((item: PendingInventoryVerification) => item.id !== selectedVerification.id);
      localStorage.setItem('pendingInventoryVerifications', JSON.stringify(updatedItems));

      // Update state
      setPendingVerifications(updatedItems);

      // Close modals
      setShowQuestionnaire(false);
      setSelectedVerification(null);
      setQuestionnaireAnswers({});

      // Show success toast
      showToast('Verification completed. Supplier added to trusted list.', 'success');

      // Dispatch event to refresh logs if on logs page
      window.dispatchEvent(new CustomEvent('inventoryVerificationCompleted'));
    } catch (error: any) {
      console.error('Error completing verification:', error);
      const errorMessage = error.response?.data?.message || 'Failed to complete verification. Please try again.';
      showToast(errorMessage, 'error');
    } finally {
      setIsSubmittingQuestionnaire(false);
    }
  };

  const totalNotifications = alerts.length + pendingVerifications.length;

  return (
    <div className="min-h-screen bg-slate-50 ">
      {/* Floating Navigation */}
      <div
        className={cn(
          "flex max-w-6xl fixed top-10 inset-x-0 mx-auto border border-transparent rounded-full bg-white shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.1),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.08)] z-[5000] px-4 py-3 items-center justify-between space-x-2"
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
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              aria-label="Notifications"
              className="p-2.5 text-neutral-600 hover:text-green-600 transition-colors relative"
            >
              <Bell className="h-5 w-5" />
              {totalNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-red-500 text-white rounded-full text-xs w-4 h-4 flex items-center justify-center font-semibold">
                  {totalNotifications}
                </span>
              )}
            </button>
            {showNotifications && (
              <div
                className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl py-2 z-50 border border-gray-200"
              >
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 rounded-t-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-800">Notifications</h3>
                    {totalNotifications > 0 && (
                      <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                        {totalNotifications}
                      </span>
                    )}
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {/* Pending Inventory Verifications */}
                  {pendingVerifications.length > 0 && (
                    <>
                      {pendingVerifications.map((verification) => (
                        <div
                          key={verification.id}
                          onClick={() => handleVerificationClick(verification)}
                          className="px-4 py-3 text-sm text-gray-700 hover:bg-amber-50 border-b border-gray-100 cursor-pointer transition-colors"
                        >
                          <div className="flex items-start space-x-2">
                            <Package className="w-4 h-4 text-amber-600 mt-1 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="leading-relaxed font-medium text-amber-800">
                                Pending to be added to Verified Purchases
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                {verification.name_of_product || 'Inventory item'} • {new Date(verification.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                  {/* Regular Alerts */}
                  {alerts.length === 0 && pendingVerifications.length === 0 ? (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center">{alertsError || 'No notifications'}</div>
                  ) : (
                    alerts.map((alert) => (
                      <div key={alert.id} className="px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 cursor-pointer transition-colors">
                        <div className="flex items-start space-x-2">
                          <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${alert.severity === 'Critical' || alert.severity === 'High'
                            ? 'bg-red-500'
                            : alert.severity === 'Medium'
                              ? 'bg-yellow-500'
                              : 'bg-blue-500'
                            }`}></div>
                          <div className="flex-1">
                            <p className="leading-relaxed">{alert.title}: {alert.desc}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(alert.createdAt).toLocaleString()}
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
            aria-label="Call me with the voice agent"
            title="Call me with the voice agent"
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
              aria-label="Account menu"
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
                <Link
                  to="/settings"
                  onClick={() => setShowProfile(false)}
                  className="flex items-center w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <SettingsIcon className="h-4 w-4 mr-2" />
                  Settings
                </Link>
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
      <main className="max-w-7xl mx-auto px-4 pt-28 pb-6">
        {children}
        <div className="mt-6">
          <VetNotice />
        </div>
      </main>

      {demoCall && <DemoCallDialog call={demoCall} onClose={() => setDemoCall(null)} />}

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

      {/* Verification Modal */}
      {showVerificationModal && selectedVerification && (
        <div className="fixed inset-0 z-[7000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">Pending Verification</h3>
              </div>
              <button
                onClick={() => {
                  setShowVerificationModal(false);
                  setSelectedVerification(null);
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-sm text-amber-800">
                  This inventory log is pending verification and will be added to Verified Purchases once approved.
                </p>
              </div>
              <div className="space-y-2">
                {selectedVerification.name_of_product && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Product Name</p>
                    <p className="text-sm font-medium text-slate-800">{selectedVerification.name_of_product}</p>
                  </div>
                )}
                {selectedVerification.quantity_of_purchase && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Quantity</p>
                    <p className="text-sm font-medium text-slate-800">{selectedVerification.quantity_of_purchase}</p>
                  </div>
                )}
                {selectedVerification.source_of_purchase && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Source of Purchase</p>
                    <p className="text-sm font-medium text-slate-800">{selectedVerification.source_of_purchase}</p>
                  </div>
                )}
                {selectedVerification.type && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Type</p>
                    <p className="text-sm font-medium text-slate-800 capitalize">{selectedVerification.type}</p>
                  </div>
                )}
                {selectedVerification.date_of_purchase && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Date of Purchase</p>
                    <p className="text-sm font-medium text-slate-800">{selectedVerification.date_of_purchase}</p>
                  </div>
                )}
                {selectedVerification.transcribed_text && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Transcribed Text</p>
                    <p className="text-sm font-medium text-slate-800">{selectedVerification.transcribed_text}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-slate-500 mb-1">Submitted</p>
                  <p className="text-sm font-medium text-slate-800">
                    {new Date(selectedVerification.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setShowVerificationModal(false);
                  setSelectedVerification(null);
                }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Close
              </button>
              <button
                onClick={handleCompleteVerification}
                className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 rounded-lg transition-all shadow-md hover:shadow-lg"
              >
                Complete Verification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verification Questionnaire Modal */}
      {showQuestionnaire && selectedVerification && (
        <div className="fixed inset-0 z-[7000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-5 text-white flex-shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold">Supplier Verification Questionnaire</h3>
                  <p className="text-emerald-50 text-sm mt-1">Please answer all questions to complete verification</p>
                </div>
                <button
                  onClick={() => {
                    setShowQuestionnaire(false);
                    setQuestionnaireAnswers({});
                    setShowVerificationModal(true);
                  }}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Question 1 */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-slate-800">
                    1. Is this supplier officially registered/licensed?
                  </label>
                  <div className="space-y-2">
                    {['Yes, government-registered', 'Yes, private-registered', 'Not sure', 'No'].map((option) => (
                      <label key={option} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="question1"
                          value={option}
                          checked={questionnaireAnswers[1] === option}
                          onChange={(e) => setQuestionnaireAnswers({ ...questionnaireAnswers, [1]: e.target.value })}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm text-slate-700">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Question 2 */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-slate-800">
                    2. Has this supplier been used by your farm before?
                  </label>
                  <div className="space-y-2">
                    {['Yes, regularly', 'Yes, once or twice', 'No, this is the first time'].map((option) => (
                      <label key={option} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="question2"
                          value={option}
                          checked={questionnaireAnswers[2] === option}
                          onChange={(e) => setQuestionnaireAnswers({ ...questionnaireAnswers, [2]: e.target.value })}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm text-slate-700">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Question 3 */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-slate-800">
                    3. Does the supplier provide a Certificate of Quality / Lab Test reports for the product?
                  </label>
                  <div className="space-y-2">
                    {['Yes, always', 'Yes, on request', 'No', 'Not sure'].map((option) => (
                      <label key={option} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="question3"
                          value={option}
                          checked={questionnaireAnswers[3] === option}
                          onChange={(e) => setQuestionnaireAnswers({ ...questionnaireAnswers, [3]: e.target.value })}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm text-slate-700">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Question 4 */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-slate-800">
                    4. Is the packaging clean and sealed on arrival?
                  </label>
                  <div className="space-y-2">
                    {['Yes, fully sealed', 'Partially sealed', 'Damaged/dirty', 'No packaging'].map((option) => (
                      <label key={option} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="question4"
                          value={option}
                          checked={questionnaireAnswers[4] === option}
                          onChange={(e) => setQuestionnaireAnswers({ ...questionnaireAnswers, [4]: e.target.value })}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm text-slate-700">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Question 5 */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-slate-800">
                    5. Did the supplier follow farm entry rules (vehicle wash, disinfection, log entry)?
                  </label>
                  <div className="space-y-2">
                    {['Yes, all protocols followed', 'Some protocols followed', 'No compliance', 'Supplier did not enter the farm'].map((option) => (
                      <label key={option} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="question5"
                          value={option}
                          checked={questionnaireAnswers[5] === option}
                          onChange={(e) => setQuestionnaireAnswers({ ...questionnaireAnswers, [5]: e.target.value })}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm text-slate-700">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Question 6 */}
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-slate-800">
                    6. Do you have records of this supplier's previous deliveries or invoices?
                  </label>
                  <div className="space-y-2">
                    {['Yes, complete records', 'Partial records', 'No records'].map((option) => (
                      <label key={option} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 cursor-pointer transition-all">
                        <input
                          type="radio"
                          name="question6"
                          value={option}
                          checked={questionnaireAnswers[6] === option}
                          onChange={(e) => setQuestionnaireAnswers({ ...questionnaireAnswers, [6]: e.target.value })}
                          className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm text-slate-700">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-shrink-0">
              <button
                onClick={() => {
                  setShowQuestionnaire(false);
                  setQuestionnaireAnswers({});
                  setShowVerificationModal(true);
                }}
                className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium"
                disabled={isSubmittingQuestionnaire}
              >
                Back
              </button>
              <button
                onClick={handleQuestionnaireSubmit}
                disabled={isSubmittingQuestionnaire}
                className="px-6 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmittingQuestionnaire ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Submitting...</span>
                  </>
                ) : (
                  'Submit Verification'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;

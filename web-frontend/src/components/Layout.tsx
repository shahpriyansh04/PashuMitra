import { ReactNode, useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle,
  LogOut,
  Menu,
  Package,
  Phone,
  Settings as SettingsIcon,
  User,
  X,
  XCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import LanguageSelector from './LanguageSelector';
import api, { errorMessage } from '../services/api';
import { useFarmAlerts } from '../hooks/useFarmAlerts';
import { DemoCall, DemoCallDialog } from './shared/DemoCallDialog';
import { SeverityIcon } from './shared/SeverityIcon';
import { VetNotice } from './shared/VetNotice';

const NAV_ITEMS = [
  { name: 'Dashboard', link: '/dashboard' },
  { name: 'Logs', link: '/logs' },
  { name: 'Disease', link: '/expert-system' },
  { name: 'Vet', link: '/ai-vet' },
  { name: 'AI Assistant', link: '/ai-assistant' },
  { name: 'Education', link: '/education' },
  { name: 'Community', link: '/community' },
  { name: 'Gov Schemes', link: '/schemes' },
  { name: 'Risk Analysis', link: '/risk-analysis' },
];

const SUPPLIER_QUESTIONS = [
  { label: 'Is this supplier officially registered/licensed?', options: ['Yes, government-registered', 'Yes, private-registered', 'Not sure', 'No'] },
  { label: 'Has this supplier been used by your farm before?', options: ['Yes, regularly', 'Yes, once or twice', 'No, this is the first time'] },
  { label: 'Does the supplier provide a Certificate of Quality / Lab Test reports for the product?', options: ['Yes, always', 'Yes, on request', 'No', 'Not sure'] },
  { label: 'Is the packaging clean and sealed on arrival?', options: ['Yes, fully sealed', 'Partially sealed', 'Damaged/dirty', 'No packaging'] },
  { label: 'Did the supplier follow farm entry rules (vehicle wash, disinfection, log entry)?', options: ['Yes, all protocols followed', 'Some protocols followed', 'No compliance', 'Supplier did not enter the farm'] },
  { label: "Do you have records of this supplier's previous deliveries or invoices?", options: ['Yes, complete records', 'Partial records', 'No records'] },
];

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
  const [showMenu, setShowMenu] = useState(false);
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

  const closeVerification = () => {
    setShowVerificationModal(false);
    setSelectedVerification(null);
  };

  const backToVerification = () => {
    setShowQuestionnaire(false);
    setQuestionnaireAnswers({});
    setShowVerificationModal(true);
  };

  const verificationDetails = selectedVerification
    ? ([
        ['Product Name', selectedVerification.name_of_product],
        ['Quantity', selectedVerification.quantity_of_purchase],
        ['Source of Purchase', selectedVerification.source_of_purchase],
        ['Type', selectedVerification.type],
        ['Date of Purchase', selectedVerification.date_of_purchase],
        ['Transcribed Text', selectedVerification.transcribed_text],
        ['Submitted', new Date(selectedVerification.timestamp).toLocaleString()],
      ].filter(([, value]) => value) as Array<[string, string]>)
    : [];

  const totalNotifications = alerts.length + pendingVerifications.length;

  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-[5000] border-b-[1.5px] border-ink bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-2 px-4 sm:gap-x-4 sm:px-6 lg:px-9">
          <Link to="/dashboard" className="notranslate flex min-h-[60px] items-center font-display text-[23px] sm:text-[25px] font-medium leading-none">
            PashuMitra
          </Link>

          <nav
            aria-label="Main"
            className={cn(
              'order-last -mx-4 basis-[calc(100%+2rem)] border-t border-rule sm:-mx-6 sm:basis-[calc(100%+3rem)] md:mx-0 md:block md:basis-full xl:order-none xl:min-w-0 xl:flex-1 xl:basis-0 xl:border-t-0',
              showMenu ? 'block max-h-[calc(100dvh-60px)] overflow-y-auto md:max-h-none' : 'hidden'
            )}
          >
            <ul className="md:-ml-2.5 md:flex md:flex-wrap xl:ml-1">
              {NAV_ITEMS.map(({ name, link }) => {
                const isCurrent = location.pathname === link;
                return (
                  <li key={link} className="border-b border-rule last:border-b-0 md:border-b-0">
                    <Link
                      to={link}
                      onClick={() => setShowMenu(false)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={cn(
                        'flex min-h-[48px] items-center px-4 transition-colors hover:text-brick sm:px-6 md:min-h-[44px] md:whitespace-nowrap md:px-2.5',
                        isCurrent && 'font-semibold text-brick'
                      )}
                    >
                      {name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="-mr-3 ml-auto flex flex-none items-center">
            {/* Notifications */}
            <div className="relative" ref={notificationsRef}>
              <button onClick={() => setShowNotifications(!showNotifications)} aria-label="Notifications" aria-expanded={showNotifications} className="icon-btn relative">
                <Bell className="h-5 w-5" strokeWidth={1.8} />
                {totalNotifications > 0 && (
                  <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-xs font-semibold text-white">
                    {totalNotifications}
                  </span>
                )}
              </button>
              {showNotifications && (
                <div className="fixed inset-x-4 z-50 mt-2 border border-ink bg-white sm:absolute sm:inset-x-auto sm:right-0 sm:w-96">
                  <div className="flex items-baseline justify-between border-b border-ink px-4 py-3">
                    <h3 className="section-title">Notifications</h3>
                    {totalNotifications > 0 && <span className="text-stone">{totalNotifications}</span>}
                  </div>
                  <div className="max-h-[60dvh] overflow-y-auto sm:max-h-96">
                    {pendingVerifications.map((verification) => (
                      <button
                        key={verification.id}
                        onClick={() => handleVerificationClick(verification)}
                        className="flex w-full items-start gap-3 border-b border-rule px-4 py-3 text-left transition-colors hover:bg-brick-wash"
                      >
                        <Package className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-ochre" aria-hidden />
                        <span className="leading-snug">
                          <span className="block font-medium text-ochre">Pending to be added to Verified Purchases</span>
                          <span className="mt-0.5 block text-sm text-stone">
                            {verification.name_of_product || 'Inventory item'}, {new Date(verification.timestamp).toLocaleString()}
                          </span>
                        </span>
                      </button>
                    ))}
                    {totalNotifications === 0 ? (
                      <p className="px-4 py-5 text-stone">{alertsError || 'No notifications'}</p>
                    ) : (
                      alerts.map((alert) => (
                        <div key={alert.id} className="flex items-start gap-3 border-b border-rule px-4 py-3 last:border-b-0">
                          <SeverityIcon severity={alert.severity} />
                          <div className="min-w-0 leading-snug">
                            <p className="break-words">{alert.title}: {alert.desc}</p>
                            <p className="mt-0.5 text-sm text-stone">{new Date(alert.createdAt).toLocaleString()}</p>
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
              className="icon-btn"
              onClick={handleCall}
              aria-label="Call me with the voice agent"
              title="Call me with the voice agent"
              disabled={isCallLoading}
            >
              {isCallLoading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink border-t-transparent" />
              ) : (
                <Phone className="h-[19px] w-[19px]" strokeWidth={1.8} />
              )}
            </button>

            <LanguageSelector />

            {/* Profile */}
            <div className="relative">
              <button onClick={() => setShowProfile(!showProfile)} aria-label="Account menu" aria-expanded={showProfile} className="icon-btn">
                <User className="h-5 w-5" strokeWidth={1.8} />
              </button>
              {showProfile && (
                <div className="absolute right-0 z-50 mt-2 w-56 border border-ink bg-white">
                  <div className="border-b border-ink px-4 py-3">
                    <p className="break-words font-semibold">{farmer?.name || 'User'}</p>
                    <p className="text-sm text-stone">PashuMitra Account</p>
                  </div>
                  <Link to="/settings" onClick={() => setShowProfile(false)} className="flex min-h-[44px] items-center gap-3 border-b border-rule px-4 transition-colors hover:bg-brick-wash">
                    <SettingsIcon className="h-[18px] w-[18px]" aria-hidden />
                    Settings
                  </Link>
                  <button onClick={handleLogout} className="flex min-h-[44px] w-full items-center gap-3 px-4 transition-colors hover:bg-brick-wash">
                    <LogOut className="h-[18px] w-[18px]" aria-hidden />
                    Logout
                  </button>
                </div>
              )}
            </div>

            <button onClick={() => setShowMenu(!showMenu)} aria-label="Menu" aria-expanded={showMenu} className="icon-btn md:hidden">
              {showMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-8 sm:px-6 lg:px-9">
        {children}
        <div className="mt-8">
          <VetNotice />
        </div>
      </main>

      {demoCall && <DemoCallDialog call={demoCall} onClose={() => setDemoCall(null)} />}

      {/* Toast Container */}
      <div role="status" className="fixed inset-x-4 top-20 z-[7100] space-y-2 sm:left-auto sm:w-96">
        {toasts.map((toast) => (
          <div key={toast.id} className={cn('flex items-start gap-3 border bg-white p-4 shadow-[0_10px_24px_-10px_rgba(32,36,44,0.4)]', toast.type === 'success' ? 'border-leaf text-leaf' : 'border-brick text-brick')}>
            {toast.type === 'success' ? <CheckCircle className="mt-0.5 h-5 w-5 flex-none" aria-hidden /> : <XCircle className="mt-0.5 h-5 w-5 flex-none" aria-hidden />}
            <span className="flex-1 font-medium leading-snug">{toast.message}</span>
            <button onClick={() => removeToast(toast.id)} aria-label="Dismiss message" className="hover:text-ink">
              <X className="h-5 w-5" />
            </button>
          </div>
        ))}
      </div>

      {/* Verification Modal */}
      {showVerificationModal && selectedVerification && (
        <div className="dialog-backdrop">
          <div role="dialog" aria-modal="true" aria-labelledby="verification-title" className="dialog max-w-md">
            <div className="dialog-head">
              <h3 id="verification-title" className="font-display text-2xl font-medium">Pending Verification</h3>
              <button onClick={closeVerification} aria-label="Close verification" className="icon-btn -mr-3 -mt-1">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              <p className="leading-relaxed">
                This inventory log is pending verification and will be added to Verified Purchases once approved.
              </p>
              <dl className="mt-4">
                {verificationDetails.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[9rem_1fr] gap-3 border-t border-rule py-2">
                    <dt className="text-stone">{label}</dt>
                    <dd className={cn('break-words font-medium', label === 'Type' && 'capitalize')}>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex flex-wrap gap-3 border-t border-rule px-5 py-4">
              <button onClick={handleCompleteVerification} className="btn-primary flex-1 whitespace-nowrap">Complete Verification</button>
              <button onClick={closeVerification} className="btn-outline">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Verification Questionnaire Modal */}
      {showQuestionnaire && selectedVerification && (
        <div className="dialog-backdrop">
          <div role="dialog" aria-modal="true" aria-labelledby="questionnaire-title" className="dialog max-w-2xl">
            <div className="dialog-head">
              <div>
                <h3 id="questionnaire-title" className="font-display text-2xl font-medium">Supplier Verification Questionnaire</h3>
                <p className="mt-0.5 text-stone">Please answer all questions to complete verification</p>
              </div>
              <button onClick={backToVerification} aria-label="Close questionnaire" className="icon-btn -mr-3 -mt-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-7 overflow-y-auto p-5">
              {SUPPLIER_QUESTIONS.map(({ label, options }, index) => {
                const number = index + 1;
                return (
                  <fieldset key={label}>
                    <legend className="mb-2 font-semibold">{number}. {label}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {options.map((option) => (
                        <label key={option} className="choice">
                          <input
                            type="radio"
                            name={`question${number}`}
                            value={option}
                            checked={questionnaireAnswers[number] === option}
                            onChange={(e) => setQuestionnaireAnswers({ ...questionnaireAnswers, [number]: e.target.value })}
                          />
                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                );
              })}
            </div>

            <div className="flex flex-none items-center justify-between gap-3 border-t border-rule px-5 py-4">
              <button onClick={backToVerification} disabled={isSubmittingQuestionnaire} className="btn-outline">Back</button>
              <button onClick={handleQuestionnaireSubmit} disabled={isSubmittingQuestionnaire} className="btn-primary">
                {isSubmittingQuestionnaire ? 'Submitting...' : 'Submit Verification'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;

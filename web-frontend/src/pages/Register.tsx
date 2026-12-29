import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bird,
  Camera,
  CheckCircle2,
  Droplets,
  Loader2,
  Mic,
  PiggyBank,
  Radio,
  Thermometer,
  Upload,
  Users,
  X,
} from 'lucide-react';
import FarmBoundaryMap from '../components/FarmBoundaryMap';
import SimpleMapSelector from '../components/SimpleMapSelector';
import { useAuth } from '../context/AuthContext';
import { authAPI, errorMessage } from '../services/api';
import { DemoBadge } from '../components/shared/DemoBadge';
import { Loading } from '../components/shared/Loading';
import { Notice } from '../components/shared/Notice';
import { Choices, Field, RegisterShell, SelectField, StepHead, StepStrip, SubSection, Switch } from '../components/register/parts';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';
import BiosecurityAssessment from '../components/BiosecurityAssessment';

type RegistrationMethod = 'select' | 'aadhar' | 'mobile';

const METHODS = [
  {
    id: 'aadhar',
    title: 'Aadhaar Verification',
    badge: 'Recommended',
    time: '~3 mins',
    description: "Upload your Aadhaar card and we'll automatically extract your details. Complete farm profile setup with verified identity.",
    points: ['Auto-extract name, address & details', 'Government verified identity', 'Complete farm profile setup'],
  },
  {
    id: 'mobile',
    title: 'Mobile OTP',
    badge: 'Quick Setup',
    time: '~1 min',
    description: 'Quick registration with just your phone number. Verify via OTP and start using PashuMitra instantly.',
    points: ['Instant OTP verification', 'No documents required', 'Start in under a minute'],
  },
] as const;

const MOBILE_STEPS = ['Phone', 'Verify', 'Profile', 'Location', 'Species', 'Farm', 'Equipment', 'Finance', 'Biosecurity'];

const SPECIES = [
  { value: 'poultry', label: 'Poultry', icon: Bird },
  { value: 'pig', label: 'Pig', icon: PiggyBank },
  { value: 'both', label: 'Both', icon: Users },
];

const EQUIPMENT = [
  { value: 'temperature_sensor', label: 'Temperature Sensor', icon: Thermometer },
  { value: 'humidity_sensor', label: 'Humidity Sensor', icon: Droplets },
  { value: 'ultrasonic_sensor', label: 'Ultrasonic/Proximity Sensor', icon: Radio },
  { value: 'cctv', label: 'CCTV Cameras', icon: Camera },
  { value: 'microphones', label: 'Microphones', icon: Mic },
];

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  // Registration method selection
  const [registrationMethod, setRegistrationMethod] = useState<RegistrationMethod>('select');

  // Aadhar flow state
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Personal details
    name: '',
    phone: '',
    email: '',
    gender: null as string | null,
    category: null as string | null,
    annual_income: null as number | null,

    // Location
    pincode: '',
    village: '',
    land_size_acres: 0,
    farmLocation: { lat: 0, lng: 0 } as { lat: number; lng: number } | null,
    calculatedArea: 0,
    farmBoundary: [] as Array<[number, number]>,

    // Species
    species_type: 'poultry' as 'poultry' | 'pig' | 'both',

    // Poultry details
    poultry_production_type: null as string | null,
    poultry_flock_size: null as number | null,
    poultry_housing_type: null as string | null,
    poultry_batching_system: null as string | null,

    // Pig details
    pig_production_type: null as string | null,
    pig_herd_size: null as number | null,
    pig_housing_type: null as string | null,

    // Monitoring
    sensors: [] as string[],
    monitoring_equipment: [] as string[],

    // Financial profile
    has_loan: false,
    has_insurance: false,
    loan_type: null as string | null,
    insurance_type: null as string | null,

    // Password
    password: '',
    confirmPassword: ''
  });

  // Mobile OTP flow state
  const [mobileFormData, setMobileFormData] = useState({
    // Auth
    phone: '',
    otp: '',
    password: '',
    confirmPassword: '',

    // Personal Details
    name: '',
    email: '',
    gender: '' as string,
    category: '' as string,
    annual_income: '' as string,

    // Location
    state: '',
    district: '',
    village: '',
    pincode: '',
    land_size_acres: '' as string,

    // Species
    species_type: '' as 'poultry' | 'pig' | 'both' | '',

    // Poultry Details
    poultry_production_type: '' as string,
    poultry_flock_size: '' as string,
    poultry_housing_type: '' as string,
    poultry_batching_system: '' as string,

    // Pig Details
    pig_production_type: '' as string,
    pig_herd_size: '' as string,
    pig_housing_type: '' as string,

    // Monitoring
    sensors: [] as string[],
    monitoring_equipment: [] as string[],

    // Financial
    has_loan: false,
    loan_type: '' as string,
    has_insurance: false,
    insurance_type: '' as string,
  });
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [isDemoAadhaar, setIsDemoAadhaar] = useState(false);
  const [mobileStep, setMobileStep] = useState(1); // 1-9 steps
  const totalMobileSteps = 9;

  const [biosecurityData, setBiosecurityData] = useState<{ score: number, complianceLevel: string } | null>(null);

  const [aadharFile, setAadharFile] = useState<File | null>(null);
  const [aadharPreview, setAadharPreview] = useState<string | null>(null);
  const [isAutoFetching, setIsAutoFetching] = useState(false);
  const [autoFetchComplete, setAutoFetchComplete] = useState(false);
  const [aadharError, setAadharError] = useState<string | null>(null);

  // Map and location state
  const [showMap, setShowMap] = useState(false);
  const [useSimpleMap, setUseSimpleMap] = useState(false);


  const totalSteps = 7;

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMobileInputChange = (field: string, value: any) => {
    setMobileFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMobileMonitoringToggle = (equipment: string) => {
    setMobileFormData(prev => ({
      ...prev,
      monitoring_equipment: prev.monitoring_equipment.includes(equipment)
        ? prev.monitoring_equipment.filter(e => e !== equipment)
        : [...prev.monitoring_equipment, equipment]
    }));
  };

  const handleMonitoringToggle = (equipment: string) => {
    setFormData(prev => ({
      ...prev,
      monitoring_equipment: prev.monitoring_equipment.includes(equipment)
        ? prev.monitoring_equipment.filter(e => e !== equipment)
        : [...prev.monitoring_equipment, equipment]
    }));
  };

  const handleAreaCalculated = (area: number, coordinates: Array<[number, number]>) => {
    setFormData(prev => ({
      ...prev,
      calculatedArea: area,
      farmBoundary: coordinates,
    }));
  };

  const handleAadharUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setAadharFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setAadharPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Start auto-fetching from backend
      setIsAutoFetching(true);
      setAutoFetchComplete(false);
      setAadharError(null);

      try {
        const result = await authAPI.uploadAadhar(file);

        if (result.success) {
          // Auto-fill the form with extracted data
          setFormData(prev => ({
            ...prev,
            name: result.data.name || '',
            phone: result.data.phone || '',
            pincode: result.data.pincode || ''
          }));

          setIsDemoAadhaar(Boolean(result.data.demo));
          setAutoFetchComplete(!result.data.demo);
          toast.success(result.data.demo ? 'Sample details filled in' : 'Details extracted from Aadhaar!');
          setTimeout(() => setAutoFetchComplete(false), 3000);
        } else {
          setAadharError(result.message || 'Failed to extract data from Aadhaar');
          toast.error('Failed to extract Aadhaar details');
        }
      } catch (error) {
        const message = errorMessage(error, 'Error uploading Aadhaar. Please try again.');
        setAadharError(message);
        toast.error(message);
      } finally {
        setIsAutoFetching(false);
      }
    }
  };

  const removeAadharPreview = () => {
    setAadharPreview(null);
    setAadharFile(null);
    setIsAutoFetching(false);
    setAutoFetchComplete(false);
    setAadharError(null);
    setIsDemoAadhaar(false);

    // Clear auto-filled data
    setFormData(prev => ({
      ...prev,
      name: '',
      phone: '',
      pincode: ''
    }));
  };

  // Mobile OTP handlers
  const handleSendOtp = async () => {
    if (!mobileFormData.phone || mobileFormData.phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    setIsSendingOtp(true);
    toast.loading('Sending OTP...', { id: 'send-otp' });

    try {
      const result = await authAPI.sendOtp(mobileFormData.phone);

      if (result.success) {
        setMobileStep(2);
        setDemoOtp(result.data?.demo_otp || '');
        toast.success(result.message || 'OTP sent successfully!', { id: 'send-otp' });
      } else {
        toast.error(result.message || 'Failed to send OTP', { id: 'send-otp' });
      }
    } catch (error: any) {
      console.error('Send OTP error:', error);
      toast.error(errorMessage(error, 'Failed to send OTP. Please try again.'), { id: 'send-otp' });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = () => {
    // OTP verification happens during final registration API call
    // Here we just validate format and proceed to next step
    if (!mobileFormData.otp || mobileFormData.otp.length < 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    // Format is valid, proceed to next step
    setMobileStep(3);
  };

  const handleMobileRegister = async (biosecurityDataArg?: { score: number, complianceLevel: string }) => {
    // Validate required fields
    if (!mobileFormData.name || !mobileFormData.password) {
      toast.error('Please fill all required fields');
      return;
    }

    if (mobileFormData.password !== mobileFormData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (!mobileFormData.phone || !mobileFormData.otp) {
      toast.error('Phone and OTP are required');
      return;
    }

    if (!mobileFormData.state || !mobileFormData.district || !mobileFormData.village || !mobileFormData.pincode) {
      toast.error('Please complete location details');
      return;
    }

    if (!mobileFormData.species_type) {
      toast.error('Please select livestock type');
      return;
    }

    toast.loading('Creating your account...', { id: 'mobile-register' });

    try {
      // Prepare registration data according to API schema
      const registrationData: any = {
        phone: mobileFormData.phone,
        otp: mobileFormData.otp,
        password: mobileFormData.password,
        name: mobileFormData.name,
        species_type: mobileFormData.species_type,
        state: mobileFormData.state,
        district: mobileFormData.district,
        village: mobileFormData.village,
        pincode: mobileFormData.pincode,
      };

      // Optional fields
      if (mobileFormData.email) registrationData.email = mobileFormData.email;
      if (mobileFormData.gender) registrationData.gender = mobileFormData.gender;
      if (mobileFormData.category) registrationData.category = mobileFormData.category;
      if (mobileFormData.annual_income) registrationData.annual_income = mobileFormData.annual_income;
      if (mobileFormData.land_size_acres) registrationData.land_size_acres = mobileFormData.land_size_acres;

      // Poultry details (if applicable)
      if (mobileFormData.species_type === 'poultry' || mobileFormData.species_type === 'both') {
        if (mobileFormData.poultry_production_type) registrationData.poultry_production_type = mobileFormData.poultry_production_type;
        if (mobileFormData.poultry_flock_size) registrationData.poultry_flock_size = mobileFormData.poultry_flock_size;
        if (mobileFormData.poultry_housing_type) registrationData.poultry_housing_type = mobileFormData.poultry_housing_type;
        if (mobileFormData.poultry_batching_system) registrationData.poultry_batching_system = mobileFormData.poultry_batching_system;
      }

      // Pig details (if applicable)
      if (mobileFormData.species_type === 'pig' || mobileFormData.species_type === 'both') {
        if (mobileFormData.pig_production_type) registrationData.pig_production_type = mobileFormData.pig_production_type;
        if (mobileFormData.pig_herd_size) registrationData.pig_herd_size = mobileFormData.pig_herd_size;
        if (mobileFormData.pig_housing_type) registrationData.pig_housing_type = mobileFormData.pig_housing_type;
      }

      // Monitoring equipment
      if (mobileFormData.sensors && mobileFormData.sensors.length > 0) {
        registrationData.sensors = mobileFormData.sensors;
      }
      if (mobileFormData.monitoring_equipment && mobileFormData.monitoring_equipment.length > 0) {
        registrationData.monitoring_equipment = mobileFormData.monitoring_equipment;
      }

      // Financial profile
      registrationData.has_loan = mobileFormData.has_loan || false;
      if (mobileFormData.has_loan && mobileFormData.loan_type) {
        registrationData.loan_type = mobileFormData.loan_type;
      }
      registrationData.has_insurance = mobileFormData.has_insurance || false;
      if (mobileFormData.has_insurance && mobileFormData.insurance_type) {
        registrationData.insurance_type = mobileFormData.insurance_type;
      }

      // Biosecurity
      if (biosecurityDataArg || biosecurityData) {
        registrationData.biosecurity_score = (biosecurityDataArg || biosecurityData)?.score;
        registrationData.biosecurity_compliance_level = (biosecurityDataArg || biosecurityData)?.complianceLevel;
      }

      const result = await authAPI.verifyOtpAndRegister(registrationData);

      if (result.success) {
        toast.success('Account created successfully!', { id: 'mobile-register' });
        // Redirect to login page
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      } else {
        toast.error(result.message || 'Registration failed', { id: 'mobile-register' });
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      toast.error(errorMessage(error, 'Registration failed. Please try again.'), { id: 'mobile-register' });
    }
  };

  const handleSubmit = async (biosecurityDataArg?: { score: number, complianceLevel: string }) => {
    if (!aadharFile) {
      toast.error('Please upload Aadhaar card');
      return;
    }

    // Validate that we have the required extracted data
    if (!formData.name || !formData.phone) {
      toast.error('Name and phone number are required');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    toast.loading('Creating account...', { id: 'register' });

    try {
      const formDataSubmit = new FormData();

      // Required fields  
      formDataSubmit.append('aadhar', aadharFile);
      formDataSubmit.append('password', formData.password);
      formDataSubmit.append('species_type', formData.species_type);

      // Personal details (including name and phone) - Make these required
      formDataSubmit.append('name', formData.name || '');
      formDataSubmit.append('phone', formData.phone || '');
      if (formData.email) formDataSubmit.append('email', formData.email);
      if (formData.gender) formDataSubmit.append('gender', formData.gender);
      if (formData.category) formDataSubmit.append('category', formData.category);
      if (formData.annual_income) formDataSubmit.append('annual_income', formData.annual_income.toString());

      // Location
      if (formData.pincode) formDataSubmit.append('pincode', formData.pincode);
      if (formData.village) formDataSubmit.append('village', formData.village);
      if (formData.land_size_acres) formDataSubmit.append('land_size_acres', formData.land_size_acres.toString());

      if (formData.farmBoundary.length) {
        formDataSubmit.append('farm_boundary', JSON.stringify(formData.farmBoundary));
        formDataSubmit.append('calculated_area', formData.calculatedArea.toString());
      }

      // Species details
      if (formData.poultry_production_type) formDataSubmit.append('poultry_production_type', formData.poultry_production_type);
      if (formData.poultry_flock_size) formDataSubmit.append('poultry_flock_size', formData.poultry_flock_size.toString());
      if (formData.poultry_housing_type) formDataSubmit.append('poultry_housing_type', formData.poultry_housing_type);
      if (formData.poultry_batching_system) formDataSubmit.append('poultry_batching_system', formData.poultry_batching_system);

      if (formData.pig_production_type) formDataSubmit.append('pig_production_type', formData.pig_production_type);
      if (formData.pig_herd_size) formDataSubmit.append('pig_herd_size', formData.pig_herd_size.toString());
      if (formData.pig_housing_type) formDataSubmit.append('pig_housing_type', formData.pig_housing_type);

      // Monitoring (arrays)
      formDataSubmit.append('sensors', JSON.stringify(formData.sensors));
      formDataSubmit.append('monitoring_equipment', JSON.stringify(formData.monitoring_equipment));

      // Financial profile
      formDataSubmit.append('has_loan', formData.has_loan.toString());
      formDataSubmit.append('has_insurance', formData.has_insurance.toString());
      if (formData.loan_type) formDataSubmit.append('loan_type', formData.loan_type);
      if (formData.insurance_type) formDataSubmit.append('insurance_type', formData.insurance_type);

      // Biosecurity
      if (biosecurityDataArg || biosecurityData) {
        formDataSubmit.append('biosecurity_score', ((biosecurityDataArg || biosecurityData)?.score || 0).toString());
        formDataSubmit.append('biosecurity_compliance_level', (biosecurityDataArg || biosecurityData)?.complianceLevel || '');
      }

      const response = await authAPI.register(formDataSubmit);

      if (response.success) {
        // Registration successful - store the token and user data
        localStorage.setItem('token', response.data.token);

        // Create farmer object from the response data
        const farmerData = {
          id: response.data.id || 'temp-id',
          name: formData.name || '',
          phone: formData.phone || '',
          aadharNumber: formData.phone || '',
          pincode: formData.pincode || '',
          farmLocation: formData.farmLocation || { lat: 0, lng: 0 },
          farmBoundary: formData.farmBoundary || [],
          calculatedArea: formData.calculatedArea || 0,
          species: formData.species_type as 'poultry' | 'pig' | 'both',
          sensors: {
            earTag: formData.sensors.includes('ear_tag'),
            nfc: formData.sensors.includes('nfc'),
            other: formData.sensors.includes('other')
          },
          monitoring: {
            cctv: formData.monitoring_equipment.includes('cctv'),
            microphones: formData.monitoring_equipment.includes('microphones')
          },
          createdAt: new Date().toISOString(),
        };

        register(farmerData);
        toast.success('Registration successful!', { id: 'register' });
        navigate('/dashboard');
      } else {
        toast.error(response.message || 'Registration failed', { id: 'register' });
      }
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(errorMessage(error, 'Registration failed. Please try again.'), { id: 'register' });
    }
  };

  const nextStep = () => {
    if (currentStep < totalSteps) setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const goBackToMethodSelection = () => {
    setRegistrationMethod('select');
    setCurrentStep(1);
    setMobileStep(1);
  };

  // Method Selection Screen
  if (registrationMethod === 'select') {
    return (
      <RegisterShell wide>
        <div className="pb-9 pt-10 lg:pt-14">
          <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.018em] sm:text-[52px]">Create Your Farm Account</h1>
          <p className="mt-3 max-w-[60ch] text-lg leading-normal">
            Choose your preferred registration method to get started with AI-powered livestock management
          </p>
          <p className="mt-2 text-stone">Join 10,000+ farmers on PashuMitra</p>
        </div>

        <div className="grid border-b border-t-[1.5px] border-b-rule border-t-ink md:grid-cols-2">
          {METHODS.map(({ id, title, badge, time, description, points }) => (
            <button
              key={id}
              onClick={() => setRegistrationMethod(id)}
              className="group flex flex-col border-rule px-3 py-7 text-left transition-colors hover:bg-brick-wash max-md:border-t max-md:first:border-t-0 md:border-l md:px-7 md:first:border-l-0"
            >
              <span className="flex w-full justify-between gap-4 text-stone"><span className="font-medium text-ink">{badge}</span><span>{time}</span></span>
              <h3 className="mt-3 font-display text-[30px] font-medium leading-tight group-hover:text-brick">{title}</h3>
              <span className="mt-2 leading-relaxed">{description}</span>
              <span className="my-5 block w-full">
                {points.map((point) => <span key={point} className="block border-t border-rule py-2">{point}</span>)}
              </span>
              <span className={cn('mt-auto', id === 'aadhar' ? 'btn-primary' : 'btn-outline')}>
                Get Started <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
              </span>
            </button>
          ))}
        </div>

        <p className="mt-6 flex flex-wrap gap-x-8 gap-y-1 text-stone">
          <span>Secure & Private</span><span>GDPR Compliant</span><span>256-bit Encryption</span>
        </p>
      </RegisterShell>
    );
  }

  // Mobile OTP Registration Flow - 9 Steps
  if (registrationMethod === 'mobile') {
    const nextMobileStep = () => {
      if (mobileStep < totalMobileSteps) setMobileStep(mobileStep + 1);
    };

    const prevMobileStep = () => {
      if (mobileStep > 1) setMobileStep(mobileStep - 1);
    };

    /** Value and change handler of one form field */
    const bind = (field: keyof typeof mobileFormData, clean = (value: string) => value) => ({
      value: mobileFormData[field] as string,
      onChange: (e: { target: { value: string } }) => handleMobileInputChange(field, clean(e.target.value)),
    });
    const digits = (value: string) => value.replace(/\D/g, '');

    const stepButtons = (disabled = false, withBack = true) => (
      <div className="mt-8 flex flex-wrap-reverse justify-between gap-3 border-t border-rule pt-5">
        {withBack ? <button onClick={prevMobileStep} className="btn-outline">Back</button> : <span />}
        <button onClick={nextMobileStep} disabled={disabled} className="btn-primary max-sm:flex-1 sm:min-w-[180px]">
          Continue <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>
    );

    return (
      <RegisterShell onBack={goBackToMethodSelection}>
        <StepStrip title="Mobile Registration" step={mobileStep} total={totalMobileSteps} label={MOBILE_STEPS[mobileStep - 1]} />

        {mobileStep === 1 && (
          <>
            <StepHead title="Enter Your Phone Number" note="We'll send a 6-digit verification code" />
            <label className="block max-w-md">
              <span className="field-label">Mobile Number</span>
              <span className="flex">
                <span className="flex items-center border border-r-0 border-stone px-3 text-lg text-stone">+91</span>
                <input type="tel" {...bind('phone', digits)} className="field min-h-[52px] text-lg" placeholder="9876543210" maxLength={10} />
              </span>
            </label>
            <button onClick={handleSendOtp} disabled={isSendingOtp || mobileFormData.phone.length < 10} className="btn-primary mt-6 min-h-[48px]">
              {isSendingOtp ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Sending OTP...</> : 'Send Verification Code'}
            </button>
          </>
        )}

        {mobileStep === 2 && (
          <>
            <StepHead title="Verify Your Number" />
            <p className="-mt-4 mb-3">Enter the 6-digit code sent to <span className="font-semibold">+91 {mobileFormData.phone}</span></p>
            {demoOtp && <DemoBadge>Demo: no text message was sent. Your code is {demoOtp}</DemoBadge>}
            <label className="mt-5 block max-w-xs">
              <span className="field-label">Verification Code</span>
              <input type="text" inputMode="numeric" autoComplete="one-time-code" {...bind('otp', digits)} className="field min-h-[56px] font-display text-[28px] tracking-[0.3em]" placeholder="••••••" maxLength={6} />
            </label>
            <button onClick={handleVerifyOtp} disabled={mobileFormData.otp.length < 6} className="btn-primary mt-6 min-h-[48px]">Continue</button>
            <div className="mt-6 flex flex-wrap gap-x-8 border-t border-rule pt-3">
              <button onClick={() => setMobileStep(1)} className="text-link min-h-[44px]">Change number</button>
              <button onClick={handleSendOtp} disabled={isSendingOtp} className="text-link min-h-[44px] disabled:opacity-60">{isSendingOtp ? 'Sending...' : 'Resend OTP'}</button>
            </div>
          </>
        )}

        {mobileStep === 3 && (
          <>
            <StepHead title="Personal Details" note="Tell us about yourself" />
            <p className="mb-5 border-y border-rule py-2.5"><span className="text-stone">Phone Number </span><span className="font-semibold">+91 {mobileFormData.phone}</span></p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name" required type="text" {...bind('name')} placeholder="Rajesh Kumar Singh" className="sm:col-span-2" />
              <Field label="Email Address" type="email" {...bind('email')} placeholder="rajesh@example.com" className="sm:col-span-2" />
              <SelectField label="Gender" {...bind('gender')} options={[['', 'Select'], ['male', 'Male'], ['female', 'Female'], ['other', 'Other']]} />
              <SelectField label="Category" {...bind('category')} options={[['', 'Select'], ['General', 'General'], ['OBC', 'OBC'], ['SC', 'SC'], ['ST', 'ST']]} />
              <Field label="Annual Income (₹)" type="number" {...bind('annual_income')} placeholder="500000" className="sm:col-span-2" />
              <Field label="Password" required type="password" {...bind('password')} placeholder="••••••••" />
              <Field label="Confirm" required type="password" {...bind('confirmPassword')} placeholder="••••••••" />
            </div>
            {mobileFormData.password && mobileFormData.confirmPassword && mobileFormData.password !== mobileFormData.confirmPassword && (
              <p role="alert" className="mt-3 flex items-center gap-2 font-medium text-brick"><X className="h-5 w-5" aria-hidden /> Passwords don't match</p>
            )}
            {stepButtons(!mobileFormData.name || !mobileFormData.password || mobileFormData.password !== mobileFormData.confirmPassword, false)}
          </>
        )}

        {mobileStep === 4 && (
          <>
            <StepHead title="Farm Location" note="Where is your farm located?" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="State" required type="text" {...bind('state')} placeholder="Madhya Pradesh" />
              <Field label="District" required type="text" {...bind('district')} placeholder="Indore" />
              <Field label="Village" required type="text" {...bind('village')} placeholder="Khajrana" />
              <Field label="Pincode" required type="text" inputMode="numeric" {...bind('pincode', digits)} placeholder="452001" maxLength={6} />
              <Field label="Land Size (Acres)" type="number" step="0.1" {...bind('land_size_acres')} placeholder="2.5" />
            </div>
            {stepButtons(!mobileFormData.state || !mobileFormData.district || !mobileFormData.village || !mobileFormData.pincode)}
          </>
        )}

        {mobileStep === 5 && (
          <>
            <StepHead title="Select Livestock Type" note="What type of livestock do you raise?" />
            <Choices className="sm:grid-cols-3" options={SPECIES} isChosen={(value) => mobileFormData.species_type === value} onChoose={(value) => handleMobileInputChange('species_type', value)} />
            {stepButtons(!mobileFormData.species_type)}
          </>
        )}

        {mobileStep === 6 && (
          <>
            <StepHead title="Livestock Details" note="Tell us about your farm setup" />
            {(mobileFormData.species_type === 'poultry' || mobileFormData.species_type === 'both') && (
              <SubSection title="Poultry Details">
                <SelectField label="Production Type" {...bind('poultry_production_type')} options={[['', 'Production Type'], ['layers', 'Layers'], ['broilers', 'Broilers'], ['breeders', 'Breeders'], ['desi', 'Desi/Backyard']]} />
                <Field label="Flock Size" type="number" placeholder="Flock Size" {...bind('poultry_flock_size')} />
                <SelectField label="Housing Type" {...bind('poultry_housing_type')} options={[['', 'Housing Type'], ['open', 'Open House'], ['closed', 'Closed/Environment Controlled']]} />
                <SelectField label="Batching System" {...bind('poultry_batching_system')} options={[['', 'Batching System'], ['all-in-all-out', 'All-in All-out'], ['continuous', 'Continuous'], ['multi-age', 'Multi-age']]} />
              </SubSection>
            )}
            {(mobileFormData.species_type === 'pig' || mobileFormData.species_type === 'both') && (
              <SubSection title="Pig Details">
                <SelectField label="Production Type" {...bind('pig_production_type')} options={[['', 'Production Type'], ['breeding', 'Breeding'], ['fattening', 'Fattening'], ['farrow-to-finish', 'Farrow to Finish'], ['backyard', 'Backyard']]} />
                <Field label="Herd Size" type="number" placeholder="Herd Size" {...bind('pig_herd_size')} />
                <SelectField label="Housing Type" {...bind('pig_housing_type')} options={[['', 'Housing Type'], ['open', 'Open Housing'], ['closed', 'Closed/Climate Controlled']]} />
              </SubSection>
            )}
            {stepButtons()}
          </>
        )}

        {mobileStep === 7 && (
          <>
            <StepHead title="Monitoring Equipment" note="What equipment do you have installed?" />
            <Choices className="sm:grid-cols-2" options={EQUIPMENT} isChosen={(value) => mobileFormData.monitoring_equipment.includes(value)} onChoose={handleMobileMonitoringToggle} />
            {stepButtons()}
          </>
        )}

        {mobileStep === 8 && (
          <>
            <StepHead title="Financial Profile" note="Help us recommend relevant schemes" />
            <div className="border-b border-rule">
              <Switch title="Agricultural Loan" note="Do you have any active loans?" isOn={mobileFormData.has_loan} onToggle={() => handleMobileInputChange('has_loan', !mobileFormData.has_loan)}>
                <input type="text" aria-label="Loan type" {...bind('loan_type')} className="field" placeholder="e.g., KCC, Agricultural Loan, etc." />
              </Switch>
              <Switch title="Livestock Insurance" note="Do you have insurance coverage?" isOn={mobileFormData.has_insurance} onToggle={() => handleMobileInputChange('has_insurance', !mobileFormData.has_insurance)}>
                <input type="text" aria-label="Insurance type" {...bind('insurance_type')} className="field" placeholder="e.g., Livestock Insurance, PMFBY, etc." />
              </Switch>
            </div>
            <p className="mt-6 font-semibold text-leaf">Ready to Register!</p>
            <p className="leading-normal">You've provided all the required information. Click below to complete your registration.</p>
            {stepButtons()}
          </>
        )}

        {mobileStep === 9 && (
          <BiosecurityAssessment
            onComplete={(score, complianceLevel) => {
              setBiosecurityData({ score, complianceLevel });
              return handleMobileRegister({ score, complianceLevel });
            }}
            onBack={prevMobileStep}
          />
        )}
      </RegisterShell>
    );
  }

  // Aadhaar Registration Flow
  /** Value and change handler of one form field; empty answers are kept as null where the form allows it */
  const bind = (field: keyof typeof formData, read: (value: string) => unknown = (value) => value) => ({
    value: (formData[field] as string | number | null) || '',
    onChange: (e: { target: { value: string } }) => handleInputChange(field, read(e.target.value)),
  });
  const orNull = (value: string) => value || null;
  const wholeNumber = (value: string) => parseInt(value) || null;
  const passwordsMatch = formData.password === formData.confirmPassword;

  return (
    <RegisterShell onBack={goBackToMethodSelection}>
      <StepStrip title="Aadhaar Registration" note="Complete your farm profile" step={currentStep} total={totalSteps} />

      {currentStep === 1 && (
        <>
          <StepHead title="Personal Details" />
          <p className="field-label">Upload Aadhar Card</p>
          {!aadharPreview ? (
            <div>
              <input type="file" accept="image/*,.pdf" onChange={handleAadharUpload} className="peer sr-only" id="aadhar-upload" />
              <label htmlFor="aadhar-upload" className="flex cursor-pointer items-center gap-4 border border-dashed border-stone px-5 py-7 transition-colors hover:border-ink hover:bg-brick-wash peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
                <Upload className="h-7 w-7 flex-none" strokeWidth={1.6} aria-hidden />
                <span className="leading-snug">
                  <span className="block font-semibold">Click to upload or drag and drop</span>
                  <span className="text-stone">Auto-fetch details from Aadhar card</span>
                </span>
              </label>
            </div>
          ) : (
            <div className="border border-ink p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 font-semibold text-leaf"><CheckCircle2 className="h-5 w-5" aria-hidden /> Aadhar Card Uploaded</h3>
                <button onClick={removeAadharPreview} aria-label="Remove card" className="icon-btn -my-2 -mr-3"><X className="h-5 w-5" /></button>
              </div>
              <img src={aadharPreview} alt="Aadhar Card Preview" className="h-48 max-w-full object-contain" />
              <div className="mt-3 space-y-2 empty:hidden">
                {isAutoFetching && <Loading>Extracting details...</Loading>}
                {autoFetchComplete && <p role="status" className="font-medium text-leaf">Details auto-filled!</p>}
                {isDemoAadhaar && <DemoBadge>Demo: your card was not read. Replace the sample details below with your own.</DemoBadge>}
                {aadharError && <Notice>{aadharError}</Notice>}
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Full Name" type="text" placeholder="Full Name" {...bind('name')} disabled={isAutoFetching} className="sm:col-span-2" />
            <Field label="Phone Number" type="tel" placeholder="Phone Number" {...bind('phone')} disabled={isAutoFetching} />
            <Field label="Email (Optional)" type="email" placeholder="Email (Optional)" {...bind('email')} disabled={isAutoFetching} />
            <SelectField label="Gender (Optional)" {...bind('gender', orNull)} disabled={isAutoFetching} options={[['', 'Select Gender (Optional)'], ['male', 'Male'], ['female', 'Female'], ['other', 'Other']]} />
            <SelectField label="Category (Optional)" {...bind('category', orNull)} disabled={isAutoFetching} options={[['', 'Select Category (Optional)'], ['SC', 'SC'], ['ST', 'ST'], ['OBC', 'OBC'], ['General', 'General'], ['Other', 'Other']]} />
            <Field label="Annual Income (Optional)" type="number" placeholder="Annual Income (Optional)" {...bind('annual_income', (value) => parseFloat(value) || null)} disabled={isAutoFetching} />
          </div>
        </>
      )}

      {currentStep === 2 && (
        <>
          <StepHead title="Farm Location & Mapping" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pincode" type="text" inputMode="numeric" placeholder="Pincode" {...bind('pincode')} />
            <Field label="Village" type="text" placeholder="Village" {...bind('village')} />
          </div>
          <div className="mt-7 border-t border-rule pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="section-title">Farm Boundary Mapping</p>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => { setShowMap(true); setUseSimpleMap(false); }} className="btn-primary">Draw Boundary</button>
                <button onClick={() => { setShowMap(true); setUseSimpleMap(true); }} className="btn-outline">Pin Location</button>
              </div>
            </div>
            {formData.calculatedArea > 0 && (
              <div className="mt-4 bg-brick-wash px-4 py-3">
                <p><strong className="font-semibold">Calculated Area:</strong> {formData.calculatedArea.toFixed(2)} hectares ({(formData.calculatedArea * 2.471).toFixed(2)} acres)</p>
                <p className="text-stone">{formData.farmBoundary.length} boundary points recorded</p>
              </div>
            )}
          </div>

          {showMap && (
            <div className="dialog-backdrop">
              <div role="dialog" aria-modal="true" aria-labelledby="map-title" className="dialog max-w-4xl">
                <div className="dialog-head">
                  <h3 id="map-title" className="font-display text-2xl font-medium">{useSimpleMap ? 'Pin Farm Location' : 'Draw Farm Boundary'}</h3>
                  <button onClick={() => setShowMap(false)} aria-label="Close map" className="icon-btn -mr-3 -mt-1"><X className="h-5 w-5" /></button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                  {useSimpleMap ? (
                    <SimpleMapSelector
                      onAreaCalculated={(area, coordinates) => {
                        handleAreaCalculated(area, coordinates);
                        setShowMap(false);
                      }}
                    />
                  ) : (
                    <FarmBoundaryMap pincode={formData.pincode || ''} onAreaCalculated={handleAreaCalculated} />
                  )}
                </div>
                <div className="flex flex-none justify-end gap-3 border-t border-rule px-5 py-4">
                  <button onClick={() => setShowMap(false)} className="btn-outline">Close</button>
                  <button onClick={() => setShowMap(false)} className="btn-primary">Save</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {currentStep === 3 && (
        <>
          <StepHead title="Species Selection" note="Select the type of livestock you farm" />
          <Choices className="sm:grid-cols-3" options={SPECIES} isChosen={(value) => formData.species_type === value} onChoose={(value) => handleInputChange('species_type', value)} />

          {(formData.species_type === 'poultry' || formData.species_type === 'both') && (
            <SubSection title="Poultry Details">
              <SelectField label="Production Type" {...bind('poultry_production_type', orNull)} options={[['', 'Production Type'], ['broilers', 'Broilers'], ['layers', 'Layers'], ['backyard', 'Backyard']]} />
              <Field label="Flock Size" type="number" placeholder="Flock Size" {...bind('poultry_flock_size', wholeNumber)} />
              <SelectField label="Housing Type" {...bind('poultry_housing_type', orNull)} options={[['', 'Housing Type'], ['open', 'Open'], ['closed', 'Closed']]} />
              <SelectField label="Batching System" {...bind('poultry_batching_system', orNull)} options={[['', 'Batching System'], ['all-in-all-out', 'All-In All-Out'], ['continuous', 'Continuous']]} />
            </SubSection>
          )}

          {(formData.species_type === 'pig' || formData.species_type === 'both') && (
            <SubSection title="Pig Details">
              <SelectField label="Production Type" {...bind('pig_production_type', orNull)} options={[['', 'Production Type'], ['breeding', 'Breeding'], ['fattening', 'Fattening'], ['farrow_to_finish', 'Farrow to Finish'], ['backyard', 'Backyard']]} />
              <Field label="Herd Size" type="number" placeholder="Herd Size" {...bind('pig_herd_size', wholeNumber)} />
              <SelectField label="Housing Type" {...bind('pig_housing_type', orNull)} options={[['', 'Housing Type'], ['indoor', 'Indoor Housing'], ['outdoor', 'Outdoor/Pasture'], ['mixed', 'Mixed System'], ['traditional', 'Traditional']]} />
            </SubSection>
          )}
        </>
      )}

      {currentStep === 4 && (
        <>
          <StepHead title="Monitoring Equipment" note="Select the monitoring equipment you use" />
          <Choices className="sm:grid-cols-2" options={EQUIPMENT} isChosen={(value) => formData.monitoring_equipment.includes(value)} onChoose={handleMonitoringToggle} />
        </>
      )}

      {currentStep === 5 && (
        <>
          <StepHead title="Financial Profile" note="Optional financial information" />
          <div className="border-b border-rule">
            <Switch title="Do you have an agricultural loan?" note="This helps us suggest relevant schemes" isOn={formData.has_loan} onToggle={() => handleInputChange('has_loan', !formData.has_loan)}>
              <SelectField label="Loan Type" {...bind('loan_type', orNull)} options={[['', 'Select Loan Type'], ['kcc', 'Kisan Credit Card'], ['crop_loan', 'Crop Loan'], ['term_loan', 'Term Loan'], ['other', 'Other']]} />
            </Switch>
            <Switch title="Do you have livestock insurance?" note="Insurance coverage information" isOn={formData.has_insurance} onToggle={() => handleInputChange('has_insurance', !formData.has_insurance)}>
              <SelectField label="Insurance Type" {...bind('insurance_type', orNull)} options={[['', 'Select Insurance Type'], ['livestock_insurance', 'Livestock Insurance Scheme'], ['poultry_insurance', 'Poultry Insurance'], ['private', 'Private Insurance'], ['other', 'Other']]} />
            </Switch>
          </div>
        </>
      )}

      {currentStep === 6 && (
        <>
          <StepHead title="Set Your Password" note="Create a secure password for your account" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Create Password" type="password" placeholder="Create Password" {...bind('password')} />
            <Field label="Confirm Password" type="password" placeholder="Confirm Password" {...bind('confirmPassword')} />
          </div>
          {formData.password && formData.confirmPassword && (
            <p role="status" className={cn('mt-4 flex items-center gap-2 font-medium', passwordsMatch ? 'text-leaf' : 'text-brick')}>
              {passwordsMatch ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : <X className="h-5 w-5" aria-hidden />}
              {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
            </p>
          )}
        </>
      )}

      {currentStep === 7 && (
        <BiosecurityAssessment
          onComplete={(score, complianceLevel) => {
            setBiosecurityData({ score, complianceLevel });
            return handleSubmit({ score, complianceLevel });
          }}
          onBack={prevStep}
        />
      )}

      {currentStep < totalSteps && (
        <div className="mt-8 flex flex-wrap-reverse justify-between gap-3 border-t border-rule pt-5">
          <button onClick={prevStep} disabled={currentStep === 1} className="btn-outline">Previous</button>
          <button onClick={nextStep} className="btn-primary max-sm:flex-1 sm:min-w-[180px]">
            Next Step <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      )}
    </RegisterShell>
  );
};

export default Register;

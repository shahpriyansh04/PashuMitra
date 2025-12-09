import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  Phone,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Bird,
  PiggyBank,
  Users as UsersIcon,
  Activity,
  Camera,
  Mic,
  Lock,
  Upload,
  X,
  Loader2,
  CheckCircle,
  Map,
  Shield,
  CreditCard,
  Smartphone,
  ArrowRight,
  Fingerprint,
  MessageSquare,
  Sparkles,
  Zap,
  FileCheck,
  Clock,
  Mail,
  Building2,
  Home,
  Ruler,
  Thermometer,
  Droplets,
  Radio,
  Wifi,
  DollarSign,
  FileText,
  BadgeCheck,
} from 'lucide-react';
import FarmBoundaryMap from '../components/FarmBoundaryMap';
import SimpleMapSelector from '../components/SimpleMapSelector';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { cn } from '../lib/utils';
import toast, { Toaster } from 'react-hot-toast';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';

type RegistrationMethod = 'select' | 'aadhar' | 'mobile';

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
  const [mobileStep, setMobileStep] = useState(1); // 1-8 steps
  const totalMobileSteps = 8;

  const [aadharFile, setAadharFile] = useState<File | null>(null);
  const [aadharPreview, setAadharPreview] = useState<string | null>(null);
  const [isAutoFetching, setIsAutoFetching] = useState(false);
  const [autoFetchComplete, setAutoFetchComplete] = useState(false);
  const [aadharError, setAadharError] = useState<string | null>(null);

  // Map and location state
  const [showMap, setShowMap] = useState(false);
  const [useSimpleMap, setUseSimpleMap] = useState(false);


  const totalSteps = 6;

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMobileInputChange = (field: string, value: any) => {
    setMobileFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMobileSensorToggle = (sensor: string) => {
    setMobileFormData(prev => ({
      ...prev,
      sensors: prev.sensors.includes(sensor)
        ? prev.sensors.filter(s => s !== sensor)
        : [...prev.sensors, sensor]
    }));
  };

  const handleMobileMonitoringToggle = (equipment: string) => {
    setMobileFormData(prev => ({
      ...prev,
      monitoring_equipment: prev.monitoring_equipment.includes(equipment)
        ? prev.monitoring_equipment.filter(e => e !== equipment)
        : [...prev.monitoring_equipment, equipment]
    }));
  };

  const handleSensorToggle = (sensor: string) => {
    setFormData(prev => ({
      ...prev,
      sensors: prev.sensors.includes(sensor)
        ? prev.sensors.filter(s => s !== sensor)
        : [...prev.sensors, sensor]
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

          setAutoFetchComplete(true);
          toast.success('Details extracted from Aadhaar!');
          setTimeout(() => setAutoFetchComplete(false), 3000);
        } else {
          setAadharError(result.message || 'Failed to extract data from Aadhaar');
          toast.error('Failed to extract Aadhaar details');
        }
      } catch (error) {
        setAadharError('Error uploading Aadhaar. Please try again.');
        toast.error('Error uploading Aadhaar');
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
        toast.success('OTP sent successfully!', { id: 'send-otp' });
      } else {
        toast.error(result.message || 'Failed to send OTP', { id: 'send-otp' });
      }
    } catch (error: any) {
      console.error('Send OTP error:', error);
      toast.error(error.response?.data?.message || 'Failed to send OTP. Please try again.', { id: 'send-otp' });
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

  const handleMobileRegister = async () => {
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
      const errorMessage = error.response?.data?.message || error.message || 'Registration failed. Please try again.';
      toast.error(errorMessage, { id: 'mobile-register' });
    }
  };

  const handleSubmit = async () => {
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
      toast.error('Registration failed. Please try again.', { id: 'register' });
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30 py-8 px-4">
        <Toaster position="top-right" />

        <div className="max-w-5xl mx-auto">
          {/* Header Section */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              <span>Join 10,000+ farmers on PashuMitra</span>
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-slate-800 mb-4">
              Create Your{' '}
              <GradientText>Farm Account</GradientText>
            </h1>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Choose your preferred registration method to get started with AI-powered livestock management
            </p>
          </div>

          {/* Method Selection Cards */}
          <div className="grid md:grid-cols-2 gap-6 mb-10">
            {/* Aadhaar Registration Card */}
            <button
              onClick={() => setRegistrationMethod('aadhar')}
              className="text-left group"
            >
              <GlowCard className="h-full hover:shadow-xl transition-shadow duration-300">
                <div className="p-8">
                  {/* Badge */}
                  <div className="flex items-center justify-between mb-6">
                    <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold">
                      Recommended
                    </span>
                    <div className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs">~3 mins</span>
                    </div>
                  </div>

                  {/* Icon */}
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/25 mb-6 group-hover:scale-110 transition-transform duration-300">
                    <CreditCard className="w-8 h-8 text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="text-2xl font-bold text-slate-800 mb-3">
                    Aadhaar Verification
                  </h3>
                  <p className="text-slate-600 mb-6 leading-relaxed">
                    Upload your Aadhaar card and we'll automatically extract your details. Complete farm profile setup with verified identity.
                  </p>

                  {/* Features */}
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <Zap className="w-4 h-4 text-emerald-600" />
                      </div>
                      <span className="text-sm text-slate-700">Auto-extract name, address & details</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <FileCheck className="w-4 h-4 text-emerald-600" />
                      </div>
                      <span className="text-sm text-slate-700">Government verified identity</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <Shield className="w-4 h-4 text-emerald-600" />
                      </div>
                      <span className="text-sm text-slate-700">Complete farm profile setup</span>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                    <span className="text-emerald-600 font-semibold group-hover:text-emerald-700 transition-colors">
                      Get Started
                    </span>
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
                      <ArrowRight className="w-5 h-5 text-emerald-600 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                </div>
              </GlowCard>
            </button>

            {/* Mobile OTP Registration Card */}
            <button
              onClick={() => setRegistrationMethod('mobile')}
              className="text-left group"
            >
              <GlowCard className="h-full hover:shadow-xl transition-shadow duration-300">
                <div className="p-8">
                  {/* Badge */}
                  <div className="flex items-center justify-between mb-6">
                    <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                      Quick Setup
                    </span>
                    <div className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs">~1 min</span>
                    </div>
                  </div>

                  {/* Icon */}
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25 mb-6 group-hover:scale-110 transition-transform duration-300">
                    <Smartphone className="w-8 h-8 text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="text-2xl font-bold text-slate-800 mb-3">
                    Mobile OTP
                  </h3>
                  <p className="text-slate-600 mb-6 leading-relaxed">
                    Quick registration with just your phone number. Verify via OTP and start using PashuMitra instantly.
                  </p>

                  {/* Features */}
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <MessageSquare className="w-4 h-4 text-blue-600" />
                      </div>
                      <span className="text-sm text-slate-700">Instant OTP verification</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="w-4 h-4 text-blue-600" />
                      </div>
                      <span className="text-sm text-slate-700">No documents required</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <Zap className="w-4 h-4 text-blue-600" />
                      </div>
                      <span className="text-sm text-slate-700">Start in under a minute</span>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                    <span className="text-blue-600 font-semibold group-hover:text-blue-700 transition-colors">
                      Get Started
                    </span>
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center group-hover:bg-blue-500 transition-colors">
                      <ArrowRight className="w-5 h-5 text-blue-600 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                </div>
              </GlowCard>
            </button>
          </div>

          {/* Bottom Section */}
          <div className="text-center">
            <div className="inline-flex items-center gap-6 px-6 py-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <p className="text-slate-600">
                Already have an account?
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-semibold text-sm shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 transition-all"
              >
                Sign In
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="flex items-center justify-center gap-8 mt-8">
              <div className="flex items-center gap-2 text-slate-500">
                <Shield className="w-5 h-5 text-emerald-500" />
                <span className="text-sm">Secure & Private</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
                <span className="text-sm">GDPR Compliant</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <Lock className="w-5 h-5 text-emerald-500" />
                <span className="text-sm">256-bit Encryption</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mobile OTP Registration Flow - 8 Steps
  if (registrationMethod === 'mobile') {
    const mobileStepLabels = [
      { step: 1, label: 'Phone', icon: Phone },
      { step: 2, label: 'Verify', icon: Fingerprint },
      { step: 3, label: 'Profile', icon: User },
      { step: 4, label: 'Location', icon: MapPin },
      { step: 5, label: 'Species', icon: Bird },
      { step: 6, label: 'Farm', icon: Home },
      { step: 7, label: 'Equipment', icon: Activity },
      { step: 8, label: 'Finance', icon: DollarSign },
    ];

    const nextMobileStep = () => {
      if (mobileStep < totalMobileSteps) setMobileStep(mobileStep + 1);
    };

    const prevMobileStep = () => {
      if (mobileStep > 1) setMobileStep(mobileStep - 1);
    };

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 py-6 px-4">
        <Toaster position="top-right" />

        <div className="max-w-2xl mx-auto">
          {/* Back Button */}
          <button
            onClick={goBackToMethodSelection}
            className="flex items-center gap-2 text-slate-600 hover:text-blue-600 mb-6 transition-colors group"
          >
            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="font-medium">Back to options</span>
          </button>

          {/* Header */}
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25 mx-auto mb-3">
              <Smartphone className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 mb-1">Mobile Registration</h1>
            <p className="text-slate-500 text-sm">Step {mobileStep} of {totalMobileSteps}</p>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500">
                {mobileStepLabels[mobileStep - 1]?.label}
              </span>
              <span className="text-xs font-medium text-blue-600">
                {Math.round((mobileStep / totalMobileSteps) * 100)}%
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-500 ease-out"
                style={{ width: `${(mobileStep / totalMobileSteps) * 100}%` }}
              />
            </div>
          </div>

          {/* Step 1: Phone Number */}
          {mobileStep === 1 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Enter Your Phone Number</h2>
                  <p className="text-slate-500 text-sm">We'll send a 6-digit verification code</p>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
                    <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Phone className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    Mobile Number
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">+91</span>
                    <input
                      type="tel"
                      value={mobileFormData.phone}
                      onChange={(e) => handleMobileInputChange('phone', e.target.value.replace(/\D/g, ''))}
                      className="w-full pl-14 pr-4 py-4 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-0 outline-none transition-colors text-lg font-medium"
                      placeholder="9876543210"
                      maxLength={10}
                    />
                  </div>
                </div>

                <button
                  onClick={handleSendOtp}
                  disabled={isSendingOtp || mobileFormData.phone.length < 10}
                  className={cn(
                    'w-full py-4 rounded-xl font-semibold text-white',
                    'bg-gradient-to-r from-blue-500 to-cyan-500',
                    'shadow-lg shadow-blue-500/25',
                    'hover:shadow-xl hover:shadow-blue-500/30',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    'flex items-center justify-center gap-2 transition-all'
                  )}
                >
                  {isSendingOtp ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-5 h-5" />
                      <span>Send Verification Code</span>
                    </>
                  )}
                </button>
              </div>
            </GlowCard>
          )}

          {/* Step 2: OTP Verification */}
          {mobileStep === 2 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Verify Your Number</h2>
                  <p className="text-slate-500 text-sm">
                    Enter the 6-digit code sent to{' '}
                    <span className="font-semibold text-slate-700">+91 {mobileFormData.phone}</span>
                  </p>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
                    <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Fingerprint className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    Verification Code
                  </label>
                  <input
                    type="text"
                    value={mobileFormData.otp}
                    onChange={(e) => handleMobileInputChange('otp', e.target.value.replace(/\D/g, ''))}
                    className="w-full px-4 py-4 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-0 outline-none transition-colors text-2xl text-center tracking-[0.5em] font-mono"
                    placeholder="••••••"
                    maxLength={6}
                  />
                </div>

                <button
                  onClick={handleVerifyOtp}
                  disabled={mobileFormData.otp.length < 6}
                  className={cn(
                    'w-full py-4 rounded-xl font-semibold text-white',
                    'bg-gradient-to-r from-blue-500 to-cyan-500',
                    'shadow-lg shadow-blue-500/25',
                    'hover:shadow-xl hover:shadow-blue-500/30',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    'flex items-center justify-center gap-2 transition-all'
                  )}
                >
                  <CheckCircle className="w-5 h-5" />
                  <span>Continue</span>
                </button>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <button
                    onClick={() => setMobileStep(1)}
                    className="text-slate-600 hover:text-blue-600 font-medium text-sm transition-colors"
                  >
                    Change number
                  </button>
                  <button
                    onClick={handleSendOtp}
                    disabled={isSendingOtp}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm transition-colors disabled:opacity-50"
                  >
                    {isSendingOtp ? 'Sending...' : 'Resend OTP'}
                  </button>
                </div>
              </div>
            </GlowCard>
          )}

          {/* Step 3: Personal Details */}
          {mobileStep === 3 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-blue-800 font-semibold text-sm">Phone Number</p>
                    <p className="text-blue-600 text-xs">+91 {mobileFormData.phone}</p>
                  </div>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Personal Details</h2>
                  <p className="text-slate-500 text-sm">Tell us about yourself</p>
                </div>

                <div className="grid gap-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                      <User className="w-4 h-4 text-emerald-600" />
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={mobileFormData.name}
                      onChange={(e) => handleMobileInputChange('name', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                      placeholder="Rajesh Kumar Singh"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                      <Mail className="w-4 h-4 text-emerald-600" />
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={mobileFormData.email}
                      onChange={(e) => handleMobileInputChange('email', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                      placeholder="rajesh@example.com"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-semibold text-slate-700 mb-2 block">Gender</label>
                      <select
                        value={mobileFormData.gender}
                        onChange={(e) => handleMobileInputChange('gender', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 outline-none transition-colors bg-white"
                      >
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-slate-700 mb-2 block">Category</label>
                      <select
                        value={mobileFormData.category}
                        onChange={(e) => handleMobileInputChange('category', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 outline-none transition-colors bg-white"
                      >
                        <option value="">Select</option>
                        <option value="General">General</option>
                        <option value="OBC">OBC</option>
                        <option value="SC">SC</option>
                        <option value="ST">ST</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                      <DollarSign className="w-4 h-4 text-emerald-600" />
                      Annual Income (₹)
                    </label>
                    <input
                      type="number"
                      value={mobileFormData.annual_income}
                      onChange={(e) => handleMobileInputChange('annual_income', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                      placeholder="500000"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                        <Lock className="w-4 h-4 text-emerald-600" />
                        Password <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        value={mobileFormData.password}
                        onChange={(e) => handleMobileInputChange('password', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                        placeholder="••••••••"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                        <Lock className="w-4 h-4 text-emerald-600" />
                        Confirm <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        value={mobileFormData.confirmPassword}
                        onChange={(e) => handleMobileInputChange('confirmPassword', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  {mobileFormData.password && mobileFormData.confirmPassword && mobileFormData.password !== mobileFormData.confirmPassword && (
                    <p className="text-red-500 text-sm flex items-center gap-1">
                      <X className="w-4 h-4" /> Passwords don't match
                    </p>
                  )}
                </div>

                <button
                  onClick={nextMobileStep}
                  disabled={!mobileFormData.name || !mobileFormData.password || mobileFormData.password !== mobileFormData.confirmPassword}
                  className={cn(
                    'w-full py-4 rounded-xl font-semibold text-white',
                    'bg-gradient-to-r from-emerald-500 to-teal-600',
                    'shadow-lg shadow-emerald-500/25',
                    'hover:shadow-xl hover:shadow-emerald-500/30',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    'flex items-center justify-center gap-2 transition-all'
                  )}
                >
                  Continue
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </GlowCard>
          )}

          {/* Step 4: Location */}
          {mobileStep === 4 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Farm Location</h2>
                  <p className="text-slate-500 text-sm">Where is your farm located?</p>
                </div>

                <div className="grid gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        State <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={mobileFormData.state}
                        onChange={(e) => handleMobileInputChange('state', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-0 outline-none transition-colors"
                        placeholder="Madhya Pradesh"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        District <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={mobileFormData.district}
                        onChange={(e) => handleMobileInputChange('district', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-0 outline-none transition-colors"
                        placeholder="Indore"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                        <Home className="w-4 h-4 text-blue-600" />
                        Village <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={mobileFormData.village}
                        onChange={(e) => handleMobileInputChange('village', e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-0 outline-none transition-colors"
                        placeholder="Khajrana"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                        <MapPin className="w-4 h-4 text-blue-600" />
                        Pincode <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={mobileFormData.pincode}
                        onChange={(e) => handleMobileInputChange('pincode', e.target.value.replace(/\D/g, ''))}
                        className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-0 outline-none transition-colors"
                        placeholder="452001"
                        maxLength={6}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
                      <Ruler className="w-4 h-4 text-blue-600" />
                      Land Size (Acres)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={mobileFormData.land_size_acres}
                      onChange={(e) => handleMobileInputChange('land_size_acres', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-0 outline-none transition-colors"
                      placeholder="2.5"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={prevMobileStep}
                    className="flex-1 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back
                  </button>
                  <button
                    onClick={nextMobileStep}
                    disabled={!mobileFormData.state || !mobileFormData.district || !mobileFormData.village || !mobileFormData.pincode}
                    className={cn(
                      'flex-1 py-3 rounded-xl font-semibold text-white',
                      'bg-gradient-to-r from-blue-500 to-cyan-500',
                      'shadow-lg shadow-blue-500/25',
                      'disabled:opacity-50 disabled:cursor-not-allowed',
                      'flex items-center justify-center gap-2 transition-all'
                    )}
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </GlowCard>
          )}

          {/* Step 5: Species Selection */}
          {mobileStep === 5 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Select Livestock Type</h2>
                  <p className="text-slate-500 text-sm">What type of livestock do you raise?</p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {[
                    { value: 'poultry', label: 'Poultry', Icon: Bird, color: 'amber' },
                    { value: 'pig', label: 'Pig', Icon: PiggyBank, color: 'pink' },
                    { value: 'both', label: 'Both', Icon: UsersIcon, color: 'emerald' },
                  ].map(({ value, label, Icon, color }) => (
                    <button
                      key={value}
                      onClick={() => handleMobileInputChange('species_type', value)}
                      className={cn(
                        'p-4 rounded-xl border-2 text-center transition-all',
                        mobileFormData.species_type === value
                          ? `border-${color}-500 bg-${color}-50 shadow-lg`
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      )}
                    >
                      <div className={cn(
                        'w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center',
                        mobileFormData.species_type === value
                          ? `bg-gradient-to-br from-${color}-500 to-${color}-600 shadow-lg`
                          : 'bg-slate-100'
                      )}>
                        <Icon className={cn(
                          'w-6 h-6',
                          mobileFormData.species_type === value ? 'text-white' : 'text-slate-500'
                        )} />
                      </div>
                      <p className={cn(
                        'font-semibold text-sm',
                        mobileFormData.species_type === value ? 'text-slate-800' : 'text-slate-600'
                      )}>{label}</p>
                    </button>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={prevMobileStep}
                    className="flex-1 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back
                  </button>
                  <button
                    onClick={nextMobileStep}
                    disabled={!mobileFormData.species_type}
                    className={cn(
                      'flex-1 py-3 rounded-xl font-semibold text-white',
                      'bg-gradient-to-r from-blue-500 to-cyan-500',
                      'shadow-lg shadow-blue-500/25',
                      'disabled:opacity-50 disabled:cursor-not-allowed',
                      'flex items-center justify-center gap-2 transition-all'
                    )}
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </GlowCard>
          )}

          {/* Step 6: Livestock Details */}
          {mobileStep === 6 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Livestock Details</h2>
                  <p className="text-slate-500 text-sm">Tell us about your farm setup</p>
                </div>

                {/* Poultry Section */}
                {(mobileFormData.species_type === 'poultry' || mobileFormData.species_type === 'both') && (
                  <div className="space-y-4 p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <h3 className="font-semibold text-amber-800 flex items-center gap-2">
                      <Bird className="w-5 h-5" />
                      Poultry Details
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={mobileFormData.poultry_production_type}
                        onChange={(e) => handleMobileInputChange('poultry_production_type', e.target.value)}
                        className="px-3 py-2.5 rounded-lg border-2 border-amber-200 focus:border-amber-500 bg-white text-sm"
                      >
                        <option value="">Production Type</option>
                        <option value="layers">Layers</option>
                        <option value="broilers">Broilers</option>
                        <option value="breeders">Breeders</option>
                        <option value="desi">Desi/Backyard</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Flock Size"
                        value={mobileFormData.poultry_flock_size}
                        onChange={(e) => handleMobileInputChange('poultry_flock_size', e.target.value)}
                        className="px-3 py-2.5 rounded-lg border-2 border-amber-200 focus:border-amber-500 text-sm"
                      />
                      <select
                        value={mobileFormData.poultry_housing_type}
                        onChange={(e) => handleMobileInputChange('poultry_housing_type', e.target.value)}
                        className="px-3 py-2.5 rounded-lg border-2 border-amber-200 focus:border-amber-500 bg-white text-sm"
                      >
                        <option value="">Housing Type</option>
                        <option value="open">Open House</option>
                        <option value="closed">Closed/Environment Controlled</option>
                        <option value="semi-closed">Semi-closed</option>
                      </select>
                      <select
                        value={mobileFormData.poultry_batching_system}
                        onChange={(e) => handleMobileInputChange('poultry_batching_system', e.target.value)}
                        className="px-3 py-2.5 rounded-lg border-2 border-amber-200 focus:border-amber-500 bg-white text-sm"
                      >
                        <option value="">Batching System</option>
                        <option value="all-in-all-out">All-in All-out</option>
                        <option value="continuous">Continuous</option>
                        <option value="multi-age">Multi-age</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Pig Section */}
                {(mobileFormData.species_type === 'pig' || mobileFormData.species_type === 'both') && (
                  <div className="space-y-4 p-4 rounded-xl bg-pink-50 border border-pink-200">
                    <h3 className="font-semibold text-pink-800 flex items-center gap-2">
                      <PiggyBank className="w-5 h-5" />
                      Pig Details
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={mobileFormData.pig_production_type}
                        onChange={(e) => handleMobileInputChange('pig_production_type', e.target.value)}
                        className="px-3 py-2.5 rounded-lg border-2 border-pink-200 focus:border-pink-500 bg-white text-sm"
                      >
                        <option value="">Production Type</option>
                        <option value="breeding">Breeding</option>
                        <option value="fattening">Fattening</option>
                        <option value="farrow-to-finish">Farrow to Finish</option>
                        <option value="backyard">Backyard</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Herd Size"
                        value={mobileFormData.pig_herd_size}
                        onChange={(e) => handleMobileInputChange('pig_herd_size', e.target.value)}
                        className="px-3 py-2.5 rounded-lg border-2 border-pink-200 focus:border-pink-500 text-sm"
                      />
                      <select
                        value={mobileFormData.pig_housing_type}
                        onChange={(e) => handleMobileInputChange('pig_housing_type', e.target.value)}
                        className="col-span-2 px-3 py-2.5 rounded-lg border-2 border-pink-200 focus:border-pink-500 bg-white text-sm"
                      >
                        <option value="">Housing Type</option>
                        <option value="open">Open Housing</option>
                        <option value="closed">Closed/Climate Controlled</option>
                        <option value="semi-closed">Semi-closed</option>
                        <option value="traditional">Traditional</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={prevMobileStep}
                    className="flex-1 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back
                  </button>
                  <button
                    onClick={nextMobileStep}
                    className={cn(
                      'flex-1 py-3 rounded-xl font-semibold text-white',
                      'bg-gradient-to-r from-blue-500 to-cyan-500',
                      'shadow-lg shadow-blue-500/25',
                      'flex items-center justify-center gap-2 transition-all'
                    )}
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </GlowCard>
          )}

          {/* Step 7: Monitoring Equipment */}
          {mobileStep === 7 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Monitoring Equipment</h2>
                  <p className="text-slate-500 text-sm">What equipment do you have installed?</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-slate-700 mb-3 block">Sensors</label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { value: 'temperature', label: 'Temperature', icon: Thermometer },
                        { value: 'humidity', label: 'Humidity', icon: Droplets },
                        { value: 'motion', label: 'Motion', icon: Activity },
                      ].map(({ value, label, icon: Icon }) => (
                        <button
                          key={value}
                          onClick={() => handleMobileSensorToggle(value)}
                          className={cn(
                            'px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                            mobileFormData.sensors.includes(value)
                              ? 'bg-emerald-500 text-white shadow-md'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          )}
                        >
                          <Icon className="w-4 h-4" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-slate-700 mb-3 block">Monitoring Equipment</label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { value: 'cctv_ai', label: 'AI CCTV', icon: Camera },
                        { value: 'rfid_gate', label: 'RFID Gate', icon: Wifi },
                        { value: 'gas_leak_detector', label: 'Gas Detector', icon: Radio },
                      ].map(({ value, label, icon: Icon }) => (
                        <button
                          key={value}
                          onClick={() => handleMobileMonitoringToggle(value)}
                          className={cn(
                            'px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                            mobileFormData.monitoring_equipment.includes(value)
                              ? 'bg-blue-500 text-white shadow-md'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          )}
                        >
                          <Icon className="w-4 h-4" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={prevMobileStep}
                    className="flex-1 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back
                  </button>
                  <button
                    onClick={nextMobileStep}
                    className={cn(
                      'flex-1 py-3 rounded-xl font-semibold text-white',
                      'bg-gradient-to-r from-blue-500 to-cyan-500',
                      'shadow-lg shadow-blue-500/25',
                      'flex items-center justify-center gap-2 transition-all'
                    )}
                  >
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </GlowCard>
          )}

          {/* Step 8: Financial Profile */}
          {mobileStep === 8 && (
            <GlowCard>
              <div className="p-6 space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Financial Profile</h2>
                  <p className="text-slate-500 text-sm">Help us recommend relevant schemes</p>
                </div>

                <div className="space-y-4">
                  {/* Loan Section */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                          <FileText className="w-5 h-5 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">Agricultural Loan</p>
                          <p className="text-xs text-slate-500">Do you have any active loans?</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleMobileInputChange('has_loan', !mobileFormData.has_loan)}
                        className={cn(
                          'w-12 h-7 rounded-full transition-colors relative',
                          mobileFormData.has_loan ? 'bg-emerald-500' : 'bg-slate-300'
                        )}
                      >
                        <div className={cn(
                          'w-5 h-5 bg-white rounded-full absolute top-1 transition-transform shadow',
                          mobileFormData.has_loan ? 'translate-x-6' : 'translate-x-1'
                        )} />
                      </button>
                    </div>
                    {mobileFormData.has_loan && (
                      <input
                        type="text"
                        value={mobileFormData.loan_type}
                        onChange={(e) => handleMobileInputChange('loan_type', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border-2 border-slate-200 focus:border-amber-500 text-sm"
                        placeholder="e.g., KCC, Agricultural Loan, etc."
                      />
                    )}
                  </div>

                  {/* Insurance Section */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                          <Shield className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">Livestock Insurance</p>
                          <p className="text-xs text-slate-500">Do you have insurance coverage?</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleMobileInputChange('has_insurance', !mobileFormData.has_insurance)}
                        className={cn(
                          'w-12 h-7 rounded-full transition-colors relative',
                          mobileFormData.has_insurance ? 'bg-emerald-500' : 'bg-slate-300'
                        )}
                      >
                        <div className={cn(
                          'w-5 h-5 bg-white rounded-full absolute top-1 transition-transform shadow',
                          mobileFormData.has_insurance ? 'translate-x-6' : 'translate-x-1'
                        )} />
                      </button>
                    </div>
                    {mobileFormData.has_insurance && (
                      <input
                        type="text"
                        value={mobileFormData.insurance_type}
                        onChange={(e) => handleMobileInputChange('insurance_type', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border-2 border-slate-200 focus:border-blue-500 text-sm"
                        placeholder="e.g., Livestock Insurance, PMFBY, etc."
                      />
                    )}
                  </div>
                </div>

                {/* Summary */}
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-2 mb-2">
                    <BadgeCheck className="w-5 h-5 text-emerald-600" />
                    <span className="font-semibold text-emerald-800">Ready to Register!</span>
                  </div>
                  <p className="text-sm text-emerald-700">
                    You've provided all the required information. Click below to complete your registration.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={prevMobileStep}
                    className="flex-1 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back
                  </button>
                  <button
                    onClick={handleMobileRegister}
                    className={cn(
                      'flex-1 py-4 rounded-xl font-semibold text-white',
                      'bg-gradient-to-r from-emerald-500 to-teal-600',
                      'shadow-lg shadow-emerald-500/25',
                      'hover:shadow-xl hover:shadow-emerald-500/30',
                      'flex items-center justify-center gap-2 transition-all'
                    )}
                  >
                    <Shield className="w-5 h-5" />
                    Complete Registration
                  </button>
                </div>
              </div>
            </GlowCard>
          )}

          {/* Login Link */}
          <div className="mt-8 text-center">
            <div className="inline-flex items-center gap-4 px-5 py-3 rounded-xl bg-white border border-slate-200 shadow-sm">
              <p className="text-slate-600 text-sm">Already have an account?</p>
              <Link
                to="/login"
                className="text-emerald-600 font-semibold hover:text-emerald-700 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Aadhar Registration Flow (existing implementation with updated styling)
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-teal-50/50 flex items-center justify-center p-4">
      <Toaster position="top-right" />

      <div className="w-full max-w-3xl">
        {/* Back Button */}
        <button
          onClick={goBackToMethodSelection}
          className="flex items-center gap-2 text-slate-600 hover:text-emerald-600 mb-4 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="font-medium">Back to options</span>
        </button>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 p-6 text-white">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Aadhaar Registration</h1>
                <p className="text-emerald-100">Complete your farm profile</p>
              </div>
            </div>

            <div className="flex items-center mt-4 space-x-2">
              {Array.from({ length: totalSteps }).map((_, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'h-2 flex-1 rounded-full transition-colors',
                    idx + 1 <= currentStep ? 'bg-white' : 'bg-white/30'
                  )}
                />
              ))}
            </div>
            <p className="text-sm text-emerald-100 mt-2">
              Step {currentStep} of {totalSteps}
            </p>
          </div>

          <div className="p-8">
            {currentStep === 1 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-slate-800">Personal Details</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Upload Aadhar Card
                    </label>

                    {!aadharPreview ? (
                      <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-emerald-500 transition-colors cursor-pointer bg-slate-50/50">
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleAadharUpload}
                          className="hidden"
                          id="aadhar-upload"
                        />
                        <label htmlFor="aadhar-upload" className="cursor-pointer">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/30 mx-auto mb-4">
                            <Upload className="w-8 h-8 text-white" />
                          </div>
                          <p className="text-sm font-medium text-slate-700">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Auto-fetch details from Aadhar card
                          </p>
                        </label>
                      </div>
                    ) : (
                      <div className="border-2 border-emerald-300 rounded-xl p-4 bg-emerald-50">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                            <h3 className="text-sm font-medium text-emerald-800">Aadhar Card Uploaded</h3>
                          </div>
                          <button
                            onClick={removeAadharPreview}
                            className="text-red-500 hover:text-red-700 transition-colors"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="relative">
                          <img
                            src={aadharPreview}
                            alt="Aadhar Card Preview"
                            className="max-w-full h-48 object-contain rounded-lg border border-emerald-200"
                          />
                        </div>

                        {isAutoFetching && (
                          <div className="mt-4 flex items-center justify-center space-x-2 text-emerald-600">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span className="text-sm font-medium">Extracting details...</span>
                          </div>
                        )}

                        {autoFetchComplete && (
                          <div className="mt-4 flex items-center justify-center space-x-2 text-emerald-600">
                            <CheckCircle className="w-5 h-5" />
                            <span className="text-sm font-medium">Details auto-filled!</span>
                          </div>
                        )}

                        {aadharError && (
                          <div className="mt-4 flex items-center justify-center space-x-2 text-red-600">
                            <X className="w-5 h-5" />
                            <span className="text-sm font-medium">{aadharError}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <User className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={formData.name || ''}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className="w-full pl-11 pr-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                      disabled={isAutoFetching}
                    />
                  </div>

                  <div className="relative">
                    <Phone className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      value={formData.phone || ''}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className="w-full pl-11 pr-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                      disabled={isAutoFetching}
                    />
                  </div>

                  <div className="relative">
                    <input
                      type="email"
                      placeholder="Email (Optional)"
                      value={formData.email || ''}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                      disabled={isAutoFetching}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <select
                      value={formData.gender || ''}
                      onChange={(e) => handleInputChange('gender', e.target.value || null)}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors bg-white"
                      disabled={isAutoFetching}
                    >
                      <option value="">Select Gender (Optional)</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>

                    <select
                      value={formData.category || ''}
                      onChange={(e) => handleInputChange('category', e.target.value || null)}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors bg-white"
                      disabled={isAutoFetching}
                    >
                      <option value="">Select Category (Optional)</option>
                      <option value="SC">SC</option>
                      <option value="ST">ST</option>
                      <option value="OBC">OBC</option>
                      <option value="General">General</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <input
                    type="number"
                    placeholder="Annual Income (Optional)"
                    value={formData.annual_income || ''}
                    onChange={(e) => handleInputChange('annual_income', parseFloat(e.target.value) || null)}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                    disabled={isAutoFetching}
                  />
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-slate-800">Farm Location & Mapping</h2>
                <div className="space-y-4">
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Pincode"
                      value={formData.pincode || ''}
                      onChange={(e) => handleInputChange('pincode', e.target.value)}
                      className="w-full pl-11 pr-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                    />
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Village"
                      value={formData.village || ''}
                      onChange={(e) => handleInputChange('village', e.target.value)}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-medium text-slate-700">
                        Farm Boundary Mapping
                      </label>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => { setShowMap(true); setUseSimpleMap(false); }}
                          className="flex items-center px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-lg shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 transition-all"
                        >
                          <Map className="w-4 h-4 mr-2" />
                          Draw Boundary
                        </button>
                        <button
                          onClick={() => { setShowMap(true); setUseSimpleMap(true); }}
                          className="flex items-center px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-all"
                        >
                          <MapPin className="w-4 h-4 mr-2" />
                          Pin Location
                        </button>
                      </div>
                    </div>

                    {formData.calculatedArea > 0 && (
                      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                        <p className="text-sm text-emerald-800">
                          <strong>Calculated Area:</strong> {formData.calculatedArea.toFixed(2)} acres
                        </p>
                        <p className="text-xs text-emerald-600 mt-1">
                          {formData.farmBoundary.length} boundary points recorded
                        </p>
                      </div>
                    )}
                  </div>

                  {showMap && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
                        <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                          <h3 className="text-lg font-semibold text-slate-800">
                            {useSimpleMap ? 'Pin Farm Location' : 'Draw Farm Boundary'}
                          </h3>
                          <button
                            onClick={() => setShowMap(false)}
                            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <X className="w-5 h-5 text-slate-500" />
                          </button>
                        </div>
                        <div className="h-[60vh]">
                          {useSimpleMap ? (
                            <SimpleMapSelector
                              onAreaCalculated={(area, coordinates) => {
                                handleAreaCalculated(area, coordinates);
                                setShowMap(false);
                              }}
                            />
                          ) : (
                            <FarmBoundaryMap
                              pincode={formData.pincode || ''}
                              onAreaCalculated={handleAreaCalculated}
                            />
                          )}
                        </div>
                        <div className="p-4 border-t border-slate-200 flex justify-end space-x-3">
                          <button
                            onClick={() => setShowMap(false)}
                            className="px-4 py-2 text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                          >
                            Close
                          </button>
                          <button
                            onClick={() => setShowMap(false)}
                            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-lg shadow-lg shadow-emerald-500/30 hover:shadow-xl transition-all"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-slate-800">Species Selection</h2>
                <p className="text-slate-600 text-sm">Select the type of livestock you farm</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { value: 'poultry', label: 'Poultry', Icon: Bird, color: 'from-amber-500 to-orange-500', shadow: 'shadow-amber-500/30' },
                    { value: 'pig', label: 'Pig', Icon: PiggyBank, color: 'from-pink-500 to-rose-500', shadow: 'shadow-pink-500/30' },
                    { value: 'both', label: 'Both', Icon: UsersIcon, color: 'from-emerald-500 to-teal-500', shadow: 'shadow-emerald-500/30' },
                  ].map(({ value, label, Icon, color, shadow }) => (
                    <button
                      key={value}
                      onClick={() => handleInputChange('species_type', value)}
                      className={cn(
                        'p-6 rounded-xl border-2 text-center transition-all',
                        formData.species_type === value
                          ? 'border-emerald-500 bg-emerald-50 shadow-lg'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      )}
                    >
                      <div className={cn(
                        'w-16 h-16 rounded-2xl bg-gradient-to-br flex items-center justify-center mx-auto mb-4 shadow-lg',
                        color, shadow
                      )}>
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      <p className="font-semibold text-slate-800">{label}</p>
                    </button>
                  ))}
                </div>

                {(formData.species_type === 'poultry' || formData.species_type === 'both') && (
                  <div className="space-y-4 p-6 bg-amber-50 rounded-xl border border-amber-200">
                    <h3 className="font-semibold text-amber-800 flex items-center gap-2">
                      <Bird className="w-5 h-5" />
                      Poultry Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <select
                        value={formData.poultry_production_type || ''}
                        onChange={(e) => handleInputChange('poultry_production_type', e.target.value || null)}
                        className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:border-amber-500 focus:ring-0 outline-none transition-colors bg-white"
                      >
                        <option value="">Production Type</option>
                        <option value="broiler">Broiler</option>
                        <option value="layer">Layer</option>
                        <option value="breeder">Breeder</option>
                        <option value="backyard">Backyard</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Flock Size"
                        value={formData.poultry_flock_size || ''}
                        onChange={(e) => handleInputChange('poultry_flock_size', parseInt(e.target.value) || null)}
                        className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:border-amber-500 focus:ring-0 outline-none transition-colors"
                      />
                      <select
                        value={formData.poultry_housing_type || ''}
                        onChange={(e) => handleInputChange('poultry_housing_type', e.target.value || null)}
                        className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:border-amber-500 focus:ring-0 outline-none transition-colors bg-white"
                      >
                        <option value="">Housing Type</option>
                        <option value="cage">Cage System</option>
                        <option value="deep_litter">Deep Litter</option>
                        <option value="free_range">Free Range</option>
                        <option value="semi_intensive">Semi-Intensive</option>
                      </select>
                      <select
                        value={formData.poultry_batching_system || ''}
                        onChange={(e) => handleInputChange('poultry_batching_system', e.target.value || null)}
                        className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl focus:border-amber-500 focus:ring-0 outline-none transition-colors bg-white"
                      >
                        <option value="">Batching System</option>
                        <option value="all_in_all_out">All-In All-Out</option>
                        <option value="continuous">Continuous</option>
                        <option value="multiple_age">Multiple Age</option>
                      </select>
                    </div>
                  </div>
                )}

                {(formData.species_type === 'pig' || formData.species_type === 'both') && (
                  <div className="space-y-4 p-6 bg-pink-50 rounded-xl border border-pink-200">
                    <h3 className="font-semibold text-pink-800 flex items-center gap-2">
                      <PiggyBank className="w-5 h-5" />
                      Pig Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <select
                        value={formData.pig_production_type || ''}
                        onChange={(e) => handleInputChange('pig_production_type', e.target.value || null)}
                        className="w-full px-4 py-3 border-2 border-pink-200 rounded-xl focus:border-pink-500 focus:ring-0 outline-none transition-colors bg-white"
                      >
                        <option value="">Production Type</option>
                        <option value="breeding">Breeding</option>
                        <option value="fattening">Fattening</option>
                        <option value="farrow_to_finish">Farrow to Finish</option>
                        <option value="backyard">Backyard</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Herd Size"
                        value={formData.pig_herd_size || ''}
                        onChange={(e) => handleInputChange('pig_herd_size', parseInt(e.target.value) || null)}
                        className="w-full px-4 py-3 border-2 border-pink-200 rounded-xl focus:border-pink-500 focus:ring-0 outline-none transition-colors"
                      />
                      <select
                        value={formData.pig_housing_type || ''}
                        onChange={(e) => handleInputChange('pig_housing_type', e.target.value || null)}
                        className="w-full px-4 py-3 border-2 border-pink-200 rounded-xl focus:border-pink-500 focus:ring-0 outline-none transition-colors bg-white col-span-2"
                      >
                        <option value="">Housing Type</option>
                        <option value="indoor">Indoor Housing</option>
                        <option value="outdoor">Outdoor/Pasture</option>
                        <option value="mixed">Mixed System</option>
                        <option value="traditional">Traditional</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-slate-800">Monitoring Equipment</h2>
                <p className="text-slate-600 text-sm">Select the monitoring equipment you use</p>

                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-emerald-600" />
                      Animal Sensors
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {[
                        { value: 'ear_tag', label: 'Ear Tags' },
                        { value: 'nfc', label: 'NFC Tags' },
                        { value: 'rfid', label: 'RFID' },
                        { value: 'gps', label: 'GPS Tracker' },
                        { value: 'health_monitor', label: 'Health Monitor' },
                        { value: 'other', label: 'Other' },
                      ].map(({ value, label }) => (
                        <button
                          key={value}
                          onClick={() => handleSensorToggle(value)}
                          className={cn(
                            'px-4 py-3 rounded-xl text-sm font-medium transition-all',
                            formData.sensors.includes(value)
                              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <Camera className="w-5 h-5 text-emerald-600" />
                      Farm Monitoring
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {[
                        { value: 'cctv', label: 'CCTV', Icon: Camera },
                        { value: 'microphones', label: 'Microphones', Icon: Mic },
                        { value: 'temp_sensors', label: 'Temperature' },
                        { value: 'humidity_sensors', label: 'Humidity' },
                        { value: 'water_sensors', label: 'Water Level' },
                        { value: 'feed_sensors', label: 'Feed Monitor' },
                      ].map(({ value, label }) => (
                        <button
                          key={value}
                          onClick={() => handleMonitoringToggle(value)}
                          className={cn(
                            'px-4 py-3 rounded-xl text-sm font-medium transition-all',
                            formData.monitoring_equipment.includes(value)
                              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 5 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-slate-800">Financial Profile</h2>
                <p className="text-slate-600 text-sm">Optional financial information</p>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                    <div>
                      <p className="font-medium text-slate-800">Do you have an agricultural loan?</p>
                      <p className="text-sm text-slate-500">This helps us suggest relevant schemes</p>
                    </div>
                    <button
                      onClick={() => handleInputChange('has_loan', !formData.has_loan)}
                      className={cn(
                        'w-14 h-8 rounded-full transition-colors relative',
                        formData.has_loan ? 'bg-emerald-500' : 'bg-slate-300'
                      )}
                    >
                      <div className={cn(
                        'w-6 h-6 bg-white rounded-full absolute top-1 transition-transform shadow-md',
                        formData.has_loan ? 'translate-x-7' : 'translate-x-1'
                      )} />
                    </button>
                  </div>

                  {formData.has_loan && (
                    <select
                      value={formData.loan_type || ''}
                      onChange={(e) => handleInputChange('loan_type', e.target.value || null)}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors bg-white"
                    >
                      <option value="">Select Loan Type</option>
                      <option value="kcc">Kisan Credit Card</option>
                      <option value="crop_loan">Crop Loan</option>
                      <option value="term_loan">Term Loan</option>
                      <option value="other">Other</option>
                    </select>
                  )}

                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                    <div>
                      <p className="font-medium text-slate-800">Do you have livestock insurance?</p>
                      <p className="text-sm text-slate-500">Insurance coverage information</p>
                    </div>
                    <button
                      onClick={() => handleInputChange('has_insurance', !formData.has_insurance)}
                      className={cn(
                        'w-14 h-8 rounded-full transition-colors relative',
                        formData.has_insurance ? 'bg-emerald-500' : 'bg-slate-300'
                      )}
                    >
                      <div className={cn(
                        'w-6 h-6 bg-white rounded-full absolute top-1 transition-transform shadow-md',
                        formData.has_insurance ? 'translate-x-7' : 'translate-x-1'
                      )} />
                    </button>
                  </div>

                  {formData.has_insurance && (
                    <select
                      value={formData.insurance_type || ''}
                      onChange={(e) => handleInputChange('insurance_type', e.target.value || null)}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors bg-white"
                    >
                      <option value="">Select Insurance Type</option>
                      <option value="livestock_insurance">Livestock Insurance Scheme</option>
                      <option value="poultry_insurance">Poultry Insurance</option>
                      <option value="private">Private Insurance</option>
                      <option value="other">Other</option>
                    </select>
                  )}
                </div>
              </div>
            )}

            {currentStep === 6 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-slate-800">Set Your Password</h2>
                <p className="text-slate-600 text-sm">Create a secure password for your account</p>

                <div className="space-y-4">
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="password"
                      placeholder="Create Password"
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      className="w-full pl-11 pr-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                    />
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="password"
                      placeholder="Confirm Password"
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                      className="w-full pl-11 pr-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-0 outline-none transition-colors"
                    />
                  </div>

                  {formData.password && formData.confirmPassword && (
                    <div className={cn(
                      'p-3 rounded-xl flex items-center gap-2',
                      formData.password === formData.confirmPassword
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    )}>
                      {formData.password === formData.confirmPassword ? (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          <span className="text-sm font-medium">Passwords match</span>
                        </>
                      ) : (
                        <>
                          <X className="w-5 h-5" />
                          <span className="text-sm font-medium">Passwords do not match</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8 pt-6 border-t border-slate-200">
              <button
                onClick={prevStep}
                className={cn(
                  'flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all',
                  currentStep === 1
                    ? 'text-slate-400 cursor-not-allowed'
                    : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                )}
                disabled={currentStep === 1}
              >
                <ChevronLeft className="w-5 h-5" />
                Previous
              </button>

              {currentStep === totalSteps ? (
                <button
                  onClick={handleSubmit}
                  className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 transition-all font-semibold"
                >
                  <Shield className="w-5 h-5" />
                  Complete Registration
                </button>
              ) : (
                <button
                  onClick={nextStep}
                  className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 transition-all font-medium"
                >
                  Next Step
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Login Link */}
        <div className="mt-6 text-center">
          <p className="text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="text-emerald-600 font-semibold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;

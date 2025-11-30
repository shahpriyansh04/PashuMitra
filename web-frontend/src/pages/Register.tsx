import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import FarmBoundaryMap from '../components/FarmBoundaryMap';
import SimpleMapSelector from '../components/SimpleMapSelector';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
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

  const [aadharFile, setAadharFile] = useState<File | null>(null);
  const [aadharPreview, setAadharPreview] = useState<string | null>(null);
  const [isAutoFetching, setIsAutoFetching] = useState(false);
  const [autoFetchComplete, setAutoFetchComplete] = useState(false);
  const [aadharError, setAadharError] = useState<string | null>(null);
  
  // Map and location state
  const [showMap, setShowMap] = useState(false);
  const [useSimpleMap, setUseSimpleMap] = useState(false);
  
  // Sensor and monitoring visibility
  const [showOtherSensors, setShowOtherSensors] = useState(false);
  const [showOtherMonitoring, setShowOtherMonitoring] = useState(false);

  const totalSteps = 6;

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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
          setTimeout(() => setAutoFetchComplete(false), 3000);
        } else {
          setAadharError(result.message || 'Failed to extract data from Aadhaar');
        }
      } catch (error) {
        setAadharError('Error uploading Aadhaar. Please try again.');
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

  const handleSubmit = async () => {
    if (!aadharFile) {
      alert('Please upload Aadhaar card');
      return;
    }

    // Validate that we have the required extracted data
    if (!formData.name || !formData.phone) {
      alert('Name and phone number are required. Please re-upload your Aadhaar card to extract this information.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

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

      // Debug: Log what we're sending
      console.log('Submitting registration with:');
      console.log('Name:', formData.name);
      console.log('Phone:', formData.phone);
      console.log('Pincode:', formData.pincode);
      
      // Log all FormData contents
      for (let [key, value] of formDataSubmit.entries()) {
        console.log(`${key}:`, value);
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
          aadharNumber: formData.phone || '', // Using phone as placeholder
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
        navigate('/dashboard');
      } else {
        alert(response.message || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert('Registration failed. Please try again.');
    }
  };

  const nextStep = () => {
    if (currentStep < totalSteps) setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-6 text-white">
          <h1 className="text-3xl font-bold">Farmer Registration</h1>
          <p className="text-green-100 mt-2">Join the PashuMitra biosecurity platform</p>
          <div className="flex items-center mt-6 space-x-2">
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <div
                key={idx}
                className={`h-2 flex-1 rounded-full ${
                  idx + 1 <= currentStep ? 'bg-white' : 'bg-green-400'
                }`}
              ></div>
            ))}
          </div>
          <p className="text-sm text-green-100 mt-2">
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
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-green-500 transition-colors cursor-pointer">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleAadharUpload}
                        className="hidden"
                        id="aadhar-upload"
                      />
                      <label htmlFor="aadhar-upload" className="cursor-pointer">
                        <Upload className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                        <p className="text-sm text-slate-600">
                          Click to upload or drag and drop
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Auto-fetch details from Aadhar card
                        </p>
                      </label>
                    </div>
                  ) : (
                    <div className="border-2 border-green-300 rounded-lg p-4 bg-green-50">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="text-sm font-medium text-green-800">Aadhar Card Preview</h3>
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
                          className="max-w-full h-48 object-contain rounded-md border border-green-200"
                        />
                      </div>
                      
                      {isAutoFetching && (
                        <div className="mt-4 flex items-center justify-center space-x-2 text-blue-600">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span className="text-sm font-medium">Auto-fetching details from Aadhar card...</span>
                        </div>
                      )}
                      
                      {autoFetchComplete && (
                        <div className="mt-4 flex items-center justify-center space-x-2 text-green-600">
                          <CheckCircle className="w-5 h-5" />
                          <span className="text-sm font-medium">Details auto-filled successfully!</span>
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
                  <User className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={formData.name || ''}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    disabled={isAutoFetching}
                  />
                </div>

                <div className="relative">
                  <Phone className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={formData.phone || ''}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    disabled={isAutoFetching}
                  />
                </div>

                <div className="relative">
                  <input
                    type="email"
                    placeholder="Email (Optional)"
                    value={formData.email || ''}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    disabled={isAutoFetching}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <select
                    value={formData.gender || ''}
                    onChange={(e) => handleInputChange('gender', e.target.value || null)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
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
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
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
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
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
                  <MapPin className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Pincode"
                    value={formData.pincode || ''}
                    onChange={(e) => handleInputChange('pincode', e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div className="relative">
                  <input
                    type="text"
                    placeholder="Village"
                    value={formData.village || ''}
                    onChange={(e) => handleInputChange('village', e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-slate-700">
                      Farm Boundary Mapping
                    </label>
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowMap(!showMap);
                          setUseSimpleMap(false);
                        }}
                        className={`px-3 py-1 rounded text-sm font-medium transition-all ${
                          showMap && !useSimpleMap
                            ? 'bg-green-100 text-green-700 border border-green-300' 
                            : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                        }`}
                      >
                        Interactive Map
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMap(true);
                          setUseSimpleMap(true);
                        }}
                        className={`px-3 py-1 rounded text-sm font-medium transition-all ${
                          showMap && useSimpleMap
                            ? 'bg-blue-100 text-blue-700 border border-blue-300' 
                            : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                        }`}
                      >
                        Simple Input
                      </button>
                    </div>
                  </div>
                  
                  {showMap && (
                    <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                      {useSimpleMap ? (
                        <SimpleMapSelector onAreaCalculated={handleAreaCalculated} />
                      ) : (
                        <FarmBoundaryMap 
                          pincode={formData.pincode || ''}
                          onAreaCalculated={handleAreaCalculated}
                        />
                      )}
                    </div>
                  )}
                  
                  {formData.farmBoundary && formData.farmBoundary.length > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center space-x-2 mb-2">
                        <MapPin className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium text-green-800">Farm Boundary Mapped Successfully!</span>
                      </div>
                      <div className="text-sm text-green-700">
                        <p>• Area: {formData.calculatedArea || 0} hectares ({((formData.calculatedArea || 0) * 2.471).toFixed(2)} acres)</p>
                        <p>• Boundary points: {formData.farmBoundary.length}</p>
                        <p>• Location: {formData.village || 'Unknown Village'}, Pincode: {formData.pincode || 'Unknown'}</p>
                      </div>
                    </div>
                  )}
                </div>

                {!showMap && (
                  <div className="border-2 border-slate-300 rounded-lg p-6 bg-slate-50">
                    <Map className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-center text-slate-600 font-medium">
                      Interactive Map (To be integrated)
                    </p>
                    <p className="text-center text-sm text-slate-500 mt-2">
                      Draw polygon boundaries to mark your farm area
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <input
                        type="number"
                        step="0.0001"
                        placeholder="Latitude"
                        value={formData.farmLocation?.lat || ''}
                        onChange={(e) =>
                          handleInputChange('farmLocation', {
                            ...formData.farmLocation,
                            lat: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                      <input
                        type="number"
                        step="0.0001"
                        placeholder="Longitude"
                        value={formData.farmLocation?.lng || ''}
                        onChange={(e) =>
                          handleInputChange('farmLocation', {
                            ...formData.farmLocation,
                            lng: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMap(true)}
                      className="mt-4 w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Open Interactive Map
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-800">Species & Production</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">
                    Select Species
                  </label>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { value: 'poultry', label: 'Poultry', icon: Bird },
                      { value: 'pig', label: 'Pig', icon: PiggyBank },
                      { value: 'both', label: 'Both', icon: UsersIcon },
                    ].map((option) => {
                      const Icon = option.icon;
                      return (
                        <button
                          key={option.value}
                          onClick={() => handleInputChange('species_type', option.value)}
                          className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-all ${
                            formData.species_type === option.value
                              ? 'border-green-500 bg-green-50'
                              : 'border-slate-300 hover:border-green-300'
                          }`}
                        >
                          <Icon className="w-8 h-8 text-slate-600" />
                          <span className="font-medium text-slate-700">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(formData.species_type === 'poultry' || formData.species_type === 'both') && (
                  <div className="border border-slate-300 rounded-lg p-6 bg-slate-50">
                    <h3 className="font-semibold text-slate-800 mb-4">Poultry Details</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Production Type
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {['broilers', 'layers'].map((type) => (
                            <button
                              key={type}
                              onClick={() => handleInputChange('poultry_production_type', type)}
                              className={`p-3 border-2 rounded-lg capitalize ${
                                formData.poultry_production_type === type
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-slate-300'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Flock Size
                        </label>
                        <input
                          type="number"
                          placeholder="Number of birds"
                          value={formData.poultry_flock_size || ''}
                          onChange={(e) => handleInputChange('poultry_flock_size', parseInt(e.target.value) || null)}
                          className="w-full px-4 py-3 border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Housing Type
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {['open', 'closed'].map((type) => (
                            <button
                              key={type}
                              onClick={() => handleInputChange('poultry_housing_type', type)}
                              className={`p-3 border-2 rounded-lg capitalize ${
                                formData.poultry_housing_type === type
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-slate-300'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Batching System
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            { value: 'all-in-all-out', label: 'All-in All-out' },
                            { value: 'continuous', label: 'Continuous' },
                          ].map((type) => (
                            <button
                              key={type.value}
                              onClick={() => handleInputChange('poultry_batching_system', type.value)}
                              className={`p-3 border-2 rounded-lg text-center ${
                                formData.poultry_batching_system === type.value
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-slate-300'
                              }`}
                            >
                              {type.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {(formData.species_type === 'pig' || formData.species_type === 'both') && (
                  <div className="border border-slate-300 rounded-lg p-6 bg-slate-50">
                    <h3 className="font-semibold text-slate-800 mb-4">Pig Details</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Production Type
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {['breeding', 'fattening'].map((type) => (
                            <button
                              key={type}
                              onClick={() => handleInputChange('pig_production_type', type)}
                              className={`p-3 border-2 rounded-lg capitalize ${
                                formData.pig_production_type === type
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-slate-300'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Herd Size
                        </label>
                        <input
                          type="number"
                          placeholder="Number of pigs"
                          value={formData.pig_herd_size || ''}
                          onChange={(e) => handleInputChange('pig_herd_size', parseInt(e.target.value) || null)}
                          className="w-full px-4 py-3 border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Housing Type
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {['open', 'closed'].map((type) => (
                            <button
                              key={type}
                              onClick={() => handleInputChange('pig_housing_type', type)}
                              className={`p-3 border-2 rounded-lg capitalize ${
                                formData.pig_housing_type === type
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-slate-300'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-800">Tech & Monitoring</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">
                    Sensors Available
                  </label>
                  <div className="space-y-3">
                    {/* Main sensors */}
                    {[
                      { key: 'temperature', label: 'Temperature Sensor', icon: Activity },
                      { key: 'humidity', label: 'Humidity Sensor', icon: Activity },
                      { key: 'water_level', label: 'Water Level Sensor', icon: Activity },
                    ].map((sensor) => {
                      const Icon = sensor.icon;
                      return (
                        <button
                          key={sensor.key}
                          onClick={() => handleSensorToggle(sensor.key)}
                          className={`w-full p-4 border-2 rounded-lg flex items-center space-x-3 transition-all ${
                            formData.sensors.includes(sensor.key)
                              ? 'border-green-500 bg-green-50'
                              : 'border-slate-300 hover:border-green-300'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 border-2 rounded flex items-center justify-center ${
                              formData.sensors.includes(sensor.key)
                                ? 'border-green-500 bg-green-500'
                                : 'border-slate-300'
                            }`}
                          >
                            {formData.sensors.includes(sensor.key) && (
                              <div className="w-2 h-2 bg-white rounded-sm"></div>
                            )}
                          </div>
                          <Icon className="w-5 h-5 text-slate-600" />
                          <span className="font-medium text-slate-700">{sensor.label}</span>
                        </button>
                      );
                    })}
                    
                    {/* Others toggle button */}
                    <button
                      onClick={() => setShowOtherSensors(!showOtherSensors)}
                      className="w-full p-4 border-2 border-slate-300 rounded-lg flex items-center justify-center space-x-2 hover:border-green-300 transition-all"
                    >
                      <span className="font-medium text-slate-700">
                        {showOtherSensors ? 'Hide Other Sensors' : 'Show Other Sensors'}
                      </span>
                      <ChevronRight className={`w-5 h-5 text-slate-600 transition-transform ${showOtherSensors ? 'rotate-90' : ''}`} />
                    </button>
                    
                    {/* Other sensors - shown when toggle is active */}
                    {showOtherSensors && (
                      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg">
                        {[
                          { key: 'ammonia', label: 'Ammonia Sensor' },
                          { key: 'co2', label: 'CO2 Sensor' },
                          { key: 'feed_level', label: 'Feed Level Sensor' },
                          { key: 'motion', label: 'Motion Sensor' },
                          { key: 'activity', label: 'Activity Sensor' },
                          { key: 'body_weight', label: 'Body Weight Sensor' },
                          { key: 'body_temperature', label: 'Body Temperature Sensor' },
                          { key: 'cough_detection', label: 'Cough Detection' },
                        ].map((sensor) => (
                          <button
                            key={sensor.key}
                            onClick={() => handleSensorToggle(sensor.key)}
                            className={`p-2 border rounded-md text-xs flex items-center space-x-2 transition-all ${
                              formData.sensors.includes(sensor.key)
                                ? 'border-green-500 bg-green-100 text-green-800'
                                : 'border-slate-300 hover:border-green-300'
                            }`}
                          >
                            <div
                              className={`w-3 h-3 border rounded-sm ${
                                formData.sensors.includes(sensor.key)
                                  ? 'border-green-500 bg-green-500'
                                  : 'border-slate-300'
                              }`}
                            >
                              {formData.sensors.includes(sensor.key) && (
                                <div className="w-1 h-1 bg-white rounded-sm mx-auto mt-0.5"></div>
                              )}
                            </div>
                            <span className="truncate">{sensor.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">
                    Monitoring Equipment
                  </label>
                  <div className="space-y-3">
                    {/* Main monitoring equipment */}
                    {[
                      { key: 'cctv_basic', label: 'CCTV Basic', icon: Camera },
                      { key: 'microphone_ai', label: 'AI Microphones', icon: Mic },
                    ].map((equipment) => {
                      const Icon = equipment.icon;
                      return (
                        <button
                          key={equipment.key}
                          onClick={() => handleMonitoringToggle(equipment.key)}
                          className={`w-full p-4 border-2 rounded-lg flex items-center space-x-3 transition-all ${
                            formData.monitoring_equipment.includes(equipment.key)
                              ? 'border-green-500 bg-green-50'
                              : 'border-slate-300 hover:border-green-300'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 border-2 rounded flex items-center justify-center ${
                              formData.monitoring_equipment.includes(equipment.key)
                                ? 'border-green-500 bg-green-500'
                                : 'border-slate-300'
                            }`}
                          >
                            {formData.monitoring_equipment.includes(equipment.key) && (
                              <div className="w-2 h-2 bg-white rounded-sm"></div>
                            )}
                          </div>
                          <Icon className="w-5 h-5 text-slate-600" />
                          <span className="font-medium text-slate-700">{equipment.label}</span>
                        </button>
                      );
                    })}
                    
                    {/* Others toggle button */}
                    <button
                      onClick={() => setShowOtherMonitoring(!showOtherMonitoring)}
                      className="w-full p-4 border-2 border-slate-300 rounded-lg flex items-center justify-center space-x-2 hover:border-green-300 transition-all"
                    >
                      <span className="font-medium text-slate-700">
                        {showOtherMonitoring ? 'Hide Other Equipment' : 'Show Other Equipment'}
                      </span>
                      <ChevronRight className={`w-5 h-5 text-slate-600 transition-transform ${showOtherMonitoring ? 'rotate-90' : ''}`} />
                    </button>
                    
                    {/* Other monitoring equipment - shown when toggle is active */}
                    {showOtherMonitoring && (
                      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg">
                        {[
                          { key: 'cctv_ai', label: 'CCTV with AI' },
                          { key: 'smart_door', label: 'Smart Door' },
                          { key: 'rfid_gate', label: 'RFID Gate' },
                          { key: 'smoke_detector', label: 'Smoke Detector' },
                          { key: 'gas_leak_detector', label: 'Gas Leak Detector' },
                        ].map((equipment) => (
                          <button
                            key={equipment.key}
                            onClick={() => handleMonitoringToggle(equipment.key)}
                            className={`p-2 border rounded-md text-xs flex items-center space-x-2 transition-all ${
                              formData.monitoring_equipment.includes(equipment.key)
                                ? 'border-green-500 bg-green-100 text-green-800'
                                : 'border-slate-300 hover:border-green-300'
                            }`}
                          >
                            <div
                              className={`w-3 h-3 border rounded-sm ${
                                formData.monitoring_equipment.includes(equipment.key)
                                  ? 'border-green-500 bg-green-500'
                                  : 'border-slate-300'
                              }`}
                            >
                              {formData.monitoring_equipment.includes(equipment.key) && (
                                <div className="w-1 h-1 bg-white rounded-sm mx-auto mt-0.5"></div>
                              )}
                            </div>
                            <span className="truncate">{equipment.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-800">Financial Profile</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">
                    Loan Status
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => handleInputChange('has_loan', true)}
                      className={`p-4 border-2 rounded-lg text-center ${
                        formData.has_loan
                          ? 'border-green-500 bg-green-50'
                          : 'border-slate-300'
                      }`}
                    >
                      Has Loan
                    </button>
                    <button
                      onClick={() => handleInputChange('has_loan', false)}
                      className={`p-4 border-2 rounded-lg text-center ${
                        !formData.has_loan
                          ? 'border-green-500 bg-green-50'
                          : 'border-slate-300'
                      }`}
                    >
                      No Loan
                    </button>
                  </div>
                  {formData.has_loan && (
                    <div className="mt-4">
                      <input
                        type="text"
                        placeholder="Loan Type (e.g., Agriculture Loan, KCC)"
                        value={formData.loan_type || ''}
                        onChange={(e) => handleInputChange('loan_type', e.target.value || null)}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">
                    Insurance Status
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => handleInputChange('has_insurance', true)}
                      className={`p-4 border-2 rounded-lg text-center ${
                        formData.has_insurance
                          ? 'border-green-500 bg-green-50'
                          : 'border-slate-300'
                      }`}
                    >
                      Has Insurance
                    </button>
                    <button
                      onClick={() => handleInputChange('has_insurance', false)}
                      className={`p-4 border-2 rounded-lg text-center ${
                        !formData.has_insurance
                          ? 'border-green-500 bg-green-50'
                          : 'border-slate-300'
                      }`}
                    >
                      No Insurance
                    </button>
                  </div>
                  {formData.has_insurance && (
                    <div className="mt-4">
                      <input
                        type="text"
                        placeholder="Insurance Type (e.g., Crop Insurance, Livestock Insurance)"
                        value={formData.insurance_type || ''}
                        onChange={(e) => handleInputChange('insurance_type', e.target.value || null)}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentStep === 6 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-800">Create Password</h2>
              <div className="space-y-4">
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="password"
                    placeholder="Confirm Password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-green-800 mb-2">Registration Summary</h3>
                  <div className="space-y-1 text-sm text-green-700">
                    <p>
                      <span className="font-medium">Name:</span> {formData.name || 'Not provided'}
                    </p>
                    <p>
                      <span className="font-medium">Phone:</span> {formData.phone || 'Not provided'}
                    </p>
                    <p>
                      <span className="font-medium">Pincode:</span> {formData.pincode || 'Not provided'}
                    </p>
                    <p>
                      <span className="font-medium">Species:</span> {formData.species_type || 'Not selected'}
                    </p>
                    <p>
                      <span className="font-medium">Sensors:</span> {formData.sensors.length} selected
                    </p>
                    <p>
                      <span className="font-medium">Monitoring Equipment:</span> {formData.monitoring_equipment.length} selected
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mt-8">
            <button
              onClick={prevStep}
              disabled={currentStep === 1}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
                currentStep === 1
                  ? 'text-slate-400 cursor-not-allowed'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Previous</span>
            </button>

            {currentStep < totalSteps ? (
              <button
                onClick={nextStep}
                className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg shadow-green-200"
              >
                <span>Next</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg shadow-green-200"
              >
                Complete Registration
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
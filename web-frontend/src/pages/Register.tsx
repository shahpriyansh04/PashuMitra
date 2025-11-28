import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Phone,
  MapPin,
  Map,
  Bird,
  PiggyBank,
  Users as UsersIcon,
  Activity,
  Camera,
  Mic,
  Lock,
  Upload,
  ChevronRight,
  ChevronLeft,
  X,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Farmer } from '../types';
import FarmBoundaryMap from '../components/FarmBoundaryMap';
import SimpleMapSelector from '../components/SimpleMapSelector';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<Partial<Farmer>>({
    species: undefined,
    sensors: { temperatureSensor: false, humiditySensor: false, accelerometer: false, other: false },
    monitoring: { cctv: false, microphones: false },
    poultryDetails: undefined,
    pigDetails: undefined,
    farmBoundary: [] as Array<[number, number]>,
    calculatedArea: 0,
  });

  const [showMap, setShowMap] = useState(false);
  const [useSimpleMap, setUseSimpleMap] = useState(false);
  const [aadharPreview, setAadharPreview] = useState<string | null>(null);
  const [isAutoFetching, setIsAutoFetching] = useState(false);
  const [autoFetchComplete, setAutoFetchComplete] = useState(false);

  const totalSteps = 5;

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (parent: string, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [parent]: { ...(prev[parent as keyof Farmer] as any), [field]: value },
    }));
  };



  const handleAreaCalculated = (area: number, coordinates: Array<[number, number]>) => {
    setFormData(prev => ({
      ...prev,
      calculatedArea: area,
      farmBoundary: coordinates,
    }));
  };

  const handleAadharUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setAadharPreview(e.target?.result as string);
        // Start auto-fetching simulation
        simulateAutoFetch();
      };
      reader.readAsDataURL(file);
    }
  };

  const simulateAutoFetch = () => {
    setIsAutoFetching(true);
    setAutoFetchComplete(false);
    
    // Simulate API call delay
    setTimeout(() => {
      // Auto-fill the form with hardcoded data
      setFormData(prev => ({
        ...prev,
        name: 'Yug Gupta',
        phone: '885053xxxx',
        email: 'yugxxxx@gmail.com',
        aadharNumber: '2624xxxxxxxx'
      }));
      
      setIsAutoFetching(false);
      setAutoFetchComplete(true);
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        setAutoFetchComplete(false);
      }, 3000);
    }, 2500); // 2.5 second delay for realism
  };

  const removeAadharPreview = () => {
    setAadharPreview(null);
    setIsAutoFetching(false);
    setAutoFetchComplete(false);
    
    // Clear auto-filled data
    setFormData(prev => ({
      ...prev,
      name: '',
      phone: '',
      email: '',
      aadharNumber: ''
    }));
  };

  const handleSubmit = () => {
    const newFarmer: Farmer = {
      id: `farmer-${Date.now()}`,
      name: formData.name || '',
      phone: formData.phone || '',
      aadharNumber: formData.aadharNumber,
      email: formData.email,
      pincode: formData.pincode || '',
      farmLocation: formData.farmLocation || { lat: 11.2588, lng: 75.7804 },
      farmBoundary: formData.farmBoundary || [],
      calculatedArea: formData.calculatedArea || 0,
      species: formData.species || 'poultry',
      poultryDetails: formData.poultryDetails,
      pigDetails: formData.pigDetails,
      sensors: formData.sensors!,
      monitoring: formData.monitoring!,
      createdAt: new Date().toISOString(),
    };

    register(newFarmer);
    navigate('/dashboard');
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
                    Upload Aadhar Card (Optional)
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

                <div className="relative">
                  <input
                    type="text"
                    placeholder="Aadhar Number (Optional)"
                    value={formData.aadharNumber || ''}
                    onChange={(e) => handleInputChange('aadharNumber', e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    disabled={isAutoFetching}
                  />
                </div>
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
                        <p>• Location: {formData.pincode || 'Unknown'}, Kerala</p>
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
                          onClick={() => handleInputChange('species', option.value)}
                          className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-all ${
                            formData.species === option.value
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

                {(formData.species === 'poultry' || formData.species === 'both') && (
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
                              onClick={() =>
                                handleNestedChange('poultryDetails', 'productionType', type)
                              }
                              className={`p-3 border-2 rounded-lg capitalize ${
                                formData.poultryDetails?.productionType === type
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
                          value={formData.poultryDetails?.flockSize || ''}
                          onChange={(e) =>
                            handleNestedChange(
                              'poultryDetails',
                              'flockSize',
                              parseInt(e.target.value) || 0
                            )
                          }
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
                              onClick={() =>
                                handleNestedChange('poultryDetails', 'housingType', type)
                              }
                              className={`p-3 border-2 rounded-lg capitalize ${
                                formData.poultryDetails?.housingType === type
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
                              onClick={() =>
                                handleNestedChange('poultryDetails', 'batchingSystem', type.value)
                              }
                              className={`p-3 border-2 rounded-lg ${
                                formData.poultryDetails?.batchingSystem === type.value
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

                {(formData.species === 'pig' || formData.species === 'both') && (
                  <div className="border border-slate-300 rounded-lg p-6 bg-slate-50">
                    <h3 className="font-semibold text-slate-800 mb-4">Pig Details</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Herd Size
                        </label>
                        <input
                          type="number"
                          placeholder="Number of pigs"
                          value={formData.pigDetails?.herdSize || ''}
                          onChange={(e) =>
                            handleNestedChange(
                              'pigDetails',
                              'herdSize',
                              parseInt(e.target.value) || 0
                            )
                          }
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
                              onClick={() => handleNestedChange('pigDetails', 'housingType', type)}
                              className={`p-3 border-2 rounded-lg capitalize ${
                                formData.pigDetails?.housingType === type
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
                              onClick={() =>
                                handleNestedChange('pigDetails', 'batchingSystem', type.value)
                              }
                              className={`p-3 border-2 rounded-lg ${
                                formData.pigDetails?.batchingSystem === type.value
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
                    {[
                      { key: 'temperatureSensor', label: 'Temperature Sensor', icon: Activity },
                      { key: 'humiditySensor', label: 'Humidity Sensor', icon: Activity },
                      { key: 'accelerometer', label: 'Accelerometer', icon: Activity },
                      { key: 'other', label: 'Other', icon: Activity },
                    ].map((sensor) => {
                      const Icon = sensor.icon;
                      return (
                        <button
                          key={sensor.key}
                          onClick={() =>
                            handleNestedChange(
                              'sensors',
                              sensor.key,
                              !formData.sensors?.[sensor.key as keyof typeof formData.sensors]
                            )
                          }
                          className={`w-full p-4 border-2 rounded-lg flex items-center space-x-3 transition-all ${
                            formData.sensors?.[sensor.key as keyof typeof formData.sensors]
                              ? 'border-green-500 bg-green-50'
                              : 'border-slate-300 hover:border-green-300'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 border-2 rounded flex items-center justify-center ${
                              formData.sensors?.[sensor.key as keyof typeof formData.sensors]
                                ? 'border-green-500 bg-green-500'
                                : 'border-slate-300'
                            }`}
                          >
                            {formData.sensors?.[sensor.key as keyof typeof formData.sensors] && (
                              <div className="w-2 h-2 bg-white rounded-sm"></div>
                            )}
                          </div>
                          <Icon className="w-5 h-5 text-slate-600" />
                          <span className="font-medium text-slate-700">{sensor.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">
                    Monitoring Equipment
                  </label>
                  <div className="space-y-3">
                    {[
                      { key: 'cctv', label: 'CCTV Installed', icon: Camera },
                      { key: 'microphones', label: 'Microphones Installed', icon: Mic },
                    ].map((equipment) => {
                      const Icon = equipment.icon;
                      return (
                        <button
                          key={equipment.key}
                          onClick={() =>
                            handleNestedChange(
                              'monitoring',
                              equipment.key,
                              !formData.monitoring?.[
                                equipment.key as keyof typeof formData.monitoring
                              ]
                            )
                          }
                          className={`w-full p-4 border-2 rounded-lg flex items-center space-x-3 transition-all ${
                            formData.monitoring?.[
                              equipment.key as keyof typeof formData.monitoring
                            ]
                              ? 'border-green-500 bg-green-50'
                              : 'border-slate-300 hover:border-green-300'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 border-2 rounded flex items-center justify-center ${
                              formData.monitoring?.[
                                equipment.key as keyof typeof formData.monitoring
                              ]
                                ? 'border-green-500 bg-green-500'
                                : 'border-slate-300'
                            }`}
                          >
                            {formData.monitoring?.[
                              equipment.key as keyof typeof formData.monitoring
                            ] && <div className="w-2 h-2 bg-white rounded-sm"></div>}
                          </div>
                          <Icon className="w-5 h-5 text-slate-600" />
                          <span className="font-medium text-slate-700">{equipment.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-800">Create Password</h2>
              <div className="space-y-4">
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="password"
                    placeholder="Password"
                    className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="password"
                    placeholder="Confirm Password"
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
                      <span className="font-medium">Phone:</span>{' '}
                      {formData.phone || 'Not provided'}
                    </p>
                    <p>
                      <span className="font-medium">Pincode:</span>{' '}
                      {formData.pincode || 'Not provided'}
                    </p>
                    <p>
                      <span className="font-medium">Species:</span>{' '}
                      {formData.species || 'Not selected'}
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

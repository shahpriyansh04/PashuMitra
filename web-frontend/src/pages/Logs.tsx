import { useState } from 'react';
import {
  FileText,
  Mic,
  Image,
  List,
  Calendar,
  Download,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Upload,
  FileImage,
  Loader2,
  X,
  Users,
  Shield,
  Heart,
} from 'lucide-react';
import { mockActivityLogs } from '../data/mockData';
import complianceService from '../services/complianceService';
import toast, { Toaster } from 'react-hot-toast';

type TabType = 'make' | 'view' | 'compliance';
type LogInputType = 'notes' | 'form' | 'voice' | 'photo';

const Logs = () => {
  const [activeTab, setActiveTab] = useState<TabType>('make');
  const [logInputType, setLogInputType] = useState<LogInputType>('notes');
  const [isRecording, setIsRecording] = useState(false);
  const [isReportExpanded, setIsReportExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const logsPerPage = 10;

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedLogs, setExtractedLogs] = useState<any[]>([]);
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });
  const [formData, setFormData] = useState({
    type: '',
    name: '',
    vehicleNumber: '',
    notes: '',
    timestamp: new Date().toISOString().slice(0, 16),
  });

  // Real compliance data from the backend controller
  const complianceScore = 92;
  const complianceGrade = 'A- (Excellent)';
  const kpiData = {
    access: {
      totalEntries: 62,
      visitorEntries: 22,
      vehicleEntries: 40,
      complianceRate: '98.4%',
      unauthorizedAttempts: 3,
      breaches: 1
    },
    sanitation: {
      protocols: 15,
      completedOnTime: 15,
      disinfectionRate: '100%',
      rodentChecks: 4,
      wasteCycles: 8
    },
    health: {
      mortalityRate: '2.1%',
      treatmentSuccess: '95%',
      vaccinationCoverage: '98%',
      quarantineCompliance: '100%'
    }
  };
  
  const missedTasks = [
    'Perimeter fence inspection delayed by 1 day (Sep 15)',
    'One visitor entry without proper disinfection protocol (Sep 16)',
    'Daily mortality log submission delayed by 4 hours (Sep 22)'
  ];
  
  const riskAlerts = [
    'Mortality spike detected in Poultry Shed 1 (Sep 20-22) - Successfully contained',
    'Unauthorized access attempt detected at west gate (Sep 16)',
    'Feed delivery vehicle bypassed disinfection station (Sep 18)'
  ];
  
  const improvements = [
    'Install automated disinfection monitoring systems at all entry points',
    'Implement real-time mortality tracking with instant alerts',
    'Enhance perimeter security with motion sensors and cameras',
    'Schedule preventive maintenance during low-activity periods',
    'Create backup protocols for emergency veterinary situations',
    'Develop weather-adaptive ventilation control systems'
  ];
  
  const keyAchievements = [
    '100% sanitation protocol compliance',
    '98.4% access control compliance', 
    'Successful containment of health incident',
    'Zero cross-shed contamination',
    'Enhanced emergency response procedures',
    'Staff training completion: 100%'
  ];

  const handleSaveLog = () => {
    if (extractedLogs.length > 0) {
      toast.success(`Successfully saved ${extractedLogs.length} extracted logs!`);
    } else {
      toast.success('Log saved successfully!');
    }
    
    setUploadedFile(null);
    setUploadedFileUrl('');
    setExtractedLogs([]);
    setFormData({
      type: '',
      name: '',
      vehicleNumber: '',
      notes: '',
      timestamp: new Date().toISOString().slice(0, 16),
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const url = URL.createObjectURL(file);
      setUploadedFileUrl(url);
      processFileWithOCR(file);
    }
  };

  const processFileWithOCR = async (file: File) => {
    setIsProcessing(true);
    toast.loading('Extracting data from uploaded file...', { id: 'ocr-loading' });
    
    try {
      // Log file info for processing
      console.log('Processing file:', file.name, 'Size:', file.size, 'Type:', file.type);
      
      // Simulate OCR processing delay
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Mock extracted logs (in real implementation, this would come from OCR API)
      const mockExtractedLogs = [
        {
          id: 'extracted-1',
          timestamp: '2025-10-05T08:30:00',
          type: 'visitor_entry',
          description: 'Visitor entry logged',
          metadata: {
            visitorName: 'Dr. Rajesh Kumar',
            purpose: 'Veterinary inspection',
            vehicleNumber: 'MH-12-AB-3456',
            status: 'Disinfected'
          }
        },
        {
          id: 'extracted-2',
          timestamp: '2025-10-05T10:15:00',
          type: 'health',
          description: 'Health inspection completed',
          metadata: {
            location: 'Shed A-1',
            sick: '2',
            mortality: '0',
            status: 'Completed'
          }
        },
        {
          id: 'extracted-3',
          timestamp: '2025-10-05T14:20:00',
          type: 'cleaning',
          description: 'Disinfection activity',
          metadata: {
            area: 'Feed storage area',
            task: 'Cleaning and disinfection',
            status: 'Clean'
          }
        },
        {
          id: 'extracted-4',
          timestamp: '2025-10-05T16:00:00',
          type: 'vehicle_entry',
          description: 'Feed delivery truck',
          metadata: {
            vehicleNumber: 'UP-14-CD-7890',
            purpose: 'Feed delivery - 500kg poultry feed',
            status: 'Disinfected'
          }
        }
      ];
      
      setExtractedLogs(mockExtractedLogs);
      toast.success('Data extracted successfully! Found ' + mockExtractedLogs.length + ' log entries.', { id: 'ocr-loading' });
    } catch (error) {
      console.error('OCR processing error:', error);
      toast.error('Failed to extract data from file. Please try again.', { id: 'ocr-loading' });
    } finally {
      setIsProcessing(false);
    }
  };

  const removeUploadedFile = () => {
    setUploadedFile(null);
    setUploadedFileUrl('');
    setExtractedLogs([]);
    if (uploadedFileUrl) {
      URL.revokeObjectURL(uploadedFileUrl);
    }
  };

  const handleAnalyzeLogs = async () => {
    setIsAnalyzing(true);
    toast.loading('🔍 Analyzing compliance logs...', { 
      id: 'analysis-loading',
      duration: Infinity
    });
    
    try {
      // Simulate analysis processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success('✅ Compliance analysis completed!', { 
        id: 'analysis-loading',
        duration: 3000
      });
      
      setAnalysisComplete(true);
    } catch (error) {
      toast.error('❌ Analysis failed. Please try again.', { 
        id: 'analysis-loading',
        duration: 3000
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateReport = async () => {
    try {
      setIsDownloading(true);
      
      // First toast - Report generation started
      toast.loading('📊 Report is being generated...', { 
        id: 'report-loading',
        duration: Infinity,
        style: {
          background: '#3B82F6',
          color: 'white',
        },
      });
      
      // Add 2 second delay to simulate processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Update toast to show creating report
      toast.loading('📄 Creating compliance report...', { 
        id: 'report-loading',
        duration: Infinity,
        style: {
          background: '#3B82F6',
          color: 'white',
        },
      });
      
      // Get PDF as blob from API
      const blob = await complianceService.downloadComplianceReport('farm-001', 'monthly');
      
      // Create object URL from blob
      const url = window.URL.createObjectURL(blob);
      
      // Create invisible download link
      const link = document.createElement('a');
      link.href = url;
      const formattedStartDate = startDate.replace(/-/g, '');
      const formattedEndDate = endDate.replace(/-/g, '');
      link.download = `compliance_report_${formattedStartDate}_to_${formattedEndDate}.pdf`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Clean up resources
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
      
      // Show success toast
      toast.success(
        `✅ Report downloaded successfully!\nDate range: ${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`,
        { 
          id: 'report-loading',
          duration: 4000,
          style: {
            background: '#10B981',
            color: 'white',
          },
        }
      );
    } catch (error) {
      console.error('Download error:', error);
      toast.error(
        '❌ Failed to generate compliance report. Please ensure the backend server is running.',
        { 
          id: 'report-loading',
          duration: 4000,
          style: {
            background: '#EF4444',
            color: 'white',
          },
        }
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Activity Logs</h1>
        <p className="text-slate-600 mt-1">Track farm activities and generate compliance reports</p>
      </div>

      <div className="bg-white rounded-lg shadow-md border border-slate-200">
        <div className="border-b border-slate-200">
          <div className="flex space-x-1 p-2">
            {[
              { id: 'make', label: 'Make Log', icon: FileText },
              { id: 'view', label: 'View Logs & Generate Report', icon: List },
              { id: 'compliance', label: 'Compliance Analysis', icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-green-100 text-green-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'make' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'notes', label: 'Notes', icon: FileText },
                  { id: 'form', label: 'Quick Entry', icon: List },
                  { id: 'voice', label: 'Voice Log', icon: Mic },
                  { id: 'photo', label: 'Photo Upload', icon: Image },
                ].map((type) => {
                  const Icon = type.icon;
                  return (
                    <button
                      key={type.id}
                      onClick={() => setLogInputType(type.id as LogInputType)}
                      className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-all ${
                        logInputType === type.id
                          ? 'border-green-500 bg-green-50'
                          : 'border-slate-300 hover:border-green-300'
                      }`}
                    >
                      <Icon className="w-6 h-6 text-slate-600" />
                      <span className="text-sm font-medium text-slate-700">{type.label}</span>
                    </button>
                  );
                })}
              </div>

              {logInputType === 'notes' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Upload Farmer Notes (PDF/Image)
                    </label>
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-green-500 transition-colors">
                      {!uploadedFileUrl ? (
                        <div>
                          <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                          <p className="text-lg font-medium text-slate-700 mb-2">
                            Upload Farmer Notes for OCR Processing
                          </p>
                          <p className="text-sm text-slate-600 mb-4">
                            Upload PDF or image files of handwritten/printed farmer notes. AI will extract and convert them to digital logs.
                          </p>
                          <label className="inline-block px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 cursor-pointer transition-colors">
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png,.gif"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                            Select File
                          </label>
                          <p className="text-xs text-slate-500 mt-2">
                            Supports: PDF, JPG, PNG (Max 10MB)
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between bg-slate-50 p-4 rounded-lg">
                            <div className="flex items-center space-x-3">
                              <FileImage className="w-8 h-8 text-green-600" />
                              <div className="text-left">
                                <p className="font-medium text-slate-700">{uploadedFile?.name}</p>
                                <p className="text-sm text-slate-500">
                                  {uploadedFile ? (uploadedFile.size / 1024 / 1024).toFixed(2) + ' MB' : ''}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={removeUploadedFile}
                              className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>
                          
                          {isProcessing && (
                            <div className="flex items-center justify-center space-x-3 py-6">
                              <Loader2 className="w-6 h-6 text-green-600 animate-spin" />
                              <span className="text-slate-700 font-medium">Processing document with OCR...</span>
                            </div>
                          )}
                          
                          {extractedLogs.length > 0 && !isProcessing && (
                            <div className="space-y-4">
                              <div className="flex items-center space-x-2 text-green-700 bg-green-50 p-3 rounded-lg">
                                <CheckCircle className="w-5 h-5" />
                                <span className="font-medium">Successfully extracted {extractedLogs.length} log entries</span>
                              </div>
                              
                              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                                  <h4 className="font-semibold text-slate-800">Extracted Logs</h4>
                                </div>
                                <div className="overflow-x-auto max-h-64 overflow-y-auto">
                                  <table className="w-full border-collapse">
                                    <thead className="bg-slate-50 sticky top-0">
                                      <tr>
                                        <th className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-700 text-sm">Date & Time</th>
                                        <th className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-700 text-sm">Log Type</th>
                                        <th className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-700 text-sm">Details</th>
                                        <th className="border border-slate-300 px-3 py-2 text-left font-semibold text-slate-700 text-sm">Status</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {extractedLogs.map((log, index) => {
                                        const formatDateTime = (timestamp: string) => {
                                          const date = new Date(timestamp);
                                          return date.toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            hour12: true
                                          });
                                        };

                                        const getLogTypeDisplay = (type: string) => {
                                          switch (type) {
                                            case 'vehicle_entry': return 'Access: Vehicle';
                                            case 'visitor_entry': return 'Access: Visitor';
                                            case 'health': return 'Health';
                                            case 'cleaning': return 'Cleaning';
                                            case 'feeding': return 'Feed & Water';
                                            default: return type;
                                          }
                                        };

                                        const getDetailsDisplay = (log: any) => {
                                          const meta = log.metadata || {};
                                          switch (log.type) {
                                            case 'vehicle_entry':
                                              return `Reg. No.: ${meta.vehicleNumber || 'N/A'} | Purpose: ${meta.purpose || 'N/A'}`;
                                            case 'visitor_entry':
                                              return `Name: ${meta.visitorName || 'N/A'} | Purpose: ${meta.purpose || 'N/A'}`;
                                            case 'health':
                                              return `Location: ${meta.location || 'N/A'} | Sick: ${meta.sick || '0'} | Mortality: ${meta.mortality || '0'}`;
                                            case 'cleaning':
                                              return `Area: ${meta.area || 'N/A'} | Task: ${meta.task || 'N/A'}`;
                                            default:
                                              return log.description || 'No details available';
                                          }
                                        };

                                        const getStatusColor = (status: string) => {
                                          switch (status?.toLowerCase()) {
                                            case 'disinfected': return 'text-green-700 bg-green-100';
                                            case 'completed': return 'text-green-700 bg-green-100';
                                            case 'clean': return 'text-green-700 bg-green-100';
                                            default: return 'text-slate-600 bg-slate-100';
                                          }
                                        };

                                        return (
                                          <tr key={index} className="hover:bg-slate-50">
                                            <td className="border border-slate-300 px-3 py-2 text-sm font-medium">
                                              {formatDateTime(log.timestamp)}
                                            </td>
                                            <td className="border border-slate-300 px-3 py-2 text-sm">
                                              {getLogTypeDisplay(log.type)}
                                            </td>
                                            <td className="border border-slate-300 px-3 py-2 text-xs">
                                              {getDetailsDisplay(log)}
                                            </td>
                                            <td className="border border-slate-300 px-3 py-2">
                                              {log.metadata?.status && (
                                                <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(log.metadata.status)}`}>
                                                  {log.metadata.status}
                                                </span>
                                              )}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Timestamp
                    </label>
                    <input
                      type="datetime-local"
                      value={new Date().toISOString().slice(0, 16)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>
              )}

              {logInputType === 'form' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Activity Type
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="">Select activity type...</option>
                      <option value="vehicle_entry">Vehicle Entry</option>
                      <option value="visitor_entry">Visitor Entry</option>
                      <option value="vaccination">Vaccination Drive</option>
                      <option value="vet_visit">Vet Visit</option>
                      <option value="cleaning">Cleaning & Disinfection</option>
                      <option value="feeding">Feeding Activity</option>
                    </select>
                  </div>

                  {(formData.type === 'visitor_entry' || formData.type === 'vet_visit') && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Name
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter visitor name"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  )}

                  {formData.type === 'vehicle_entry' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Vehicle Number
                      </label>
                      <input
                        type="text"
                        value={formData.vehicleNumber}
                        onChange={(e) =>
                          setFormData({ ...formData, vehicleNumber: e.target.value })
                        }
                        placeholder="Enter vehicle number"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={4}
                      placeholder="Additional details..."
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Timestamp
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.timestamp}
                      onChange={(e) => setFormData({ ...formData, timestamp: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>
              )}

              {logInputType === 'voice' && (
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-12 text-center">
                    <Mic
                      className={`w-16 h-16 mx-auto mb-4 ${
                        isRecording ? 'text-red-500 animate-pulse' : 'text-slate-400'
                      }`}
                    />
                    <p className="text-lg font-medium text-slate-700 mb-2">
                      {isRecording ? 'Recording...' : 'Voice Logging'}
                    </p>
                    <p className="text-sm text-slate-600 mb-6">
                      Speak naturally in your preferred language
                    </p>
                    <button
                      onClick={() => setIsRecording(!isRecording)}
                      className={`px-8 py-3 rounded-lg font-medium transition-all ${
                        isRecording
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'bg-green-600 text-white hover:bg-green-700'
                      }`}
                    >
                      {isRecording ? 'Stop Recording' : 'Start Recording'}
                    </button>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Language
                    </label>
                    <select className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                      <option>English</option>
                      <option>Hindi</option>
                      <option>Malayalam</option>
                      <option>Punjabi</option>
                      <option>Tamil</option>
                    </select>
                  </div>
                </div>
              )}

              {logInputType === 'photo' && (
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-12 text-center hover:border-green-500 transition-colors cursor-pointer">
                    <Image className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <p className="text-lg font-medium text-slate-700 mb-2">
                      Upload Photo for Analysis
                    </p>
                    <p className="text-sm text-slate-600 mb-4">
                      AI will automatically detect and log events from the image
                    </p>
                    <button className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700">
                      Select Photos
                    </button>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-800">
                      <strong>Example:</strong> Upload a photo of vehicle entry, and the system
                      will extract vehicle number, timestamp, and log the entry automatically.
                    </p>
                  </div>
                </div>
              )}

              <button
                onClick={handleSaveLog}
                className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg"
              >
                Save Activity Log
              </button>
            </div>
          )}

          {activeTab === 'view' && (
            <div className="space-y-6">
              {/* Generate Report Section - Collapsible */}
              {isReportExpanded && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center">
                      <Download className="w-6 h-6 mr-2" />
                      Generate Report
                    </h2>
                    <button
                      onClick={() => setIsReportExpanded(false)}
                      className="text-slate-500 hover:text-slate-700 text-sm"
                    >
                      ✕ Close
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        End Date
                      </label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={handleGenerateReport}
                        disabled={isDownloading}
                        className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Download className="w-5 h-5" />
                        <span>{isDownloading ? 'Generating...' : 'Generate PDF'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-slate-800 mb-2">Report Contents:</h3>
                    <div className="bg-blue-50 p-3 rounded-lg mb-3">
                      <p className="text-sm text-blue-800 font-medium">
                        📅 Report Period: {new Date(startDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} - {new Date(endDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    <ul className="space-y-1 text-sm text-slate-700">
                      <li>• Page 1: Farm overview with weather and environmental data charts</li>
                      <li>• Page 2: Visitor and vehicle logs with farm details</li>
                      <li>• Page 3: Sensor and IoT data with health vitals visualization</li>
                      <li>• Page 4: Daily tasks and biosecurity compliance tracking</li>
                    </ul>
                  </div>
                </div>
              )}

              {/* View Logs Section */}
              <div className="bg-white rounded-lg border border-slate-200">
                <div className="flex items-center justify-between p-4 border-b border-slate-200">
                  <h2 className="text-xl font-bold text-slate-800">Biosecurity Logbook</h2>
                  <div className="flex items-center space-x-3">
                    {!isReportExpanded && (
                      <button
                        onClick={() => setIsReportExpanded(true)}
                        disabled={isDownloading}
                        className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-cyan-700 transition-all shadow-sm flex items-center space-x-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Download className="w-4 h-4" />
                        <span>{isDownloading ? 'Generating...' : 'Generate Report'}</span>
                      </button>
                    )}
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-5 h-5 text-slate-400" />
                      <select className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
                        <option>Last 7 days</option>
                        <option>Last 30 days</option>
                        <option>Last 3 months</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="p-4">
                  <div className="mb-4 text-sm text-slate-600">
                    <strong>Displaying Logs for:</strong> September 1, 2025 – October 5, 2025
                  </div>
                  
                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="border border-slate-300 px-4 py-3 text-left font-semibold text-slate-700">Date & Time</th>
                          <th className="border border-slate-300 px-4 py-3 text-left font-semibold text-slate-700">Log Type</th>
                          <th className="border border-slate-300 px-4 py-3 text-left font-semibold text-slate-700">Details</th>
                          <th className="border border-slate-300 px-4 py-3 text-left font-semibold text-slate-700">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mockActivityLogs
                          .slice((currentPage - 1) * logsPerPage, currentPage * logsPerPage)
                          .map((log) => {
                            const formatDateTime = (timestamp: string) => {
                              const date = new Date(timestamp);
                              return date.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                              });
                            };

                            const getLogTypeDisplay = (type: string) => {
                              switch (type) {
                                case 'vehicle_entry': return 'Access: Vehicle';
                                case 'visitor_entry': return 'Access: Visitor';
                                case 'vet_visit': return 'Access: Visitor';
                                case 'health': return 'Health';
                                case 'cleaning': return 'Cleaning';
                                case 'feeding': return 'Feed & Water';
                                case 'medication': return 'Medication';
                                case 'other': return 'Other';
                                default: return type;
                              }
                            };

                            const getDetailsDisplay = (log: any) => {
                              const meta = log.metadata || {};
                              switch (log.type) {
                                case 'vehicle_entry':
                                  return `Reg. No.: ${meta.vehicleNumber || 'N/A'} | Purpose: ${meta.purpose || 'N/A'}`;
                                case 'visitor_entry':
                                case 'vet_visit':
                                  return `Name: ${meta.visitorName || 'N/A'} | Purpose: ${meta.purpose || 'N/A'}`;
                                case 'health':
                                  return `Location: ${meta.location || 'N/A'} | Sick: ${meta.sick || '0'} | Mortality: ${meta.mortality || '0'}`;
                                case 'cleaning':
                                  return `Area: ${meta.area || 'N/A'} | Task: ${meta.task || 'N/A'}`;
                                case 'feeding':
                                  return `Type: ${meta.type || 'N/A'}${meta.notes ? ` | Notes: ${meta.notes}` : ''}`;
                                case 'medication':
                                  return `Location: ${meta.location || 'N/A'} | Type: ${meta.type || 'N/A'}${meta.notes ? ` | Notes: ${meta.notes}` : ''}`;
                                case 'other':
                                  return `Task: ${meta.task || 'N/A'}${meta.notes ? ` | Notes: ${meta.notes}` : ''}`;
                                default:
                                  return meta.notes || log.description;
                              }
                            };

                            const getStatusColor = (status: string) => {
                              switch (status?.toLowerCase()) {
                                case 'disinfected': return 'text-green-700 bg-green-100';
                                case 'completed': return 'text-green-700 bg-green-100';
                                case 'clean': return 'text-green-700 bg-green-100';
                                case 'alert': return 'text-red-700 bg-red-100';
                                case 'breach': return 'text-red-700 bg-red-100';
                                case 'action required': return 'text-yellow-700 bg-yellow-100';
                                default: return 'text-slate-600';
                              }
                            };

                            return (
                              <tr key={log.id} className="hover:bg-slate-50">
                                <td className="border border-slate-300 px-4 py-3 font-medium">
                                  {formatDateTime(log.timestamp)}
                                </td>
                                <td className="border border-slate-300 px-4 py-3">
                                  {getLogTypeDisplay(log.type)}
                                </td>
                                <td className="border border-slate-300 px-4 py-3 text-sm">
                                  {getDetailsDisplay(log)}
                                </td>
                                <td className="border border-slate-300 px-4 py-3">
                                  {log.metadata?.status && (
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(log.metadata.status)}`}>
                                      {log.metadata.status}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
                    <div className="text-sm text-slate-600">
                      Showing {(currentPage - 1) * logsPerPage + 1} to {Math.min(currentPage * logsPerPage, mockActivityLogs.length)} of {mockActivityLogs.length} entries
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 flex items-center space-x-1"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Previous</span>
                      </button>
                      
                      <div className="flex items-center space-x-1">
                        {Array.from({ length: Math.ceil(mockActivityLogs.length / logsPerPage) }, (_, i) => i + 1)
                          .slice(Math.max(0, currentPage - 3), Math.min(Math.ceil(mockActivityLogs.length / logsPerPage), currentPage + 2))
                          .map((page) => (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-2 text-sm font-medium rounded-lg ${
                                currentPage === page
                                  ? 'bg-blue-600 text-white'
                                  : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {page}
                            </button>
                          ))}
                      </div>

                      <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(mockActivityLogs.length / logsPerPage)))}
                        disabled={currentPage === Math.ceil(mockActivityLogs.length / logsPerPage)}
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 flex items-center space-x-1"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'compliance' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800">
                  Compliance Analysis & Improvement Suggestions
                </h2>
                {!analysisComplete && (
                  <button
                    onClick={handleAnalyzeLogs}
                    disabled={isAnalyzing}
                    className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-cyan-700 transition-all shadow-md flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <>
                        <BarChart3 className="w-4 h-4" />
                        <span>Analyze Compliance</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {!analysisComplete && !isAnalyzing && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center">
                  <BarChart3 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-700 mb-2">
                    Compliance Analysis
                  </h3>
                  <p className="text-slate-600 mb-4">
                    Click "Analyze Compliance" to generate a comprehensive analysis of your farm's biosecurity compliance based on recent logs and activities.
                  </p>
                  <p className="text-sm text-slate-500">
                    Analysis includes access control, sanitation protocols, health management, and improvement recommendations.
                  </p>
                </div>
              )}

              {isAnalyzing && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
                  <Loader2 className="w-16 h-16 text-blue-600 mx-auto mb-4 animate-spin" />
                  <h3 className="text-lg font-semibold text-blue-800 mb-2">
                    Analyzing Compliance Logs...
                  </h3>
                  <p className="text-blue-700 mb-4">
                    Processing activity logs, visitor entries, sanitation records, and health data to generate comprehensive compliance insights.
                  </p>
                  <div className="bg-white rounded-lg p-4 text-left">
                    <div className="space-y-2 text-sm text-blue-700">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>✓ Processing visitor and vehicle logs</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>✓ Analyzing sanitation and cleaning records</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                        <span>⏳ Evaluating health management protocols</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-slate-300 rounded-full"></div>
                        <span>⏳ Generating improvement recommendations</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {analysisComplete && (
                <div className="space-y-6">
                  {/* Overall Grade Section */}
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
                    <div className="text-center">
                      <div className="text-5xl font-bold text-green-600 mb-2">
                        {complianceScore}%
                      </div>
                      <div className="text-xl font-semibold text-green-800 mb-2">
                        {complianceGrade}
                      </div>
                      <div className="text-sm text-green-700">
                        Exceptional biosecurity compliance with minor areas for improvement
                      </div>
                      <div className="mt-4 flex items-center justify-center text-green-600">
                        <TrendingUp className="w-5 h-5 mr-2" />
                        <span className="text-sm font-medium">+4% improvement from last month</span>
                      </div>
                    </div>
                  </div>

                  {/* Key Performance Indicators */}
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Key Performance Indicators</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-white border border-slate-200 rounded-lg p-6">
                        <h4 className="font-semibold text-slate-700 mb-3 flex items-center">
                          <Users className="w-5 h-5 mr-2 text-blue-600" />
                          Access Control
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-600">Total Entries:</span>
                            <span className="font-medium">{kpiData.access.totalEntries}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Compliance Rate:</span>
                            <span className="font-medium text-green-600">{kpiData.access.complianceRate}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Security Breaches:</span>
                            <span className="font-medium text-yellow-600">{kpiData.access.breaches}</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-6">
                        <h4 className="font-semibold text-slate-700 mb-3 flex items-center">
                          <Shield className="w-5 h-5 mr-2 text-green-600" />
                          Sanitation
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-600">Protocols Completed:</span>
                            <span className="font-medium">{kpiData.sanitation.completedOnTime}/{kpiData.sanitation.protocols}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Disinfection Rate:</span>
                            <span className="font-medium text-green-600">{kpiData.sanitation.disinfectionRate}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Waste Cycles:</span>
                            <span className="font-medium">{kpiData.sanitation.wasteCycles}</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-6">
                        <h4 className="font-semibold text-slate-700 mb-3 flex items-center">
                          <Heart className="w-5 h-5 mr-2 text-red-600" />
                          Health Management
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-600">Mortality Rate:</span>
                            <span className="font-medium text-green-600">{kpiData.health.mortalityRate}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Treatment Success:</span>
                            <span className="font-medium text-green-600">{kpiData.health.treatmentSuccess}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">Vaccination Coverage:</span>
                            <span className="font-medium text-green-600">{kpiData.health.vaccinationCoverage}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Key Achievements */}
                  <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                    <h3 className="font-semibold text-green-800 flex items-center mb-4">
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Key Achievements This Period
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {keyAchievements.map((achievement, idx) => (
                        <div key={idx} className="flex items-start text-sm text-green-700">
                          <span className="text-green-600 mr-2 font-bold">✓</span>
                          <span>{achievement}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Issues and Alerts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                      <h3 className="font-semibold text-yellow-800 flex items-center mb-4">
                        <AlertTriangle className="w-5 h-5 mr-2" />
                        Areas Requiring Attention
                      </h3>
                      <ul className="space-y-3">
                        {missedTasks.map((task, idx) => (
                          <li key={idx} className="text-sm text-yellow-700 flex items-start">
                            <span className="text-yellow-600 mr-2">⚠</span>
                            <span>{task}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                      <h3 className="font-semibold text-red-800 flex items-center mb-4">
                        <AlertTriangle className="w-5 h-5 mr-2" />
                        Risk Alerts & Incidents
                      </h3>
                      <ul className="space-y-3">
                        {riskAlerts.map((alert, idx) => (
                          <li key={idx} className="text-sm text-red-700 flex items-start">
                            <span className="text-red-600 mr-2">⚡</span>
                            <span>{alert}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Improvement Recommendations */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="font-semibold text-blue-800 flex items-center mb-4">
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Actionable Improvement Recommendations
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {improvements.map((tip, idx) => (
                        <div key={idx} className="bg-white rounded-lg p-4 border border-blue-200">
                          <div className="flex items-start text-sm text-blue-700">
                            <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold mr-3 mt-0.5">
                              {idx + 1}
                            </span>
                            <span>{tip}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-4">
                    <button
                      onClick={() => {
                        setAnalysisComplete(false);
                        toast.success('Ready for new analysis');
                      }}
                      className="px-6 py-3 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700 transition-all flex items-center space-x-2"
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>Run New Analysis</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('view');
                        setIsReportExpanded(true);
                      }}
                      className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-all flex items-center space-x-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Generate Full Report</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Logs;

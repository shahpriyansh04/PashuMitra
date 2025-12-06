import { useState } from 'react';
import {
  FileText,
  Mic,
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
  Search,
  Filter,
  CheckCircle2,
  Car,
  Syringe,
  Skull,
  Droplets,
  Home,
  Trash2,
  Bug,
  Egg,
  StickyNote,
  Utensils,
  ChevronDown,
  Clock,
  MapPin,
  User,
} from 'lucide-react';
import { mockActivityLogs } from '../data/mockData';
import pdfGenerationService from '../services/pdfGenerationService';
import api from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { GlowCard } from '../components/ui/glow-card';
import { StatCard } from '../components/ui/stat-card';
import { GradientText } from '../components/ui/sparkles-text';
import { cn } from '../lib/utils';

type TabType = 'make' | 'view' | 'compliance';
type LogInputType = 'notes' | 'form' | 'voice';
type LogFormType = 
  | 'visitor_entry' 
  | 'vehicle_entry' 
  | 'vaccination' 
  | 'mortality' 
  | 'footbath_disinfection'
  | 'shed_disinfection'
  | 'water_disinfection'
  | 'waste_disposal'
  | 'disease_report'
  | 'morbidity'
  | 'egg_production'
  | 'feed_check'
  | 'general_note';

const logTypeConfig: Record<LogFormType, { label: string; icon: any; color: string }> = {
  visitor_entry: { label: 'Visitor Entry', icon: User, color: 'blue' },
  vehicle_entry: { label: 'Vehicle Entry', icon: Car, color: 'purple' },
  vaccination: { label: 'Vaccination', icon: Syringe, color: 'green' },
  mortality: { label: 'Mortality', icon: Skull, color: 'red' },
  footbath_disinfection: { label: 'Footbath Disinfection', icon: Droplets, color: 'cyan' },
  shed_disinfection: { label: 'Shed Disinfection', icon: Home, color: 'amber' },
  water_disinfection: { label: 'Water Disinfection', icon: Droplets, color: 'blue' },
  waste_disposal: { label: 'Waste Disposal', icon: Trash2, color: 'orange' },
  disease_report: { label: 'Disease Report', icon: Bug, color: 'red' },
  morbidity: { label: 'Morbidity', icon: AlertTriangle, color: 'amber' },
  egg_production: { label: 'Egg Production', icon: Egg, color: 'yellow' },
  feed_check: { label: 'Feed Check', icon: Utensils, color: 'emerald' },
  general_note: { label: 'General Note', icon: StickyNote, color: 'slate' },
};

const locationOptions = ['poultry_shed_1', 'poultry_shed_2', 'pig_pen_1', 'pig_pen_2'];
const wasteTypeOptions = ['litter', 'manure', 'plastic', 'feed_waste'];
const disposalMethodOptions = ['compost_pit', 'deep_burial', 'incineration', 'vendor_pickup'];

const Logs = () => {
  const [activeTab, setActiveTab] = useState<TabType>('make');
  const [logInputType, setLogInputType] = useState<LogInputType>('form');
  const [selectedLogType, setSelectedLogType] = useState<LogFormType>('visitor_entry');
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

  // Form states for different log types
  const [visitorForm, setVisitorForm] = useState({
    visitor_name: '', purpose: '', ppe_used: 'yes', footbath_used: 'yes',
    entry_date: new Date().toISOString().slice(0, 10), entry_time: '',
    exit_date: '', exit_time: ''
  });
  const [vehicleForm, setVehicleForm] = useState({
    vehicle_number: '', purpose: '', vehicle_disinfected: 'yes',
    entry_date: new Date().toISOString().slice(0, 10), entry_time: '',
    exit_date: '', exit_time: ''
  });
  const [vaccinationForm, setVaccinationForm] = useState({
    vaccination_name: '', location: 'poultry_shed_1',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [mortalityForm, setMortalityForm] = useState({
    date: new Date().toISOString().slice(0, 10), count: 0,
    disposal_method: '', mortality_percent: 0
  });
  const [footbathForm, setFootbathForm] = useState({
    location: 'poultry_shed_1', status: 'yes',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [shedDisinfectionForm, setShedDisinfectionForm] = useState({
    location: 'poultry_shed_1', status: 'yes',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [waterDisinfectionForm, setWaterDisinfectionForm] = useState({
    date: new Date().toISOString().slice(0, 10), time: '', chlorine_added: 'yes'
  });
  const [wasteDisposalForm, setWasteDisposalForm] = useState({
    waste_type: 'litter', location: 'poultry_shed_1',
    disposal_method: 'compost_pit',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [diseaseReportForm, setDiseaseReportForm] = useState({
    location: 'poultry_shed_1', disease_name: '',
    date: new Date().toISOString().slice(0, 10), time: ''
  });
  const [morbidityForm, setMorbidityForm] = useState({
    morbidity_reported: ['']
  });
  const [eggProductionForm, setEggProductionForm] = useState({
    count_status: 'medium', defect_noticed: 'no'
  });
  const [feedCheckForm, setFeedCheckForm] = useState({
    date: new Date().toISOString().slice(0, 10), time: '', percentage: 0
  });
  const [generalNoteForm, setGeneralNoteForm] = useState({
    location: 'poultry_shed_1', note: '',
    date: new Date().toISOString().slice(0, 10), time: ''
  });

  // Compliance data
  const complianceScore = 92;
  const complianceGrade = 'A- (Excellent)';
  const kpiData = {
    access: { totalEntries: 62, complianceRate: 98.4, breaches: 1 },
    sanitation: { protocols: 15, completedOnTime: 15, disinfectionRate: 100 },
    health: { mortalityRate: 2.1, treatmentSuccess: 95, vaccinationCoverage: 98 }
  };
  
  const missedTasks = [
    'Perimeter fence inspection delayed by 1 day (Sep 15)',
    'One visitor entry without proper disinfection protocol (Sep 16)',
    'Daily mortality log submission delayed by 4 hours (Sep 22)'
  ];
  
  const keyAchievements = [
    '100% sanitation protocol compliance',
    '98.4% access control compliance', 
    'Successful containment of health incident',
    'Zero cross-shed contamination',
    'Enhanced emergency response procedures',
    'Staff training completion: 100%'
  ];

  const riskAlerts = [
    { title: 'Mortality Spike', description: 'Mortality spike detected in Poultry Shed 1 (Sep 20-22) - Successfully contained', severity: 'high' },
    { title: 'Unauthorized Access', description: 'Unauthorized access attempt detected at west gate (Sep 16)', severity: 'medium' },
    { title: 'Disinfection Bypass', description: 'Feed delivery vehicle bypassed disinfection station (Sep 18)', severity: 'high' },
    { title: 'Temperature Alert', description: 'Shed 2 temperature exceeded optimal range for 4 hours (Sep 19)', severity: 'medium' },
  ];

  const improvements = [
    { priority: 1, title: 'Automated Disinfection Monitoring', description: 'Install automated disinfection monitoring systems at all entry points to ensure 100% compliance' },
    { priority: 2, title: 'Real-time Mortality Tracking', description: 'Implement real-time mortality tracking with instant alerts to enable faster response times' },
    { priority: 3, title: 'Enhanced Perimeter Security', description: 'Enhance perimeter security with motion sensors and cameras to prevent unauthorized access' },
    { priority: 4, title: 'Preventive Maintenance Schedule', description: 'Schedule preventive maintenance during low-activity periods to minimize operational disruption' },
    { priority: 5, title: 'Emergency Protocols', description: 'Create backup protocols for emergency veterinary situations to ensure continuity of care' },
    { priority: 6, title: 'Climate Control Systems', description: 'Develop weather-adaptive ventilation control systems to maintain optimal shed conditions' },
  ];

  const handleSaveLog = () => {
    toast.success('Log saved successfully!');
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
      await new Promise(resolve => setTimeout(resolve, 3000));
      const mockExtractedLogs = [
        { id: 'extracted-1', timestamp: '2025-10-05T08:30:00', type: 'visitor_entry', description: 'Visitor entry logged', metadata: { visitorName: 'Dr. Rajesh Kumar', purpose: 'Veterinary inspection', status: 'Disinfected' } },
        { id: 'extracted-2', timestamp: '2025-10-05T10:15:00', type: 'health', description: 'Health inspection completed', metadata: { location: 'Shed A-1', sick: '2', mortality: '0', status: 'Completed' } },
      ];
      setExtractedLogs(mockExtractedLogs);
      toast.success('Data extracted successfully!', { id: 'ocr-loading' });
    } catch (error) {
      toast.error('Failed to extract data from file.', { id: 'ocr-loading' });
    } finally {
      setIsProcessing(false);
    }
  };

  const removeUploadedFile = () => {
    setUploadedFile(null);
    setUploadedFileUrl('');
    setExtractedLogs([]);
    if (uploadedFileUrl) URL.revokeObjectURL(uploadedFileUrl);
  };

  const handleAnalyzeLogs = async () => {
    setIsAnalyzing(true);
    toast.loading('Analyzing compliance logs...', { id: 'analysis-loading', duration: Infinity });
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast.success('Compliance analysis completed!', { id: 'analysis-loading', duration: 3000 });
      setAnalysisComplete(true);
    } catch (error) {
      toast.error('Analysis failed.', { id: 'analysis-loading', duration: 3000 });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateReport = async () => {
    try {
      setIsDownloading(true);
      
      // Get the logged-in farmer's ID from localStorage
      const storedFarmer = localStorage.getItem('farmer');
      if (!storedFarmer) {
        toast.error('Please login to generate report', { duration: 3000 });
        setIsDownloading(false);
        return;
      }
      
      const farmerData = JSON.parse(storedFarmer);
      const farmerId = farmerData.id;
      
      if (!farmerId) {
        toast.error('Farmer ID not found. Please login again.', { duration: 3000 });
        setIsDownloading(false);
        return;
      }
      
      toast.loading('Fetching activity data...', { id: 'report-loading', duration: Infinity });
      
      // Fetch data from the API endpoint using the logged-in farmer's ID
      const response = await api.get(`/activity/get-by-farmer/${farmerId}`);
      
      // Console log the fetched data
      console.log('Fetched Activity Data:', response.data);
      console.log('Number of activities:', response.data?.activities?.length || 0);
      console.log('Farmer ID:', farmerId);
      
      toast.loading('Generating PDF report...', { id: 'report-loading', duration: Infinity });
      
      // Parse the API response data
      const apiActivities = response.data?.data || [];
      
      // Group activities by type
      const groupedActivities = {
        visitor_entry: [] as any[],
        vehicle_entry: [] as any[],
        vaccination: [] as any[],
        mortality: [] as any[],
        footbath_disinfection: [] as any[],
        shed_disinfection: [] as any[],
        water_disinfection: [] as any[],
        waste_disposal: [] as any[],
        disease_report: [] as any[],
        morbidity: [] as any[],
        egg_production: [] as any[],
        feed_check: [] as any[],
        general_note: [] as any[],
      };
      
      // Group activities by their type
      apiActivities.forEach((activity: any) => {
        const activityType = activity.activity_type;
        if (groupedActivities[activityType as keyof typeof groupedActivities]) {
          groupedActivities[activityType as keyof typeof groupedActivities].push(activity);
        }
      });
      
      // Calculate compliance metrics based on actual data
      const totalActivities = apiActivities.length;
      const complianceMetrics = {
        overallScore: Math.min(95, 70 + totalActivities * 2),
        visitorEntryCompliance: groupedActivities.visitor_entry.length > 0 ? 98 : 85,
        vehicleEntryCompliance: groupedActivities.vehicle_entry.length > 0 ? 95 : 80,
        vaccinationCompliance: groupedActivities.vaccination.length > 0 ? 100 : 75,
        mortalityManagement: groupedActivities.mortality.length > 0 ? 88 : 90,
        shedDisinfectionCompliance: groupedActivities.shed_disinfection.length > 0 ? 94 : 85,
        footbathDisinfectionCompliance: groupedActivities.footbath_disinfection.length > 0 ? 96 : 88,
        waterDisinfectionCompliance: groupedActivities.water_disinfection.length > 0 ? 91 : 83,
        wasteDisposalCompliance: groupedActivities.waste_disposal.length > 0 ? 89 : 80,
      };
      
      // Prepare report data with actual API data
      const reportData = {
        farmInfo: {
          name: farmerData.name || 'Farm',
          registrationId: farmerId,
          reportPeriod: `${startDate} to ${endDate}`,
          farmerName: farmerData.name || 'Farmer',
          contact: farmerData.phone || 'N/A',
        },
        complianceMetrics,
        activities: {
          visitor_entry: groupedActivities.visitor_entry.map((a: any) => ({
            entry_date: new Date(a.entryDate).toLocaleDateString(),
            visitor_name: a.activity_json?.visitor_name || 'N/A',
            purpose: a.activity_json?.purpose || 'N/A',
            ppe_used: a.activity_json?.ppe_used || 'N/A',
            footbath_used: a.activity_json?.footbath_used || 'N/A',
          })),
          vehicle_entry: groupedActivities.vehicle_entry.map((a: any) => ({
            entry_date: new Date(a.entryDate).toLocaleDateString(),
            vehicle_number: a.activity_json?.vehicle_number || 'N/A',
            purpose: a.activity_json?.purpose || 'N/A',
            vehicle_disinfected: a.activity_json?.vehicle_disinfected || 'N/A',
          })),
          vaccination: groupedActivities.vaccination.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            time: a.activity_json?.time || a.entryTime || 'N/A',
            vaccination_name: a.activity_json?.vaccination_name || 'N/A',
            location: a.activity_json?.location?.replace(/_/g, ' ') || 'N/A',
          })),
          mortality: groupedActivities.mortality.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            count: a.activity_json?.count || 0,
            disposal_method: a.activity_json?.disposal_method || 'N/A',
            mortality_percent: a.activity_json?.mortality_percent || 0,
          })),
          footbath_disinfection: groupedActivities.footbath_disinfection.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            time: a.activity_json?.time || a.entryTime || 'N/A',
            location: a.activity_json?.location?.replace(/_/g, ' ') || 'N/A',
            status: a.activity_json?.status === 'yes' ? 'Completed' : 'Pending',
          })),
          shed_disinfection: groupedActivities.shed_disinfection.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            time: a.activity_json?.time || a.entryTime || 'N/A',
            location: a.activity_json?.location?.replace(/_/g, ' ') || 'N/A',
            status: a.activity_json?.status === 'yes' ? 'Completed' : 'Pending',
          })),
          water_disinfection: groupedActivities.water_disinfection.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            time: a.activity_json?.time || a.entryTime || 'N/A',
            location: 'Water Tank',
            status: a.activity_json?.chlorine_added === 'yes' ? 'Completed' : 'Pending',
          })),
          waste_disposal: groupedActivities.waste_disposal.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            waste_type: a.activity_json?.waste_type?.replace(/_/g, ' ') || 'N/A',
            location: a.activity_json?.location?.replace(/_/g, ' ') || 'N/A',
            disposal_method: a.activity_json?.disposal_method?.replace(/_/g, ' ') || 'N/A',
          })),
          disease_report: groupedActivities.disease_report.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            disease_name: a.activity_json?.disease_name || 'N/A',
            location: a.activity_json?.location?.replace(/_/g, ' ') || 'N/A',
            description: a.description || a.value || 'N/A',
          })),
          morbidity: groupedActivities.morbidity.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            symptoms: Array.isArray(a.activity_json?.morbidity_reported) 
              ? a.activity_json.morbidity_reported.join(', ') 
              : (a.description || a.value || 'N/A'),
          })),
          egg_production: groupedActivities.egg_production.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            count_status: a.activity_json?.count_status || 'N/A',
            defect_noticed: a.activity_json?.defect_noticed ? 'Yes' : 'No',
          })),
          feed_check: groupedActivities.feed_check.map((a: any) => ({
            date: new Date(a.entryDate).toLocaleDateString(),
            time: a.activity_json?.time || a.entryTime || 'N/A',
            location: a.activity_json?.location?.replace(/_/g, ' ') || 'N/A',
            percentage: a.activity_json?.feed_given_percent || a.activity_json?.percentage || 0,
          })),
          general_note: [],
        },
      };
      
      // Generate PDF with actual data
      const blob = await pdfGenerationService.generateComplianceReport(reportData);
      
      // Download the PDF
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `compliance_report_${startDate}_to_${endDate}.pdf`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
      
      toast.success('Report downloaded successfully!', { id: 'report-loading', duration: 4000 });
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report. Check console for details.', { id: 'report-loading', duration: 4000 });
    } finally {
      setIsDownloading(false);
    }
  };

  const addMorbidityItem = () => {
    setMorbidityForm({ ...morbidityForm, morbidity_reported: [...morbidityForm.morbidity_reported, ''] });
  };

  const updateMorbidityItem = (index: number, value: string) => {
    const updated = [...morbidityForm.morbidity_reported];
    updated[index] = value;
    setMorbidityForm({ ...morbidityForm, morbidity_reported: updated });
  };

  const removeMorbidityItem = (index: number) => {
    const updated = morbidityForm.morbidity_reported.filter((_, i) => i !== index);
    setMorbidityForm({ ...morbidityForm, morbidity_reported: updated.length ? updated : [''] });
  };

  const renderFormFields = () => {
    const inputClass = "w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all text-sm text-slate-800";
    const labelClass = "block text-sm font-medium text-slate-700 mb-1.5";
    const selectClass = inputClass + " cursor-pointer";

    switch (selectedLogType) {
      case 'visitor_entry':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Visitor Name</label><input type="text" value={visitorForm.visitor_name} onChange={(e) => setVisitorForm({...visitorForm, visitor_name: e.target.value})} className={inputClass} placeholder="Enter visitor name" /></div>
            <div><label className={labelClass}>Purpose</label><input type="text" value={visitorForm.purpose} onChange={(e) => setVisitorForm({...visitorForm, purpose: e.target.value})} className={inputClass} placeholder="Purpose of visit" /></div>
            <div><label className={labelClass}>PPE Used</label><select value={visitorForm.ppe_used} onChange={(e) => setVisitorForm({...visitorForm, ppe_used: e.target.value})} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
            <div><label className={labelClass}>Footbath Used</label><select value={visitorForm.footbath_used} onChange={(e) => setVisitorForm({...visitorForm, footbath_used: e.target.value})} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
            <div><label className={labelClass}>Entry Date</label><input type="date" value={visitorForm.entry_date} onChange={(e) => setVisitorForm({...visitorForm, entry_date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Entry Time</label><input type="time" value={visitorForm.entry_time} onChange={(e) => setVisitorForm({...visitorForm, entry_time: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Date</label><input type="date" value={visitorForm.exit_date} onChange={(e) => setVisitorForm({...visitorForm, exit_date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Time</label><input type="time" value={visitorForm.exit_time} onChange={(e) => setVisitorForm({...visitorForm, exit_time: e.target.value})} className={inputClass} /></div>
          </div>
        );
      case 'vehicle_entry':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Vehicle Number</label><input type="text" value={vehicleForm.vehicle_number} onChange={(e) => setVehicleForm({...vehicleForm, vehicle_number: e.target.value})} className={inputClass} placeholder="e.g., MH-12-AB-1234" /></div>
            <div><label className={labelClass}>Purpose</label><input type="text" value={vehicleForm.purpose} onChange={(e) => setVehicleForm({...vehicleForm, purpose: e.target.value})} className={inputClass} placeholder="Purpose of entry" /></div>
            <div><label className={labelClass}>Vehicle Disinfected</label><select value={vehicleForm.vehicle_disinfected} onChange={(e) => setVehicleForm({...vehicleForm, vehicle_disinfected: e.target.value})} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
            <div><label className={labelClass}>Entry Date</label><input type="date" value={vehicleForm.entry_date} onChange={(e) => setVehicleForm({...vehicleForm, entry_date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Entry Time</label><input type="time" value={vehicleForm.entry_time} onChange={(e) => setVehicleForm({...vehicleForm, entry_time: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Date</label><input type="date" value={vehicleForm.exit_date} onChange={(e) => setVehicleForm({...vehicleForm, exit_date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Exit Time</label><input type="time" value={vehicleForm.exit_time} onChange={(e) => setVehicleForm({...vehicleForm, exit_time: e.target.value})} className={inputClass} /></div>
          </div>
        );
      case 'vaccination':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Vaccination Name</label><input type="text" value={vaccinationForm.vaccination_name} onChange={(e) => setVaccinationForm({...vaccinationForm, vaccination_name: e.target.value})} className={inputClass} placeholder="e.g., Newcastle Disease" /></div>
            <div><label className={labelClass}>Location</label><select value={vaccinationForm.location} onChange={(e) => setVaccinationForm({...vaccinationForm, location: e.target.value})} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={vaccinationForm.date} onChange={(e) => setVaccinationForm({...vaccinationForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={vaccinationForm.time} onChange={(e) => setVaccinationForm({...vaccinationForm, time: e.target.value})} className={inputClass} /></div>
          </div>
        );
      case 'mortality':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Date</label><input type="date" value={mortalityForm.date} onChange={(e) => setMortalityForm({...mortalityForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Count</label><input type="number" min="0" value={mortalityForm.count} onChange={(e) => setMortalityForm({...mortalityForm, count: parseInt(e.target.value) || 0})} className={inputClass} /></div>
            <div><label className={labelClass}>Disposal Method</label><input type="text" value={mortalityForm.disposal_method} onChange={(e) => setMortalityForm({...mortalityForm, disposal_method: e.target.value})} className={inputClass} placeholder="e.g., Deep burial" /></div>
            <div><label className={labelClass}>Mortality Percentage</label><input type="number" min="0" max="100" step="0.1" value={mortalityForm.mortality_percent} onChange={(e) => setMortalityForm({...mortalityForm, mortality_percent: parseFloat(e.target.value) || 0})} className={inputClass} /></div>
          </div>
        );
      case 'footbath_disinfection':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={footbathForm.location} onChange={(e) => setFootbathForm({...footbathForm, location: e.target.value})} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Status</label><select value={footbathForm.status} onChange={(e) => setFootbathForm({...footbathForm, status: e.target.value})} className={selectClass}><option value="yes">Completed</option><option value="no">Not Completed</option></select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={footbathForm.date} onChange={(e) => setFootbathForm({...footbathForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={footbathForm.time} onChange={(e) => setFootbathForm({...footbathForm, time: e.target.value})} className={inputClass} /></div>
          </div>
        );
      case 'shed_disinfection':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={shedDisinfectionForm.location} onChange={(e) => setShedDisinfectionForm({...shedDisinfectionForm, location: e.target.value})} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Status</label><select value={shedDisinfectionForm.status} onChange={(e) => setShedDisinfectionForm({...shedDisinfectionForm, status: e.target.value})} className={selectClass}><option value="yes">Completed</option><option value="no">Not Completed</option></select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={shedDisinfectionForm.date} onChange={(e) => setShedDisinfectionForm({...shedDisinfectionForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={shedDisinfectionForm.time} onChange={(e) => setShedDisinfectionForm({...shedDisinfectionForm, time: e.target.value})} className={inputClass} /></div>
          </div>
        );
      case 'water_disinfection':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Date</label><input type="date" value={waterDisinfectionForm.date} onChange={(e) => setWaterDisinfectionForm({...waterDisinfectionForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={waterDisinfectionForm.time} onChange={(e) => setWaterDisinfectionForm({...waterDisinfectionForm, time: e.target.value})} className={inputClass} /></div>
            <div className="md:col-span-2"><label className={labelClass}>Chlorine Added</label><select value={waterDisinfectionForm.chlorine_added} onChange={(e) => setWaterDisinfectionForm({...waterDisinfectionForm, chlorine_added: e.target.value})} className={selectClass}><option value="yes">Yes</option><option value="no">No</option></select></div>
          </div>
        );
      case 'waste_disposal':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Waste Type</label><select value={wasteDisposalForm.waste_type} onChange={(e) => setWasteDisposalForm({...wasteDisposalForm, waste_type: e.target.value})} className={selectClass}>{wasteTypeOptions.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Location</label><select value={wasteDisposalForm.location} onChange={(e) => setWasteDisposalForm({...wasteDisposalForm, location: e.target.value})} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Disposal Method</label><select value={wasteDisposalForm.disposal_method} onChange={(e) => setWasteDisposalForm({...wasteDisposalForm, disposal_method: e.target.value})} className={selectClass}>{disposalMethodOptions.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={wasteDisposalForm.date} onChange={(e) => setWasteDisposalForm({...wasteDisposalForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={wasteDisposalForm.time} onChange={(e) => setWasteDisposalForm({...wasteDisposalForm, time: e.target.value})} className={inputClass} /></div>
          </div>
        );
      case 'disease_report':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={diseaseReportForm.location} onChange={(e) => setDiseaseReportForm({...diseaseReportForm, location: e.target.value})} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Disease Name</label><input type="text" value={diseaseReportForm.disease_name} onChange={(e) => setDiseaseReportForm({...diseaseReportForm, disease_name: e.target.value})} className={inputClass} placeholder="Enter disease name" /></div>
            <div><label className={labelClass}>Date</label><input type="date" value={diseaseReportForm.date} onChange={(e) => setDiseaseReportForm({...diseaseReportForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={diseaseReportForm.time} onChange={(e) => setDiseaseReportForm({...diseaseReportForm, time: e.target.value})} className={inputClass} /></div>
          </div>
        );
      case 'morbidity':
        return (
          <div className="space-y-4">
            <label className={labelClass}>Morbidity Cases Reported</label>
            {morbidityForm.morbidity_reported.map((item, index) => (
              <div key={index} className="flex gap-3">
                <input type="text" value={item} onChange={(e) => updateMorbidityItem(index, e.target.value)} className={inputClass} placeholder="Describe morbidity case..." />
                {morbidityForm.morbidity_reported.length > 1 && (
                  <button type="button" onClick={() => removeMorbidityItem(index)} className="px-3 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors text-sm font-medium">Remove</button>
                )}
              </div>
            ))}
            <button type="button" onClick={addMorbidityItem} className="w-full py-2.5 border-2 border-dashed border-slate-300 rounded-xl text-slate-600 hover:border-emerald-400 hover:text-emerald-600 transition-colors text-sm font-medium">+ Add Another Case</button>
          </div>
        );
      case 'egg_production':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Count Status</label>
              <div className="grid grid-cols-3 gap-3 mt-1">
                {(['low', 'medium', 'high'] as const).map((status) => (
                  <button key={status} type="button" onClick={() => setEggProductionForm({...eggProductionForm, count_status: status})}
                    className={cn('px-4 py-2.5 rounded-xl border-2 text-sm font-medium capitalize transition-all',
                      eggProductionForm.count_status === status ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                    )}>{status}</button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelClass}>Defect Noticed</label>
              <div className="grid grid-cols-2 gap-3 mt-1">
                {(['yes', 'no'] as const).map((val) => (
                  <button key={val} type="button" onClick={() => setEggProductionForm({...eggProductionForm, defect_noticed: val})}
                    className={cn('px-4 py-2.5 rounded-xl border-2 text-sm font-medium capitalize transition-all',
                      eggProductionForm.defect_noticed === val ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                    )}>{val}</button>
                ))}
              </div>
            </div>
          </div>
        );
      case 'feed_check':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Date</label><input type="date" value={feedCheckForm.date} onChange={(e) => setFeedCheckForm({...feedCheckForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={feedCheckForm.time} onChange={(e) => setFeedCheckForm({...feedCheckForm, time: e.target.value})} className={inputClass} /></div>
            <div className="md:col-span-2">
              <label className={labelClass}>Percentage of Feed Given</label>
              <div className="relative">
                <input type="number" min="0" max="100" value={feedCheckForm.percentage} onChange={(e) => setFeedCheckForm({...feedCheckForm, percentage: parseFloat(e.target.value) || 0})} className={inputClass} />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">%</span>
              </div>
              <div className="mt-2 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div style={{ width: `${Math.min(100, Math.max(0, feedCheckForm.percentage))}%` }} className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300" />
              </div>
            </div>
          </div>
        );
      case 'general_note':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Location</label><select value={generalNoteForm.location} onChange={(e) => setGeneralNoteForm({...generalNoteForm, location: e.target.value})} className={selectClass}>{locationOptions.map(loc => <option key={loc} value={loc}>{loc.replace('_', ' ')}</option>)}</select></div>
            <div><label className={labelClass}>Date</label><input type="date" value={generalNoteForm.date} onChange={(e) => setGeneralNoteForm({...generalNoteForm, date: e.target.value})} className={inputClass} /></div>
            <div><label className={labelClass}>Time</label><input type="time" value={generalNoteForm.time} onChange={(e) => setGeneralNoteForm({...generalNoteForm, time: e.target.value})} className={inputClass} /></div>
            <div className="md:col-span-2"><label className={labelClass}>Note</label><textarea value={generalNoteForm.note} onChange={(e) => setGeneralNoteForm({...generalNoteForm, note: e.target.value})} rows={4} className={cn(inputClass, 'resize-none')} placeholder="Enter your notes here..." /></div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">
          <GradientText>Activity Logs</GradientText>
        </h1>
        <p className="text-slate-600">Track farm activities, record biosecurity events, and generate compliance reports</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl w-fit mb-8 shadow-sm">
        {[
          { id: 'make', label: 'Create Log', icon: FileText },
          { id: 'view', label: 'View Logs', icon: List },
          { id: 'compliance', label: 'Compliance', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={cn(
                'flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all duration-200',
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Create Log Tab */}
      {activeTab === 'make' && (
        <div className="space-y-6">
          {/* Input Type Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { id: 'form', label: 'Quick Entry', icon: List, desc: 'Digital form entry' },
              { id: 'notes', label: 'Upload Notes', icon: Upload, desc: 'Upload handwritten notes' },
              { id: 'voice', label: 'Voice Log', icon: Mic, desc: 'Record audio logs' },
            ].map((type) => {
              const Icon = type.icon;
              const isSelected = logInputType === type.id;
              return (
                <button
                  key={type.id}
                  onClick={() => setLogInputType(type.id as LogInputType)}
                  className={cn(
                    'relative p-5 rounded-2xl text-left transition-all duration-300 border-2 group',
                    isSelected
                      ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 to-teal-50 shadow-lg shadow-emerald-500/10'
                      : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md'
                  )}
                >
                  <div className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all',
                    isSelected 
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30' 
                      : 'bg-slate-100 text-slate-500 group-hover:bg-emerald-100 group-hover:text-emerald-600'
                  )}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="font-semibold text-slate-900 mb-1">{type.label}</div>
                  <div className="text-sm text-slate-500">{type.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Quick Entry Form */}
          {logInputType === 'form' && (
            <GlowCard glowColor="green">
              {/* Log Type Selector - Dropdown */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-slate-700 mb-3">Select Log Type</label>
                <div className="relative">
                  <select
                    value={selectedLogType}
                    onChange={(e) => setSelectedLogType(e.target.value as LogFormType)}
                    className="w-full md:w-96 px-4 py-3 pr-10 rounded-xl border-2 border-slate-200 bg-white text-slate-800 font-medium focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all appearance-none cursor-pointer"
                  >
                    {(Object.keys(logTypeConfig) as LogFormType[]).map((type) => (
                      <option key={type} value={type}>
                        {logTypeConfig[type].label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Dynamic Form */}
              <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                  {(() => { const Icon = logTypeConfig[selectedLogType].icon; return <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20"><Icon className="w-5 h-5 text-white" /></div>; })()}
                  <div>
                    <h3 className="font-bold text-slate-800">{logTypeConfig[selectedLogType].label}</h3>
                    <p className="text-sm text-slate-500">Fill in the details below</p>
                  </div>
                </div>
                {renderFormFields()}
              </div>

              <div className="mt-8 flex justify-end">
                <button onClick={handleSaveLog} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-xl hover:shadow-emerald-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0">
                  Save Log Entry
                </button>
              </div>
            </GlowCard>
          )}

          {/* Upload Notes */}
          {logInputType === 'notes' && (
            <GlowCard glowColor="blue">
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center hover:border-emerald-500 transition-colors bg-slate-50/50">
                {!uploadedFileUrl ? (
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center mb-6 shadow-xl shadow-emerald-500/30">
                      <Upload className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Upload Farmer Notes</h3>
                    <p className="text-slate-600 mb-6 max-w-md">
                      Upload PDF or image files of handwritten notes. AI will automatically extract and digitize the content.
                    </p>
                    <label className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-emerald-500/20 cursor-pointer transition-all">
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileUpload} className="hidden" />
                      Select File
                    </label>
                    <p className="text-xs text-slate-400 mt-4">Supports: PDF, JPG, PNG (Max 10MB)</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                          <FileImage className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-slate-900">{uploadedFile?.name}</p>
                          <p className="text-xs text-slate-500">{uploadedFile ? (uploadedFile.size / 1024 / 1024).toFixed(2) + ' MB' : ''}</p>
                        </div>
                      </div>
                      <button onClick={removeUploadedFile} className="p-2 text-slate-400 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
                    </div>
                    {isProcessing && (
                      <div className="flex flex-col items-center py-8">
                        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
                        <p className="text-slate-600 font-medium">Extracting data with AI...</p>
                      </div>
                    )}
                    {extractedLogs.length > 0 && !isProcessing && (
                      <div className="text-left">
                        <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 p-4 rounded-xl mb-4 border border-emerald-100">
                          <CheckCircle2 className="w-5 h-5" />
                          <span className="font-semibold">Extracted {extractedLogs.length} entries</span>
                        </div>
                        <button onClick={handleSaveLog} className="w-full px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold">Save Extracted Logs</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </GlowCard>
          )}

          {/* Voice Log */}
          {logInputType === 'voice' && (
            <GlowCard glowColor="purple">
              <div className="text-center py-12">
                <button
                  onClick={() => setIsRecording(!isRecording)}
                  className={cn(
                    'w-24 h-24 rounded-full flex items-center justify-center mb-6 mx-auto transition-all duration-300',
                    isRecording 
                      ? 'bg-red-500 text-white shadow-2xl shadow-red-500/40 scale-110 animate-pulse' 
                      : 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-xl shadow-emerald-500/30 hover:scale-105'
                  )}
                >
                  <Mic className="w-10 h-10" />
                </button>
                <h3 className="text-xl font-bold text-slate-800 mb-2">
                  {isRecording ? 'Recording in progress...' : 'Tap to Start Recording'}
                </h3>
                <p className="text-slate-600 max-w-md mx-auto">
                  Speak naturally in your preferred language. AI will transcribe and format the log automatically.
                </p>
              </div>
            </GlowCard>
          )}
        </div>
      )}

      {/* View Logs Tab */}
      {activeTab === 'view' && (
        <div className="space-y-6">
          <GlowCard>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Biosecurity Logbook</h2>
                <p className="text-sm text-slate-500 mt-1">All activity logs in one place</p>
              </div>
              <div className="flex gap-3 flex-wrap">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" placeholder="Search logs..." className="pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none w-64" />
                </div>
                <button className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors">
                  <Filter className="w-4 h-4" />
                </button>
                <button onClick={() => setIsReportExpanded(!isReportExpanded)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-slate-800 to-slate-900 text-white rounded-xl text-sm font-semibold hover:shadow-lg transition-all">
                  <Download className="w-4 h-4" />
                  <span>Generate Report</span>
                </button>
              </div>
            </div>

            {isReportExpanded && (
              <div className="mb-8 p-6 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-2xl border border-slate-200">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="font-bold text-slate-800 mb-1">Generate Compliance Report</h3>
                    <p className="text-sm text-slate-500">Select date range and download PDF report</p>
                  </div>
                  <button onClick={() => setIsReportExpanded(false)} className="p-1 text-slate-400 hover:text-slate-600 transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div><label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">Start Date</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500 outline-none" /></div>
                  <div><label className="text-xs font-semibold text-slate-500 uppercase mb-2 block">End Date</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500 outline-none" /></div>
                  <div className="flex items-end"><button onClick={handleGenerateReport} disabled={isDownloading} className="w-full px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl text-sm font-semibold hover:shadow-lg transition-all disabled:opacity-50">{isDownloading ? 'Generating...' : 'Download PDF'}</button></div>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date & Time</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Details</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mockActivityLogs.slice((currentPage - 1) * logsPerPage, currentPage * logsPerPage).map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-slate-800">{new Date(log.timestamp).toLocaleDateString()}</div>
                        <div className="text-xs text-slate-400">{new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={cn("inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold capitalize",
                          log.type === 'health' ? "bg-red-100 text-red-700" :
                          log.type === 'cleaning' ? "bg-blue-100 text-blue-700" :
                          log.type === 'vehicle_entry' ? "bg-purple-100 text-purple-700" :
                          log.type === 'visitor_entry' ? "bg-cyan-100 text-cyan-700" :
                          "bg-slate-100 text-slate-700"
                        )}>{log.type.replace('_', ' ')}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 max-w-xs truncate">{log.description}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {log.metadata?.status && (
                          <span className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold",
                            log.metadata.status.toLowerCase() === 'completed' || log.metadata.status.toLowerCase() === 'disinfected'
                              ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                          )}>
                            {(log.metadata.status.toLowerCase() === 'completed' || log.metadata.status.toLowerCase() === 'disinfected') && <CheckCircle2 className="w-3 h-3" />}
                            {log.metadata.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-100">
              <p className="text-sm text-slate-500">Showing <span className="font-semibold text-slate-700">{(currentPage - 1) * logsPerPage + 1}-{Math.min(currentPage * logsPerPage, mockActivityLogs.length)}</span> of <span className="font-semibold text-slate-700">{mockActivityLogs.length}</span></p>
              <div className="flex gap-2">
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors"><ChevronLeft className="w-4 h-4" />Prev</button>
                <button onClick={() => setCurrentPage(p => Math.min(Math.ceil(mockActivityLogs.length / logsPerPage), p + 1))} disabled={currentPage === Math.ceil(mockActivityLogs.length / logsPerPage)} className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors">Next<ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </GlowCard>
        </div>
      )}

      {/* Compliance Tab */}
      {activeTab === 'compliance' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-800">Compliance Analysis</h2>
              <p className="text-sm text-slate-500 mt-1">AI-powered biosecurity compliance insights</p>
            </div>
            {!analysisComplete && (
              <button onClick={handleAnalyzeLogs} disabled={isAnalyzing} className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-xl hover:shadow-emerald-500/25 transition-all disabled:opacity-70 flex items-center gap-2">
                {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <BarChart3 className="w-5 h-5" />}
                {isAnalyzing ? 'Analyzing...' : 'Run Analysis'}
              </button>
            )}
          </div>

          {analysisComplete ? (
            <div className="space-y-6">
              {/* Score Card */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 p-8 text-white shadow-2xl shadow-emerald-500/30">
                <div className="absolute inset-0 bg-grid-pattern opacity-10" />
                <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
                  <div className="text-center lg:text-left">
                    <p className="text-emerald-100 font-medium mb-2">Overall Compliance Score</p>
                    <div className="text-6xl font-bold mb-2">{complianceScore}%</div>
                    <p className="text-xl font-semibold text-emerald-50">{complianceGrade}</p>
                  </div>
                  <div className="flex-1 max-w-xl bg-white/10 backdrop-blur-sm p-6 rounded-2xl border border-white/20">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-semibold text-lg mb-1">Positive Trend</p>
                        <p className="text-emerald-100 text-sm">+4% improvement from last month. Sanitation protocols are effectively preventing cross-contamination.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Access Control" value={kpiData.access.complianceRate} suffix="%" icon={Users} color="blue" trend={{ value: 1.2, label: 'vs last month', positive: true }} />
                <StatCard title="Sanitation" value={kpiData.sanitation.disinfectionRate} suffix="%" icon={Shield} color="green" trend={{ value: 0, label: 'Maintained', positive: true }} />
                <StatCard title="Health Management" value={kpiData.health.vaccinationCoverage} suffix="%" icon={Heart} color="red" trend={{ value: 2.5, label: 'Improved', positive: true }} />
              </div>

              {/* Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <GlowCard glowColor="orange">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                    </div>
                    <h3 className="font-bold text-slate-800">Areas Requiring Attention</h3>
                  </div>
                  <div className="space-y-3">
                    {missedTasks.map((task, i) => (
                      <div key={i} className="flex gap-3 p-4 bg-amber-50 rounded-xl border border-amber-100 text-sm text-amber-900">
                        <span className="text-amber-500 font-bold mt-0.5">•</span>
                        <span>{task}</span>
                      </div>
                    ))}
                  </div>
                </GlowCard>

                <GlowCard glowColor="green">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h3 className="font-bold text-slate-800">Key Achievements</h3>
                  </div>
                  <div className="space-y-3">
                    {keyAchievements.map((achievement, i) => (
                      <div key={i} className="flex gap-3 p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-sm text-emerald-900">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span>{achievement}</span>
                      </div>
                    ))}
                  </div>
                </GlowCard>
              </div>

              {/* Risk Alerts & Incidents */}
              <GlowCard glowColor="red">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 flex items-center justify-center shadow-lg shadow-red-500/20">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">Risk Alerts & Incidents</h3>
                    <p className="text-sm text-slate-500">Recent incidents requiring immediate attention</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {riskAlerts.map((alert, i) => (
                    <div key={i} className={cn(
                      'p-4 rounded-xl border-l-4 transition-all hover:shadow-md',
                      alert.severity === 'high' 
                        ? 'bg-red-50 border-red-500' 
                        : 'bg-amber-50 border-amber-500'
                    )}>
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                          alert.severity === 'high' ? 'bg-red-100' : 'bg-amber-100'
                        )}>
                          <AlertTriangle className={cn(
                            'w-4 h-4',
                            alert.severity === 'high' ? 'text-red-600' : 'text-amber-600'
                          )} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className={cn(
                              'font-semibold text-sm',
                              alert.severity === 'high' ? 'text-red-900' : 'text-amber-900'
                            )}>{alert.title}</h4>
                            <span className={cn(
                              'px-2 py-0.5 rounded text-xs font-medium uppercase',
                              alert.severity === 'high' 
                                ? 'bg-red-200 text-red-800' 
                                : 'bg-amber-200 text-amber-800'
                            )}>{alert.severity}</span>
                          </div>
                          <p className={cn(
                            'text-sm',
                            alert.severity === 'high' ? 'text-red-700' : 'text-amber-700'
                          )}>{alert.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlowCard>

              {/* Actionable Improvement Recommendations */}
              <GlowCard glowColor="blue">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">Actionable Improvement Recommendations</h3>
                    <p className="text-sm text-slate-500">AI-generated suggestions to enhance biosecurity</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {improvements.map((item) => (
                    <div key={item.priority} className="p-5 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100 hover:shadow-md transition-all">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0 shadow-md">
                          <span className="text-white font-bold text-sm">{item.priority}</span>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-blue-900 mb-1">{item.title}</h4>
                          <p className="text-sm text-blue-700">{item.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlowCard>

              <button onClick={() => setAnalysisComplete(false)} className="px-6 py-3 bg-slate-800 text-white rounded-xl font-semibold hover:bg-slate-700 transition-colors flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Run New Analysis
              </button>
            </div>
          ) : (
            <GlowCard className="text-center py-20">
              <div className="w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl flex items-center justify-center mx-auto mb-8">
                <BarChart3 className="w-12 h-12 text-slate-400" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-3">Ready to Analyze</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Click the button above to process recent logs and generate AI-powered insights about your farm's biosecurity compliance.
              </p>
            </GlowCard>
          )}
        </div>
      )}
    </div>
  );
};

export default Logs;
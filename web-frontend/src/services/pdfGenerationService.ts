import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// Extend jsPDF type to include autoTable
interface jsPDFWithAutoTable extends jsPDF {
  lastAutoTable: {
    finalY: number;
  };
}

interface ReportData {
  farmInfo: {
    name: string;
    registrationId: string;
    reportPeriod: string;
    farmerName: string;
    contact?: string;
  };
  complianceMetrics: {
    overallScore: number;
    visitorEntryCompliance: number;
    vehicleEntryCompliance: number;
    vaccinationCompliance: number;
    mortalityManagement: number;
    shedDisinfectionCompliance: number;
    footbathDisinfectionCompliance: number;
    waterDisinfectionCompliance: number;
    wasteDisposalCompliance: number;
  };
  activities: {
    visitor_entry: any[];
    vehicle_entry: any[];
    vaccination: any[];
    mortality: any[];
    footbath_disinfection: any[];
    shed_disinfection: any[];
    water_disinfection: any[];
    waste_disposal: any[];
    disease_report: any[];
    morbidity: any[];
    egg_production: any[];
    feed_check: any[];
    general_note: any[];
  };
}

class PDFGenerationService {
  private colors = {
    primary: [41, 128, 185] as [number, number, number],
    secondary: [142, 68, 173] as [number, number, number],
    success: [39, 174, 96] as [number, number, number],
    warning: [243, 156, 18] as [number, number, number],
    danger: [231, 76, 60] as [number, number, number],
    info: [52, 152, 219] as [number, number, number],
    dark: [52, 73, 94] as [number, number, number],
    light: [236, 240, 241] as [number, number, number],
  };

  /**
   * Generate compliance report PDF with dummy data
   */
  async generateComplianceReport(data: ReportData): Promise<Blob> {
    const doc = new jsPDF() as jsPDFWithAutoTable;
    let yPosition = 20;

    // Add header
    yPosition = this.addHeader(doc, yPosition);

    // Add farm information
    yPosition = this.addFarmInfo(doc, data.farmInfo, yPosition);

    // Add compliance metrics
    yPosition = this.addComplianceMetrics(doc, data.complianceMetrics, yPosition);

    // Add activity tables
    yPosition = this.addActivityTables(doc, data.activities, yPosition);

    // Add footer
    this.addFooter(doc);

    // Convert to blob
    return doc.output('blob');
  }

  private addHeader(doc: jsPDF, yPosition: number): number {
    // Title
    doc.setFillColor(...this.colors.primary);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('Farm Biosecurity Compliance Report', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Comprehensive Activity Log & Compliance Analysis', 105, 30, { align: 'center' });
    
    return 50;
  }

  private addFarmInfo(doc: jsPDF, farmInfo: ReportData['farmInfo'], yPosition: number): number {
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Farm Information', 15, yPosition);
    
    yPosition += 10;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    const infoLines = [
      `Farm Name: ${farmInfo.name}`,
      `Registration ID: ${farmInfo.registrationId}`,
      `Farmer: ${farmInfo.farmerName}`,
      `Contact: ${farmInfo.contact || 'N/A'}`,
      `Report Period: ${farmInfo.reportPeriod}`,
      `Generated: ${new Date().toLocaleString()}`,
    ];
    
    infoLines.forEach((line) => {
      doc.text(line, 15, yPosition);
      yPosition += 6;
    });
    
    return yPosition + 10;
  }

  private addComplianceMetrics(doc: jsPDFWithAutoTable, metrics: ReportData['complianceMetrics'], yPosition: number): number {
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Compliance Metrics', 15, yPosition);
    
    yPosition += 5;

    const metricsData = [
      ['Overall Compliance Score', `${metrics.overallScore}%`, this.getGrade(metrics.overallScore)],
      ['Visitor Entry Compliance', `${metrics.visitorEntryCompliance}%`, this.getGrade(metrics.visitorEntryCompliance)],
      ['Vehicle Entry Compliance', `${metrics.vehicleEntryCompliance}%`, this.getGrade(metrics.vehicleEntryCompliance)],
      ['Vaccination Compliance', `${metrics.vaccinationCompliance}%`, this.getGrade(metrics.vaccinationCompliance)],
      ['Mortality Management', `${metrics.mortalityManagement}%`, this.getGrade(metrics.mortalityManagement)],
      ['Shed Disinfection', `${metrics.shedDisinfectionCompliance}%`, this.getGrade(metrics.shedDisinfectionCompliance)],
      ['Footbath Disinfection', `${metrics.footbathDisinfectionCompliance}%`, this.getGrade(metrics.footbathDisinfectionCompliance)],
      ['Water Disinfection', `${metrics.waterDisinfectionCompliance}%`, this.getGrade(metrics.waterDisinfectionCompliance)],
      ['Waste Disposal', `${metrics.wasteDisposalCompliance}%`, this.getGrade(metrics.wasteDisposalCompliance)],
    ];

    autoTable(doc, {
      startY: yPosition,
      head: [['Metric', 'Score', 'Grade']],
      body: metricsData,
      theme: 'grid',
      headStyles: {
        fillColor: this.colors.primary,
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 9,
        cellPadding: 5,
      },
      alternateRowStyles: {
        fillColor: this.colors.light,
      },
    });

    return doc.lastAutoTable.finalY + 15;
  }

  private addActivityTables(doc: jsPDFWithAutoTable, activities: ReportData['activities'], yPosition: number): number {
    // Visitor Entry
    if (activities.visitor_entry.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Visitor Entry Logs', activities.visitor_entry, [
        { header: 'Date', dataKey: 'entry_date' },
        { header: 'Visitor', dataKey: 'visitor_name' },
        { header: 'Purpose', dataKey: 'purpose' },
        { header: 'PPE', dataKey: 'ppe_used' },
        { header: 'Footbath', dataKey: 'footbath_used' },
      ], yPosition);
    }

    // Vehicle Entry
    if (activities.vehicle_entry.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Vehicle Entry Logs', activities.vehicle_entry, [
        { header: 'Date', dataKey: 'entry_date' },
        { header: 'Vehicle No.', dataKey: 'vehicle_number' },
        { header: 'Purpose', dataKey: 'purpose' },
        { header: 'Disinfected', dataKey: 'vehicle_disinfected' },
      ], yPosition);
    }

    // Vaccination
    if (activities.vaccination.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Vaccination Records', activities.vaccination, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Time', dataKey: 'time' },
        { header: 'Vaccine', dataKey: 'vaccination_name' },
        { header: 'Location', dataKey: 'location' },
      ], yPosition);
    }

    // Mortality
    if (activities.mortality.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Mortality Records', activities.mortality, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Count', dataKey: 'count' },
        { header: 'Disposal', dataKey: 'disposal_method' },
        { header: 'Rate %', dataKey: 'mortality_percent' },
      ], yPosition);
    }

    // Disinfection Records
    if (activities.footbath_disinfection.length > 0 || activities.shed_disinfection.length > 0 || activities.water_disinfection.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      const disinfectionRecords = [
        ...activities.footbath_disinfection.map((r: any) => ({ ...r, type: 'Footbath' })),
        ...activities.shed_disinfection.map((r: any) => ({ ...r, type: 'Shed' })),
        ...activities.water_disinfection.map((r: any) => ({ ...r, type: 'Water' })),
      ];
      yPosition = this.addActivitySection(doc, 'Disinfection Records', disinfectionRecords, [
        { header: 'Type', dataKey: 'type' },
        { header: 'Date', dataKey: 'date' },
        { header: 'Time', dataKey: 'time' },
        { header: 'Location', dataKey: 'location' },
        { header: 'Status', dataKey: 'status' },
      ], yPosition);
    }

    // Waste Disposal
    if (activities.waste_disposal.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Waste Disposal Records', activities.waste_disposal, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Type', dataKey: 'waste_type' },
        { header: 'Location', dataKey: 'location' },
        { header: 'Method', dataKey: 'disposal_method' },
      ], yPosition);
    }

    // Disease Reports
    if (activities.disease_report.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Disease Reports', activities.disease_report, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Disease', dataKey: 'disease_name' },
        { header: 'Location', dataKey: 'location' },
        { header: 'Description', dataKey: 'description' },
      ], yPosition);
    }

    // Morbidity Records
    if (activities.morbidity.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Morbidity Records', activities.morbidity, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Symptoms', dataKey: 'symptoms' },
      ], yPosition);
    }

    // Egg Production
    if (activities.egg_production.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Egg Production Records', activities.egg_production, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Status', dataKey: 'count_status' },
        { header: 'Defects', dataKey: 'defect_noticed' },
      ], yPosition);
    }

    // Feed Check
    if (activities.feed_check.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Feed Check Records', activities.feed_check, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Time', dataKey: 'time' },
        { header: 'Location', dataKey: 'location' },
        { header: 'Feed %', dataKey: 'percentage' },
      ], yPosition);
    }

    return yPosition;
  }

  private addActivitySection(
    doc: jsPDFWithAutoTable,
    title: string,
    data: any[],
    columns: { header: string; dataKey: string }[],
    yPosition: number
  ): number {
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 15, yPosition);
    
    yPosition += 5;

    autoTable(doc, {
      startY: yPosition,
      head: [columns.map(col => col.header)],
      body: data.map(row => columns.map(col => String(row[col.dataKey] || 'N/A'))),
      theme: 'striped',
      headStyles: {
        fillColor: this.colors.secondary,
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        cellPadding: 4,
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245],
      },
    });

    return doc.lastAutoTable.finalY + 15;
  }

  private checkPageBreak(doc: jsPDF, yPosition: number, requiredSpace: number): number {
    if (yPosition + requiredSpace > 280) {
      doc.addPage();
      return 20;
    }
    return yPosition;
  }

  private addFooter(doc: jsPDF): void {
    const pageCount = doc.getNumberOfPages();
    
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(
        `Page ${i} of ${pageCount}`,
        105,
        290,
        { align: 'center' }
      );
      doc.text(
        'Generated by Farm Biosecurity Management System',
        105,
        285,
        { align: 'center' }
      );
    }
  }

  private getGrade(score: number): string {
    if (score >= 95) return 'A+ (Excellent)';
    if (score >= 90) return 'A (Excellent)';
    if (score >= 85) return 'A- (Very Good)';
    if (score >= 80) return 'B+ (Good)';
    if (score >= 75) return 'B (Good)';
    if (score >= 70) return 'B- (Satisfactory)';
    if (score >= 65) return 'C+ (Fair)';
    if (score >= 60) return 'C (Fair)';
    return 'D (Needs Improvement)';
  }

  /**
   * Generate dummy compliance data for testing
   */
  generateDummyData(startDate: string, endDate: string): ReportData {
    const dummyData: ReportData = {
      farmInfo: {
        name: 'Green Valley Poultry & Livestock Farm',
        registrationId: 'FARM-2024-001',
        reportPeriod: `${startDate} to ${endDate}`,
        farmerName: 'Rajesh Kumar Sharma',
        contact: '+91-9876543210',
      },
      complianceMetrics: {
        overallScore: 92,
        visitorEntryCompliance: 98,
        vehicleEntryCompliance: 95,
        vaccinationCompliance: 100,
        mortalityManagement: 88,
        shedDisinfectionCompliance: 94,
        footbathDisinfectionCompliance: 96,
        waterDisinfectionCompliance: 91,
        wasteDisposalCompliance: 89,
      },
      activities: {
        visitor_entry: [
          { entry_date: '2024-11-15', visitor_name: 'Dr. Amit Verma', purpose: 'Veterinary Inspection', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-11-18', visitor_name: 'Ramesh Gupta', purpose: 'Feed Delivery', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-11-20', visitor_name: 'Priya Singh', purpose: 'Government Inspector', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-11-22', visitor_name: 'Suresh Patel', purpose: 'Equipment Maintenance', ppe_used: 'Yes', footbath_used: 'No' },
          { entry_date: '2024-11-25', visitor_name: 'Dr. Kavita Reddy', purpose: 'Health Checkup', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-11-28', visitor_name: 'Anil Kumar', purpose: 'Vaccine Delivery', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-12-01', visitor_name: 'Meena Devi', purpose: 'Training Session', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-12-03', visitor_name: 'Vijay Sharma', purpose: 'Audit Visit', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-12-05', visitor_name: 'Dr. Rohit Mehta', purpose: 'Emergency Consultation', ppe_used: 'Yes', footbath_used: 'Yes' },
          { entry_date: '2024-12-06', visitor_name: 'Lakshmi Iyer', purpose: 'Quality Check', ppe_used: 'Yes', footbath_used: 'Yes' },
        ],
        vehicle_entry: [
          { entry_date: '2024-11-16', vehicle_number: 'MH-12-AB-1234', purpose: 'Feed Delivery', vehicle_disinfected: 'Yes' },
          { entry_date: '2024-11-19', vehicle_number: 'GJ-05-CD-5678', purpose: 'Medicine Transport', vehicle_disinfected: 'Yes' },
          { entry_date: '2024-11-23', vehicle_number: 'RJ-14-EF-9012', purpose: 'Equipment Delivery', vehicle_disinfected: 'No' },
          { entry_date: '2024-11-26', vehicle_number: 'UP-32-GH-3456', purpose: 'Waste Removal', vehicle_disinfected: 'Yes' },
          { entry_date: '2024-11-29', vehicle_number: 'KA-01-IJ-7890', purpose: 'Feed Delivery', vehicle_disinfected: 'Yes' },
          { entry_date: '2024-12-02', vehicle_number: 'TN-09-KL-2345', purpose: 'Veterinary Supplies', vehicle_disinfected: 'Yes' },
          { entry_date: '2024-12-04', vehicle_number: 'MH-12-MN-6789', purpose: 'Feed Delivery', vehicle_disinfected: 'Yes' },
        ],
        vaccination: [
          { date: '2024-11-17', time: '09:00', vaccination_name: 'Newcastle Disease (ND)', location: 'Poultry Shed 1' },
          { date: '2024-11-17', time: '10:30', vaccination_name: 'Newcastle Disease (ND)', location: 'Poultry Shed 2' },
          { date: '2024-11-24', time: '09:00', vaccination_name: 'Infectious Bursal Disease (IBD)', location: 'Poultry Shed 1' },
          { date: '2024-11-24', time: '11:00', vaccination_name: 'Infectious Bursal Disease (IBD)', location: 'Poultry Shed 2' },
          { date: '2024-12-01', time: '09:30', vaccination_name: 'Fowl Pox', location: 'Poultry Shed 1' },
          { date: '2024-12-01', time: '11:30', vaccination_name: 'Fowl Pox', location: 'Poultry Shed 2' },
          { date: '2024-12-05', time: '10:00', vaccination_name: 'Classical Swine Fever', location: 'Pig Pen 1' },
        ],
        mortality: [
          { date: '2024-11-16', count: 3, disposal_method: 'Deep Burial', mortality_percent: 0.3 },
          { date: '2024-11-20', count: 5, disposal_method: 'Deep Burial', mortality_percent: 0.5 },
          { date: '2024-11-25', count: 2, disposal_method: 'Incineration', mortality_percent: 0.2 },
          { date: '2024-11-28', count: 4, disposal_method: 'Deep Burial', mortality_percent: 0.4 },
          { date: '2024-12-02', count: 1, disposal_method: 'Deep Burial', mortality_percent: 0.1 },
          { date: '2024-12-04', count: 3, disposal_method: 'Incineration', mortality_percent: 0.3 },
        ],
        footbath_disinfection: [
          { date: '2024-11-15', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-16', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-17', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-18', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-19', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-20', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-21', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-22', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-23', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-24', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-25', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-26', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-27', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-28', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-29', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-11-30', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-12-01', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-12-02', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-12-03', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-12-04', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-12-05', time: '07:00', location: 'Main Entrance', status: 'Completed' },
          { date: '2024-12-06', time: '07:00', location: 'Main Entrance', status: 'Completed' },
        ],
        shed_disinfection: [
          { date: '2024-11-15', time: '06:00', location: 'Poultry Shed 1', status: 'Completed' },
          { date: '2024-11-18', time: '06:00', location: 'Poultry Shed 2', status: 'Completed' },
          { date: '2024-11-21', time: '06:00', location: 'Pig Pen 1', status: 'Completed' },
          { date: '2024-11-24', time: '06:00', location: 'Pig Pen 2', status: 'Completed' },
          { date: '2024-11-27', time: '06:00', location: 'Poultry Shed 1', status: 'Completed' },
          { date: '2024-11-30', time: '06:00', location: 'Poultry Shed 2', status: 'Completed' },
          { date: '2024-12-03', time: '06:00', location: 'Pig Pen 1', status: 'Completed' },
          { date: '2024-12-06', time: '06:00', location: 'Pig Pen 2', status: 'Completed' },
        ],
        water_disinfection: [
          { date: '2024-11-15', time: '08:00', location: 'Water Tank 1', status: 'Completed' },
          { date: '2024-11-17', time: '08:00', location: 'Water Tank 2', status: 'Completed' },
          { date: '2024-11-19', time: '08:00', location: 'Water Tank 1', status: 'Completed' },
          { date: '2024-11-21', time: '08:00', location: 'Water Tank 2', status: 'Completed' },
          { date: '2024-11-23', time: '08:00', location: 'Water Tank 1', status: 'Completed' },
          { date: '2024-11-25', time: '08:00', location: 'Water Tank 2', status: 'Completed' },
          { date: '2024-11-27', time: '08:00', location: 'Water Tank 1', status: 'Completed' },
          { date: '2024-11-29', time: '08:00', location: 'Water Tank 2', status: 'Completed' },
          { date: '2024-12-01', time: '08:00', location: 'Water Tank 1', status: 'Completed' },
          { date: '2024-12-03', time: '08:00', location: 'Water Tank 2', status: 'Completed' },
          { date: '2024-12-05', time: '08:00', location: 'Water Tank 1', status: 'Completed' },
        ],
        waste_disposal: [
          { date: '2024-11-16', waste_type: 'Litter', location: 'Poultry Shed 1', disposal_method: 'Compost Pit' },
          { date: '2024-11-19', waste_type: 'Manure', location: 'Pig Pen 1', disposal_method: 'Compost Pit' },
          { date: '2024-11-22', waste_type: 'Feed Waste', location: 'Poultry Shed 2', disposal_method: 'Deep Burial' },
          { date: '2024-11-25', waste_type: 'Plastic', location: 'Main Area', disposal_method: 'Vendor Pickup' },
          { date: '2024-11-28', waste_type: 'Litter', location: 'Poultry Shed 1', disposal_method: 'Compost Pit' },
          { date: '2024-12-01', waste_type: 'Manure', location: 'Pig Pen 2', disposal_method: 'Compost Pit' },
          { date: '2024-12-04', waste_type: 'Feed Waste', location: 'Poultry Shed 2', disposal_method: 'Deep Burial' },
        ],
        disease_report: [],
        morbidity: [],
        egg_production: [],
        feed_check: [],
        general_note: [],
      },
    };

    return dummyData;
  }
}

export default new PDFGenerationService();

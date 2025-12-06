import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// Extend jsPDF type to include autoTable
interface jsPDFWithAutoTable extends jsPDF {
  lastAutoTable: {
    finalY: number;
  };
}

interface Activity {
  _id: string;
  farmer_id: string;
  activity_type: string;
  value: string;
  impact_score: number;
  weight: number;
  description: string;
  confidence: number;
  entryDate: string;
  entryTime: string;
  activity_json: any;
  meta: {
    location: string;
    quantity: number;
  };
}

interface FarmInfo {
  name: string;
  registrationId: string;
  reportPeriod: string;
  farmerName: string;
  contact?: string;
}

interface ReportData {
  farmInfo: FarmInfo;
  complianceMetrics: {
    overallScore: number;
    [key: string]: number;
  };
  activities: {
    [key: string]: Activity[];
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
   * Generate compliance report PDF with real data
   */
  async generateComplianceReport(data: ReportData): Promise<Blob> {
    const doc = new jsPDF() as jsPDFWithAutoTable;
    let yPosition = 20;

    // Add header
    yPosition = this.addHeader(doc, yPosition);

    // Add farm information
    yPosition = this.addFarmInfo(doc, data.farmInfo, yPosition);

    // Add overall compliance score
    yPosition = this.addOverallComplianceScore(doc, data.complianceMetrics.overallScore, yPosition);

    // Add compliance metrics with charts
    yPosition = this.addComplianceMetrics(doc, data.complianceMetrics, yPosition);

    // Add activity compliance chart
    yPosition = this.addActivityComplianceChart(doc, data.activities, yPosition);

    // Add impact score analysis
    yPosition = this.addImpactScoreAnalysis(doc, data.activities, yPosition);

    // Add activity tables
    yPosition = this.addActivityTables(doc, data.activities, yPosition);

    // Add attestation and declaration
    this.addAttestation(doc, data.farmInfo);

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

  private addOverallComplianceScore(doc: jsPDF, score: number, yPosition: number): number {
    // Create a prominent box for overall score
    const boxY = yPosition;
    const boxHeight = 35;
    
    // Background box with gradient effect
    const scoreColor = this.getScoreColor(score);
    doc.setFillColor(...scoreColor);
    doc.roundedRect(15, boxY, 180, boxHeight, 3, 3, 'F');
    
    // Score text
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(32);
    doc.setFont('helvetica', 'bold');
    doc.text(`${score}%`, 105, boxY + 15, { align: 'center' });
    
    // Label
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Overall Compliance Score', 105, boxY + 25, { align: 'center' });
    
    // Grade
    doc.setFontSize(10);
    doc.text(`Grade: ${this.getGrade(score)}`, 105, boxY + 32, { align: 'center' });
    
    return boxY + boxHeight + 15;
  }

  private addFarmInfo(doc: jsPDF, farmInfo: FarmInfo, yPosition: number): number {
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

    const metricsData = Object.entries(metrics)
      .filter(([key]) => key !== 'overallScore')
      .map(([key, value]) => [
        this.formatMetricName(key),
        `${value}%`,
        this.getGrade(value)
      ]);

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

    yPosition = doc.lastAutoTable.finalY + 15;

    // Check if we need a page break for the chart
    if (yPosition > 200) {
      doc.addPage();
      yPosition = 20;
    }

    // Add compliance score chart with better spacing
    const chartData = Object.entries(metrics)
      .filter(([key]) => key !== 'overallScore')
      .map(([key, value]) => ({
        label: this.formatMetricName(key),
        value,
        color: this.getScoreColor(value)
      }));

    if (chartData.length > 0) {
      yPosition = this.addBarChart(
        doc,
        chartData,
        'Compliance Scores by Category',
        yPosition,
        170
      );
    }

    return yPosition + 10;
  }

  private addActivityComplianceChart(doc: jsPDF, activities: ReportData['activities'], yPosition: number): number {
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Activity Compliance Analysis', 15, yPosition);
    
    yPosition += 10;

    // Calculate compliance rates for each activity type
    const activityTypes = Object.keys(activities);
    const complianceData = activityTypes
      .map(type => {
        const typeActivities = activities[type];
        if (!typeActivities || typeActivities.length === 0) return null;

        // Calculate average compliance based on activity-specific logic
        let complianceRate = 0;
        switch (type) {
          case 'visitor_entry':
            complianceRate = this.calculateVisitorEntryCompliance(typeActivities);
            break;
          case 'vehicle_entry':
            complianceRate = this.calculateVehicleEntryCompliance(typeActivities);
            break;
          case 'vaccination':
            complianceRate = this.calculateVaccinationCompliance(typeActivities);
            break;
          case 'mortality':
            complianceRate = this.calculateMortalityCompliance(typeActivities);
            break;
          case 'footbath_disinfection':
          case 'shed_disinfection':
          case 'water_disinfection':
            complianceRate = this.calculateDisinfectionCompliance(typeActivities);
            break;
          default:
            complianceRate = this.calculateGeneralCompliance(typeActivities);
        }

        return {
          type: this.formatActivityName(type),
          count: typeActivities.length,
          compliance: Math.round(complianceRate),
          avgImpact: this.calculateAverageImpact(typeActivities),
          trend: this.getTrend(typeActivities)
        };
      })
      .filter(item => item !== null && item.compliance > 0) as Array<{
        type: string;
        count: number;
        compliance: number;
        avgImpact: number;
        trend: string;
      }>;

    if (complianceData.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(128, 128, 128);
      doc.text('No compliance data available for activities', 15, yPosition);
      return yPosition + 20;
    }

    // Create table for activity compliance
    const complianceTableData = complianceData.map(item => [
      item.type,
      item.count.toString(),
      `${item.compliance}%`,
      item.avgImpact.toFixed(1),
      item.trend
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['Activity Type', 'Records', 'Compliance', 'Avg Impact', 'Trend']],
      body: complianceTableData,
      theme: 'grid',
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

    yPosition = doc.lastAutoTable.finalY + 15;

    // Add horizontal bar chart for activity compliance
    const chartData = complianceData.map(item => ({
      label: item.type,
      value: item.compliance,
      color: this.getScoreColor(item.compliance)
    }));

    // Check if we need a page break for the chart
    const estimatedChartHeight = chartData.length * 15 + 30;
    if (yPosition + estimatedChartHeight > 270) {
      doc.addPage();
      yPosition = 20;
    }

    yPosition = this.addHorizontalBarChart(
      doc,
      chartData,
      'Activity Compliance Rates',
      yPosition,
      160
    );

    return yPosition + 15;
  }

  private addImpactScoreAnalysis(doc: jsPDF, activities: ReportData['activities'], yPosition: number): number {
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Impact Score Analysis', 15, yPosition);
    
    yPosition += 10;

    // Calculate impact score distribution
    const allActivities = Object.values(activities).flat();
    if (allActivities.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(128, 128, 128);
      doc.text('No activity data available for impact analysis', 15, yPosition);
      return yPosition + 20;
    }

    const impactScores = allActivities.map(a => a.impact_score);
    
    const impactStats = {
      average: this.calculateAverage(impactScores),
      min: Math.min(...impactScores),
      max: Math.max(...impactScores),
      highRiskCount: impactScores.filter(score => score >= 4).length,
      mediumRiskCount: impactScores.filter(score => score === 3).length,
      lowRiskCount: impactScores.filter(score => score <= 2).length
    };

    // Create impact score table
    const impactTableData = [
      ['Average Impact Score', impactStats.average.toFixed(1)],
      ['High Risk Activities (4-5)', impactStats.highRiskCount.toString()],
      ['Medium Risk Activities (3)', impactStats.mediumRiskCount.toString()],
      ['Low Risk Activities (1-2)', impactStats.lowRiskCount.toString()],
      ['Total Activities', allActivities.length.toString()]
    ];

    autoTable(doc, {
      startY: yPosition,
      head: [['Metric', 'Value']],
      body: impactTableData,
      theme: 'grid',
      headStyles: {
        fillColor: this.colors.warning,
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 9,
        cellPadding: 5,
      },
      alternateRowStyles: {
        fillColor: [255, 249, 242],
      },
    });

    yPosition = doc.lastAutoTable.finalY + 15;

    // Add pie chart for impact score distribution
    const pieData = [
      {
        label: 'High Risk',
        value: impactStats.highRiskCount,
        color: this.colors.danger
      },
      {
        label: 'Medium Risk',
        value: impactStats.mediumRiskCount,
        color: this.colors.warning
      },
      {
        label: 'Low Risk',
        value: impactStats.lowRiskCount,
        color: this.colors.success
      }
    ].filter(item => item.value > 0);

    if (pieData.length > 0) {
      yPosition = this.addPieChart(
        doc,
        pieData,
        'Impact Score Distribution',
        yPosition,
        100
      );
    }

    return yPosition + 15;
  }

  private addActivityTimelineChart(doc: jsPDF, activities: ReportData['activities'], yPosition: number): number {
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Activity Timeline & Frequency', 15, yPosition);
    
    yPosition += 10;

    // Group activities by date with proper date handling
    const allActivities = Object.values(activities).flat();
    const activitiesByDate: { [date: string]: number } = {};
    
    allActivities.forEach(activity => {
      try {
        const date = this.parseActivityDate(activity);
        if (date) {
          const dateStr = date.toISOString().split('T')[0];
          activitiesByDate[dateStr] = (activitiesByDate[dateStr] || 0) + 1;
        }
      } catch (error) {
        console.warn('Invalid date in activity:', activity.entryDate);
      }
    });

    // Sort dates and prepare data for chart
    const sortedDates = Object.keys(activitiesByDate).sort();
    if (sortedDates.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(128, 128, 128);
      doc.text('No timeline data available', 15, yPosition);
      return yPosition + 20;
    }

    const timelineData = sortedDates.map(date => {
      const dateObj = new Date(date);
      return {
        label: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: activitiesByDate[date]
      };
    });

    if (timelineData.length > 0) {
      yPosition = this.addLineChart(
        doc,
        timelineData,
        'Daily Activity Count',
        yPosition,
        160
      );
    }

    return yPosition + 15;
  }

  private addActivityTables(doc: jsPDFWithAutoTable, activities: ReportData['activities'], yPosition: number): number {
    // Add section header
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Detailed Activity Records', 15, yPosition);
    
    yPosition += 15;

    // Visitor Entry
    if (activities.visitor_entry && activities.visitor_entry.length > 0) {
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
    if (activities.vehicle_entry && activities.vehicle_entry.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Vehicle Entry Logs', activities.vehicle_entry, [
        { header: 'Date', dataKey: 'entry_date' },
        { header: 'Vehicle No.', dataKey: 'vehicle_number' },
        { header: 'Purpose', dataKey: 'purpose' },
        { header: 'Disinfected', dataKey: 'vehicle_disinfected' },
      ], yPosition);
    }

    // Vaccination
    if (activities.vaccination && activities.vaccination.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Vaccination Records', activities.vaccination, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Time', dataKey: 'time' },
        { header: 'Vaccine', dataKey: 'vaccination_name' },
        { header: 'Location', dataKey: 'location' },
      ], yPosition);
    }

    // Mortality
    if (activities.mortality && activities.mortality.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Mortality Records', activities.mortality, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Count', dataKey: 'count' },
        { header: 'Disposal', dataKey: 'disposal_method' },
        { header: 'Rate %', dataKey: 'mortality_percent' },
      ], yPosition);
    }

    // Disease Reports
    if (activities.disease_report && activities.disease_report.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Disease Reports', activities.disease_report, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Disease', dataKey: 'disease_name' },
        { header: 'Location', dataKey: 'location' },
      ], yPosition);
    }

    // Morbidity Records
    if (activities.morbidity && activities.morbidity.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Morbidity Records', activities.morbidity, [
        { header: 'Date', dataKey: 'date' },
        { header: 'Symptoms', dataKey: 'symptoms' },
      ], yPosition);
    }

    // Disinfection Records
    const disinfectionActivities = [
      ...(activities.footbath_disinfection || []).map(a => ({ ...a, type: 'Footbath' })),
      ...(activities.shed_disinfection || []).map(a => ({ ...a, type: 'Shed' })),
      ...(activities.water_disinfection || []).map(a => ({ ...a, type: 'Water' }))
    ];
    
    if (disinfectionActivities.length > 0) {
      yPosition = this.checkPageBreak(doc, yPosition, 60);
      yPosition = this.addActivitySection(doc, 'Disinfection Records', disinfectionActivities, [
        { header: 'Type', dataKey: 'type' },
        { header: 'Date', dataKey: 'date' },
        { header: 'Time', dataKey: 'time' },
        { header: 'Location', dataKey: 'location' },
        { header: 'Status', dataKey: 'status' },
      ], yPosition);
    }

    return yPosition;
  }

  // Chart Drawing Methods
  private addBarChart(doc: jsPDF, data: Array<{label: string, value: number, color: number[]}>, title: string, yPosition: number, width: number): number {
    if (data.length === 0) return yPosition;

    const chartX = 20;
    const chartY = yPosition + 10;
    const chartWidth = width;
    const chartHeight = 70;
    const barWidth = Math.min(18, (chartWidth - 20) / data.length - 8);
    const maxValue = 100; // Fixed scale for better comparison
    
    // Draw title
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX, chartY - 5);
    
    // Draw light background
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(chartX, chartY, chartWidth, chartHeight, 2, 2, 'F');
    
    // Draw horizontal grid lines
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    for (let i = 0; i <= 4; i++) {
      const y = chartY + (chartHeight * i / 4);
      doc.line(chartX, y, chartX + chartWidth, y);
      // Draw scale labels
      doc.setFontSize(7);
      doc.setTextColor(120, 120, 120);
      doc.text(`${100 - (i * 25)}%`, chartX - 8, y + 2);
    }
    
    // Draw bars with shadow effect
    data.forEach((item, index) => {
      const barHeight = (item.value / maxValue) * (chartHeight - 15);
      const barX = chartX + 15 + index * (barWidth + 8);
      const barY = chartY + chartHeight - barHeight - 8;
      
      // Draw shadow
      doc.setFillColor(200, 200, 200);
      doc.roundedRect(barX + 1, barY + 1, barWidth, barHeight, 1, 1, 'F');
      
      // Draw bar
      doc.setFillColor(...item.color);
      doc.roundedRect(barX, barY, barWidth, barHeight, 1, 1, 'F');
      
      // Draw value on top
      doc.setTextColor(...this.colors.dark);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`${item.value}%`, barX + barWidth / 2, barY - 2, { align: 'center' });
    });
    
    // Draw labels below chart
    yPosition = chartY + chartHeight + 5;
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    data.forEach((item, index) => {
      const barX = chartX + 15 + index * (barWidth + 8);
      const label = item.label.length > 12 ? item.label.substring(0, 11) + '...' : item.label;
      doc.text(label, barX + barWidth / 2, yPosition, { align: 'center', maxWidth: barWidth + 6 });
    });
    
    return yPosition + 12;
  }

  private addHorizontalBarChart(doc: jsPDF, data: Array<{label: string, value: number, color: number[]}>, title: string, yPosition: number, width: number): number {
    if (data.length === 0) return yPosition;

    const chartX = 20;
    const chartY = yPosition + 10;
    const labelWidth = 55;
    const chartWidth = width - labelWidth;
    const barHeight = 9;
    const spacing = 15;
    const maxValue = 100; // Fixed scale
    const totalHeight = data.length * spacing + 10;
    
    // Draw background with border
    doc.setFillColor(250, 251, 252);
    doc.setDrawColor(200, 210, 220);
    doc.setLineWidth(0.8);
    doc.roundedRect(chartX - 5, chartY - 10, width + 10, totalHeight, 3, 3, 'FD');
    
    // Draw title with background
    doc.setFillColor(240, 245, 248);
    doc.roundedRect(chartX - 2, chartY - 8, width + 4, 10, 2, 2, 'F');
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX + 2, chartY - 2);
    
    // Draw bars
    data.forEach((item, index) => {
      const barY = chartY + 5 + index * spacing;
      const barLength = Math.max(8, (item.value / maxValue) * chartWidth);
      const barX = chartX + labelWidth;
      
      // Draw light background track
      doc.setFillColor(235, 240, 245);
      doc.setDrawColor(220, 225, 230);
      doc.setLineWidth(0.3);
      doc.roundedRect(barX, barY, chartWidth, barHeight, 2, 2, 'FD');
      
      // Draw actual bar with lighter shade
      if (barLength > 0) {
        // Get lighter version of the color
        const lighterColor = this.getLighterColor(item.color);
        
        // Draw bar with gradient effect (simulate with lighter shade)
        doc.setFillColor(...lighterColor);
        doc.roundedRect(barX, barY, barLength, barHeight, 2, 2, 'F');
        
        // Add subtle border to bar
        doc.setDrawColor(...item.color);
        doc.setLineWidth(0.5);
        doc.roundedRect(barX, barY, barLength, barHeight, 2, 2, 'D');
      }
      
      // Draw label
      doc.setTextColor(...this.colors.dark);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      const label = item.label.length > 22 ? item.label.substring(0, 20) + '..' : item.label;
      doc.text(label, chartX, barY + 6.5);
      
      // Draw value with background
      doc.setFont('helvetica', 'bold');
      const valueText = `${item.value}%`;
      const valueWidth = doc.getTextWidth(valueText);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(barX + chartWidth + 2, barY + 1, valueWidth + 4, 8, 1, 1, 'F');
      doc.setTextColor(...item.color);
      doc.text(valueText, barX + chartWidth + 4, barY + 6.5);
    });
    
    return chartY + totalHeight + 5;
  }

  private getLighterColor(color: number[]): [number, number, number] {
    // Make color 40% lighter for softer appearance
    return [
      Math.min(255, color[0] + (255 - color[0]) * 0.4),
      Math.min(255, color[1] + (255 - color[1]) * 0.4),
      Math.min(255, color[2] + (255 - color[2]) * 0.4)
    ];
  }

  private addPieChart(doc: jsPDF, data: Array<{label: string, value: number, color: number[]}>, title: string, yPosition: number, diameter: number): number {
    if (data.length === 0) return yPosition;

    const chartX = 105; // Center of page
    const chartY = yPosition;
    const radius = diameter / 2;
    const total = data.reduce((sum, item) => sum + item.value, 0);
    
    // Draw title
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX, chartY - 5, { align: 'center' });
    
    // Draw pie chart
    doc.setFillColor(200, 200, 200); // Grey background for empty circle
    doc.circle(chartX, chartY + radius + 10, radius, 'F');
    
    let startAngle = 0;
    data.forEach((item, index) => {
      const sliceAngle = (item.value / total) * 360;
      
      // Draw legend
      const legendX = chartX + radius + 15;
      const legendY = chartY + 10 + index * 15;
      
      doc.setFillColor(...item.color);
      doc.rect(legendX, legendY, 8, 8, 'F');
      
      doc.setTextColor(...this.colors.dark);
      doc.setFontSize(8);
      doc.text(`${item.label}: ${item.value} (${Math.round((item.value / total) * 100)}%)`, 
        legendX + 12, legendY + 6);
    });
    
    return chartY + diameter + 30;
  }

  private addLineChart(doc: jsPDF, data: Array<{label: string, value: number}>, title: string, yPosition: number, width: number): number {
    if (data.length < 2) return yPosition;

    const chartX = 25;
    const chartY = yPosition;
    const chartWidth = width;
    const chartHeight = 60;
    const maxValue = Math.max(...data.map(d => d.value));
    const pointSpacing = chartWidth / (data.length - 1);
    
    // Draw chart border
    doc.setDrawColor(...this.colors.dark);
    doc.setLineWidth(0.5);
    doc.rect(chartX, chartY, chartWidth, chartHeight);
    
    // Draw title
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX + chartWidth / 2, chartY - 5, { align: 'center' });
    
    // Draw line
    doc.setDrawColor(...this.colors.primary);
    doc.setLineWidth(1);
    
    const points: [number, number][] = [];
    
    data.forEach((item, index) => {
      const x = chartX + index * pointSpacing;
      const y = chartY + chartHeight - (item.value / maxValue) * (chartHeight - 10) - 5;
      
      points.push([x, y]);
      
      // Draw point
      doc.setFillColor(...this.colors.primary);
      doc.circle(x, y, 1.5, 'F');
      
      // Draw label (only show every 2nd or 3rd label to avoid overcrowding)
      if (index % Math.ceil(data.length / 5) === 0) {
        doc.setTextColor(...this.colors.dark);
        doc.setFontSize(7);
        doc.text(item.label, x, chartY + chartHeight + 5, { align: 'center' });
      }
    });
    
    // Connect points
    for (let i = 1; i < points.length; i++) {
      doc.line(points[i-1][0], points[i-1][1], points[i][0], points[i][1]);
    }
    
    return chartY + chartHeight + 15;
  }

  // Helper Methods
  private addActivitySection(
    doc: jsPDFWithAutoTable,
    title: string,
    data: Activity[],
    columns: { header: string; dataKey: string }[],
    yPosition: number
  ): number {
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 15, yPosition);
    
    yPosition += 5;

    const tableData = data.map(row => {
      return columns.map(col => {
        return this.getActivityValue(row, col.dataKey);
      });
    });

    autoTable(doc, {
      startY: yPosition,
      head: [columns.map(col => col.header)],
      body: tableData,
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

  private getActivityValue(activity: Activity, key: string): string {
    // Special handling for morbidity symptoms
    if (key === 'symptoms') {
      // Check morbidity_reported in activity_json
      if (activity.activity_json?.morbidity_reported) {
        const reported = activity.activity_json.morbidity_reported;
        if (Array.isArray(reported)) {
          return reported.filter(s => s && s.trim()).join(', ') || 'N/A';
        }
        return String(reported);
      }
      // Fallback to description or value
      return activity.description || activity.value || 'N/A';
    }
    
    // First check activity_json, then direct properties
    if (activity.activity_json && activity.activity_json[key] !== undefined) {
      const value = activity.activity_json[key];
      if (Array.isArray(value)) {
        return value.join(', ');
      }
      return String(value || 'N/A');
    }
    
    // Fallback to direct property
    return String((activity as any)[key] || 'N/A');
  }

  private checkPageBreak(doc: jsPDF, yPosition: number, requiredSpace: number): number {
    if (yPosition + requiredSpace > 280) {
      doc.addPage();
      return 20;
    }
    return yPosition;
  }

  private addAttestation(doc: jsPDF, farmInfo: FarmInfo): void {
    // Add new page for attestation
    doc.addPage();
    let yPosition = 25;

    // Add decorative header with accent color
    doc.setFillColor(...this.colors.primary);
    doc.rect(0, 0, 210, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('COMPLIANCE CERTIFICATION', 105, 10, { align: 'center' });
    
    yPosition = 30;

    // Official Attestation Section with border
    doc.setDrawColor(100, 150, 200);
    doc.setLineWidth(1.5);
    doc.setFillColor(248, 250, 255);
    doc.roundedRect(15, yPosition, 180, 85, 4, 4, 'FD');
    
    // Attestation header with accent
    doc.setFillColor(120, 170, 220);
    doc.roundedRect(20, yPosition + 5, 170, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('OFFICIAL ATTESTATION', 105, yPosition + 13, { align: 'center' });
    
    // Attestation text
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    const attestationText = [
      `I, the undersigned, as the designated manager of ${farmInfo.name}`,
      `(Registration ID: ${farmInfo.registrationId}), hereby attest that the information`,
      `contained within this compliance report is accurate and complete for the period`,
      `of ${farmInfo.reportPeriod}.`
    ];
    
    attestationText.forEach((line, index) => {
      doc.text(line, 105, yPosition + 28 + (index * 7), { align: 'center' });
    });
    
    // Signature boxes
    yPosition += 62;
    
    // Signature box
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(25, yPosition, 70, 18, 2, 2, 'FD');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Signature of Farm Manager', 60, yPosition + 5, { align: 'center' });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...this.colors.dark);
    doc.text(farmInfo.farmerName, 60, yPosition + 13, { align: 'center' });
    
    // Date box
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(115, yPosition, 70, 18, 2, 2, 'FD');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Date of Certification', 150, yPosition + 5, { align: 'center' });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...this.colors.dark);
    const certDate = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
    doc.text(certDate, 150, yPosition + 13, { align: 'center' });
    
    // Declaration Section
    yPosition += 30;
    doc.setDrawColor(100, 180, 140);
    doc.setLineWidth(1.5);
    doc.setFillColor(248, 255, 250);
    doc.roundedRect(15, yPosition, 180, 70, 4, 4, 'FD');
    
    // Declaration header
    doc.setFillColor(120, 200, 160);
    doc.roundedRect(20, yPosition + 5, 170, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('DECLARATION', 105, yPosition + 13, { align: 'center' });
    
    // Declaration text
    doc.setTextColor(...this.colors.dark);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    const declarationText = [
      'This report was auto-generated by the Farm Biosecurity Compliance System.',
      'All data has been verified and validated by the farm management team.',
      'For inquiries or concerns, please contact us within 7 business days.'
    ];
    
    declarationText.forEach((line, index) => {
      doc.text(line, 105, yPosition + 28 + (index * 7), { align: 'center' });
    });
    
    // Contact Information box
    yPosition += 50;
    doc.setFillColor(245, 248, 250);
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.5);
    doc.roundedRect(40, yPosition, 130, 16, 2, 2, 'FD');
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(80, 80, 80);
    doc.text('Contact Information', 105, yPosition + 5, { align: 'center' });
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    if (farmInfo.contact) {
      doc.text(`Phone: ${farmInfo.contact}`, 105, yPosition + 11, { align: 'center' });
    } else {
      doc.text('Contact details available on request', 105, yPosition + 11, { align: 'center' });
    }
    
    // Add generation timestamp footer
    yPosition += 40;
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(15, yPosition, 195, yPosition);
    
    yPosition += 5;
    doc.setFontSize(7);
    doc.setTextColor(130, 130, 130);
    doc.setFont('helvetica', 'italic');
    doc.text(
      `Generated on ${new Date().toLocaleString('en-IN', { 
        dateStyle: 'long', 
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata'
      })}`,
      105,
      yPosition,
      { align: 'center' }
    );
    doc.setFont('helvetica', 'normal');
    doc.text(
      'Powered by Farm Biosecurity Management System',
      105,
      yPosition + 5,
      { align: 'center' }
    );
  }

  private addFooter(doc: jsPDF): void {
    const pageCount = doc.getNumberOfPages();
    
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      
      // Add a subtle line at the bottom
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.5);
      doc.line(15, 285, 195, 285);
      
      // Page number
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(`Page ${i} of ${pageCount}`, 105, 290, { align: 'center' });
    }
  }

  private getGrade(score: number): string {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 65) return 'C+';
    if (score >= 60) return 'C';
    return 'D';
  }

  private getScoreColor(score: number): number[] {
    if (score >= 90) return this.colors.success;
    if (score >= 80) return this.colors.warning;
    return this.colors.danger;
  }

  private formatMetricName(name: string): string {
    return name
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/Compliance$/, '')
      .trim();
  }

  private formatActivityName(name: string): string {
    return name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  private getImpactIcon(score: number): string {
    if (score >= 4) return '⚠️'; // Warning for high impact
    if (score === 3) return '🔶'; // Orange diamond for medium impact
    return '✅'; // Checkmark for low impact
  }

  private getTrend(activities: Activity[]): string {
    if (activities.length < 2) return 'N/A';
    
    const sortedActivities = [...activities].sort((a, b) => 
      this.parseActivityDate(a)?.getTime() - this.parseActivityDate(b)?.getTime()
    ).filter(a => this.parseActivityDate(a));
    
    if (sortedActivities.length < 2) return 'N/A';
    
    const earlyImpact = sortedActivities[0].impact_score;
    const lateImpact = sortedActivities[sortedActivities.length - 1].impact_score;
    
    if (lateImpact < earlyImpact) return '↘️ Improving';
    if (lateImpact > earlyImpact) return '↗️ Worsening';
    return '→ Stable';
  }

  private parseActivityDate(activity: Activity): Date | null {
    try {
      if (activity.entryDate) {
        const date = new Date(activity.entryDate);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
      
      // Try to extract date from activity_json
      if (activity.activity_json?.date) {
        const dateStr = activity.activity_json.date;
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
      
      return null;
    } catch (error) {
      console.warn('Failed to parse date:', activity.entryDate);
      return null;
    }
  }

  // Compliance Calculation Methods
  private calculateVisitorEntryCompliance(activities: Activity[]): number {
    if (activities.length === 0) return 0;
    
    let compliant = 0;
    activities.forEach(activity => {
      const ppeUsed = this.getActivityValue(activity, 'ppe_used').toLowerCase();
      const footbathUsed = this.getActivityValue(activity, 'footbath_used').toLowerCase();
      
      if (ppeUsed.includes('yes') && footbathUsed.includes('yes')) {
        compliant++;
      }
    });
    
    return (compliant / activities.length) * 100;
  }

  private calculateVehicleEntryCompliance(activities: Activity[]): number {
    if (activities.length === 0) return 0;
    
    let compliant = 0;
    activities.forEach(activity => {
      const disinfected = this.getActivityValue(activity, 'vehicle_disinfected').toLowerCase();
      if (disinfected.includes('yes')) {
        compliant++;
      }
    });
    
    return (compliant / activities.length) * 100;
  }

  private calculateVaccinationCompliance(activities: Activity[]): number {
    if (activities.length === 0) return 0;
    
    let compliant = 0;
    activities.forEach(activity => {
      const vaccine = this.getActivityValue(activity, 'vaccination_name');
      const location = this.getActivityValue(activity, 'location');
      
      if (vaccine && vaccine !== 'N/A' && location && location !== 'N/A') {
        compliant++;
      }
    });
    
    return (compliant / activities.length) * 100;
  }

  private calculateMortalityCompliance(activities: Activity[]): number {
    if (activities.length === 0) return 0;
    
    let compliant = 0;
    activities.forEach(activity => {
      const disposal = this.getActivityValue(activity, 'disposal_method');
      const mortalityPercent = parseFloat(this.getActivityValue(activity, 'mortality_percent'));
      
      if (disposal && disposal !== 'N/A' && !isNaN(mortalityPercent) && mortalityPercent <= 5) {
        compliant++;
      }
    });
    
    return (compliant / activities.length) * 100;
  }

  private calculateDisinfectionCompliance(activities: Activity[]): number {
    if (activities.length === 0) return 0;
    
    let compliant = 0;
    activities.forEach(activity => {
      const status = this.getActivityValue(activity, 'status').toLowerCase();
      const chlorine = this.getActivityValue(activity, 'chlorine_added').toLowerCase();
      
      if (status.includes('yes') || chlorine.includes('yes')) {
        compliant++;
      }
    });
    
    return (compliant / activities.length) * 100;
  }

  private calculateGeneralCompliance(activities: Activity[]): number {
    if (activities.length === 0) return 0;
    
    // Base compliance on impact scores (lower impact = more compliant)
    const avgImpact = this.calculateAverageImpact(activities);
    return Math.max(0, 100 - (avgImpact * 20)); // Scale impact to 0-100
  }

  private calculateAverageImpact(activities: Activity[]): number {
    if (activities.length === 0) return 0;
    const validScores = activities.map(a => a.impact_score).filter(score => !isNaN(score));
    if (validScores.length === 0) return 0;
    return validScores.reduce((sum, score) => sum + score, 0) / validScores.length;
  }

  private calculateAverage(numbers: number[]): number {
    if (numbers.length === 0) return 0;
    const validNumbers = numbers.filter(num => !isNaN(num));
    if (validNumbers.length === 0) return 0;
    return validNumbers.reduce((sum, num) => sum + num, 0) / validNumbers.length;
  }

  /**
   * Process real data into report format
   */
  processDataForReport(activities: Activity[], farmInfo: FarmInfo, reportPeriod: string): ReportData {
    // Group activities by type
    const groupedActivities: { [key: string]: Activity[] } = {};
    
    activities.forEach(activity => {
      if (!groupedActivities[activity.activity_type]) {
        groupedActivities[activity.activity_type] = [];
      }
      groupedActivities[activity.activity_type].push(activity);
    });

    // Calculate compliance metrics based on actual data
    const complianceMetrics = {
      overallScore: Math.round(this.calculateOverallCompliance(groupedActivities)),
      visitorEntryCompliance: Math.round(this.calculateVisitorEntryCompliance(groupedActivities.visitor_entry || [])),
      vehicleEntryCompliance: Math.round(this.calculateVehicleEntryCompliance(groupedActivities.vehicle_entry || [])),
      vaccinationCompliance: Math.round(this.calculateVaccinationCompliance(groupedActivities.vaccination || [])),
      mortalityManagement: Math.round(this.calculateMortalityCompliance(groupedActivities.mortality || [])),
      shedDisinfectionCompliance: Math.round(this.calculateDisinfectionCompliance(groupedActivities.shed_disinfection || [])),
      footbathDisinfectionCompliance: Math.round(this.calculateDisinfectionCompliance(groupedActivities.footbath_disinfection || [])),
      waterDisinfectionCompliance: Math.round(this.calculateDisinfectionCompliance(groupedActivities.water_disinfection || [])),
      wasteDisposalCompliance: Math.round(this.calculateGeneralCompliance(groupedActivities.waste_disposal || [])),
    };

    return {
      farmInfo: {
        ...farmInfo,
        reportPeriod
      },
      complianceMetrics,
      activities: groupedActivities
    };
  }

  private calculateOverallCompliance(activities: { [key: string]: Activity[] }): number {
    const weights = {
      visitor_entry: 1.2,
      vehicle_entry: 1.1,
      vaccination: 1.3,
      mortality: 1.4,
      shed_disinfection: 1.0,
      footbath_disinfection: 1.0,
      water_disinfection: 1.0,
      waste_disposal: 1.0,
      disease_report: 1.5,
      morbidity: 1.3,
      egg_production: 0.8,
      feed_check: 0.9
    };

    let totalScore = 0;
    let totalWeight = 0;

    Object.entries(activities).forEach(([type, typeActivities]) => {
      if (typeActivities && typeActivities.length > 0) {
        const weight = weights[type as keyof typeof weights] || 1.0;
        let compliance = 0;
        
        switch (type) {
          case 'visitor_entry':
            compliance = this.calculateVisitorEntryCompliance(typeActivities);
            break;
          case 'vehicle_entry':
            compliance = this.calculateVehicleEntryCompliance(typeActivities);
            break;
          case 'vaccination':
            compliance = this.calculateVaccinationCompliance(typeActivities);
            break;
          case 'mortality':
            compliance = this.calculateMortalityCompliance(typeActivities);
            break;
          case 'shed_disinfection':
          case 'footbath_disinfection':
          case 'water_disinfection':
            compliance = this.calculateDisinfectionCompliance(typeActivities);
            break;
          case 'disease_report':
          case 'morbidity':
            // For disease/morbidity, lower impact = better compliance
            compliance = 100 - (this.calculateAverageImpact(typeActivities) * 25);
            break;
          default:
            compliance = this.calculateGeneralCompliance(typeActivities);
        }

        totalScore += compliance * weight;
        totalWeight += weight;
      }
    });

    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }
}

export default new PDFGenerationService();
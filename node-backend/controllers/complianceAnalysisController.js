const ActivityLog = require('../models/ActivityLog');
const ComplianceAnalysis = require('../models/ComplianceAnalysis');
const Farmer = require('../models/Farmer');
const JsonResponse = require('../helper/JsonResponse');
const { generateComplianceRecommendations } = require('../helper/geminiHelper');
const mongoose = require('mongoose');

/**
 * Calculate grade based on compliance score
 * @param {number} score - Compliance score (0-100)
 * @returns {string} Grade (A+, A, B+, B, C, D, F)
 */
function calculateGrade(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 75) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

/**
 * Map impact score to severity
 * @param {number} score - Impact score (0-5)
 * @returns {string} Severity level
 */
function getSeverityFromImpactScore(score) {
  if (score === 0 || score === 1) return 'CRITICAL';
  if (score === 2) return 'HIGH';
  if (score === 3) return 'MEDIUM';
  return 'LOW'; // 4-5
}

/**
 * Get compliance analysis for a farmer
 * Generates comprehensive dashboard with all-time historical data
 * farmer_id extracted from JWT token (req.apiUser._id)
 */
async function getComplianceAnalysis(req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      return res.status(401).json(new JsonResponse(false, 'Unauthorized - invalid token', {}));
    }

    const farmer_id = req.apiUser._id;

    console.log('[COMPLIANCE] Fetching analysis for farmer:', farmer_id);

    if (!mongoose.Types.ObjectId.isValid(farmer_id)) {
      return res.status(400).json(new JsonResponse(false, 'Invalid farmer ID', {}));
    }

    // Check if cached analysis exists and is fresh (within 7 days)
    const cachedAnalysis = await ComplianceAnalysis.findOne({ farmer_id });
    const now = new Date();
    const cacheExpiry = cachedAnalysis ? new Date(cachedAnalysis.calculated_at.getTime() + cachedAnalysis.cached_for_days * 24 * 60 * 60 * 1000) : null;

    if (cachedAnalysis && cacheExpiry > now) {
      console.log('[COMPLIANCE] Returning cached analysis');
      return res.status(200).json(new JsonResponse(true, 'Compliance analysis retrieved (cached)', cachedAnalysis));
    }

    // ===== REGENERATE ANALYSIS =====
    console.log('[COMPLIANCE] Regenerating analysis from scratch');

    // 1. Fetch all activities for farmer (all-time, entire history)
    const allActivities = await ActivityLog.find({ farmer_id }).sort({ entryDate: -1 });
    console.log('[COMPLIANCE] Total activities:', allActivities.length);

    if (allActivities.length === 0) {
      return res.status(200).json(new JsonResponse(true, 'No activities found', {
        overall_score: 0,
        grade: 'F',
        message: 'No activities logged yet'
      }));
    }

    // 2. Group activities by type and calculate metrics
    const activityTypeGroups = {};
    const impactScores = [];
    const riskIncidents = {};

    // Map activity types to achievement categories
    const activityTypeToCategory = {
      'visitor_entry': 'access_control',
      'vehicle_entry': 'access_control',
      'vaccination': 'bio_security',
      'footbath_disinfection': 'sanitation',
      'shed_disinfection': 'sanitation',
      'water_disinfection': 'sanitation',
      'waste_disposal': 'sanitation',
      'feed_check': 'feed_management',
      'morbidity': 'health_management',
      'mortality': 'health_management',
      'disease_report': 'health_management',
      'egg_production': 'health_management',
      'inventory_log': 'feed_management'
    };

    // Initialize achievement groups
    const achievements = {
      access_control: { count: 0, days_active: new Set(), last_activity: null },
      health_management: { count: 0, days_active: new Set(), last_activity: null },
      sanitation: { count: 0, days_active: new Set(), last_activity: null },
      feed_management: { count: 0, days_active: new Set(), last_activity: null },
      bio_security: { count: 0, days_active: new Set(), last_activity: null }
    };

    // Process activities
    allActivities.forEach((activity) => {
      const category = activityTypeToCategory[activity.activity_type] || 'general';
      if (!activityTypeGroups[activity.activity_type]) {
        activityTypeGroups[activity.activity_type] = [];
      }
      activityTypeGroups[activity.activity_type].push(activity);

      // Update impact scores
      impactScores.push(activity.impact_score);

      // Track achievements by category
      if (achievements[category]) {
        achievements[category].count++;
        const actDate = activity.entryDate.toISOString().split('T')[0];
        achievements[category].days_active.add(actDate);
        if (!achievements[category].last_activity || activity.entryDate > achievements[category].last_activity) {
          achievements[category].last_activity = activity.entryDate;
        }
      }

      // Track risk incidents (low impact scores: 0-2 = CRITICAL/HIGH)
      if (activity.impact_score <= 2) {
        const incidentType = activity.activity_type;
        if (!riskIncidents[incidentType]) {
          riskIncidents[incidentType] = { count: 0, last_incident: null, examples: [] };
        }
        riskIncidents[incidentType].count++;
        riskIncidents[incidentType].last_incident = activity.entryDate;
        riskIncidents[incidentType].examples.push(activity.description || activity.value);
      }
    });

    // 3. Calculate overall compliance score
    const avgImpactScore = impactScores.length > 0 ? impactScores.reduce((a, b) => a + b) / impactScores.length : 0;
    // Score formula: High impact (4-5) is better, so invert to get compliance score
    const complianceScore = Math.round((avgImpactScore / 5) * 100);
    const grade = calculateGrade(complianceScore);

    console.log('[COMPLIANCE] Calculated score:', complianceScore, 'Grade:', grade);

    // 4. Identify areas requiring attention (impact score 0-2)
    const areasRequiringAttention = [];
    Object.entries(activityTypeGroups).forEach(([actType, activities]) => {
      const lowScoreActivities = activities.filter(a => a.impact_score <= 2);
      if (lowScoreActivities.length > 0) {
        const severity = getSeverityFromImpactScore(lowScoreActivities[0].impact_score);
        areasRequiringAttention.push({
          activity_type: actType,
          severity,
          count: lowScoreActivities.length,
          examples: lowScoreActivities.slice(-3).map(a => a.description || a.value),
          description: `${lowScoreActivities.length} instances of ${actType} with concerning impact scores`
        });
      }
    });

    console.log('[COMPLIANCE] Areas requiring attention:', areasRequiringAttention.length);

    // 5. Extract key achievements (impact score 4-5)
    const keyAchievements = [];
    Object.entries(activityTypeGroups).forEach(([actType, activities]) => {
      const highScoreActivities = activities.filter(a => a.impact_score >= 4);
      if (highScoreActivities.length > 0) {
        const daysActive = new Set(highScoreActivities.map(a => a.entryDate.toISOString().split('T')[0])).size;
        const consistency = Math.round((daysActive / Math.ceil(allActivities.length / activities.length)) * 100);
        keyAchievements.push({
          activity_type: actType,
          streak_days: daysActive,
          consistency_percentage: Math.min(consistency, 100),
          description: `Consistent ${actType} management with high compliance`
        });
      }
    });

    console.log('[COMPLIANCE] Key achievements:', keyAchievements.length);

    // 6. Generate AI recommendations based on problems found
    const problemsForAI = {
      total_activities: allActivities.length,
      avg_impact_score: avgImpactScore,
      areas_requiring_attention: areasRequiringAttention,
      risk_incidents: Object.entries(riskIncidents).map(([type, data]) => ({
        type,
        count: data.count,
        last_incident: data.last_incident
      }))
    };

    const aiRecommendations = await generateComplianceRecommendations(problemsForAI);
    console.log('[COMPLIANCE] Generated AI recommendations:', aiRecommendations.length);

    // 7. Convert achievements days_active Sets to arrays
    const achievementsForDB = {};
    Object.entries(achievements).forEach(([key, value]) => {
      achievementsForDB[key] = {
        count: value.count,
        days_active: Array.from(value.days_active),
        last_activity: value.last_activity
      };
    });

    // 8. Format risk incidents for response
    const riskIncidentsForResponse = Object.entries(riskIncidents).map(([type, data]) => ({
      incident_type: type,
      count: data.count,
      last_incident: data.last_incident,
      description: `${data.count} incidents of ${type} detected`
    }));

    // 9. Save/update compliance analysis in database
    const complianceData = {
      farmer_id,
      overall_score: complianceScore,
      grade,
      calculated_at: new Date(),
      achievements: achievementsForDB,
      areas_requiring_attention: areasRequiringAttention,
      key_achievements: keyAchievements,
      risk_incidents: riskIncidentsForResponse,
      recommendations: aiRecommendations,
      total_activities: allActivities.length,
      compliance_rate: complianceScore
    };

    await ComplianceAnalysis.findOneAndUpdate(
      { farmer_id },
      complianceData,
      { upsert: true, new: true }
    );

    console.log('[COMPLIANCE] Analysis saved to database');

    return res.status(200).json(new JsonResponse(true, 'Compliance analysis generated successfully', complianceData));
  } catch (error) {
    console.error('[COMPLIANCE] Error in getComplianceAnalysis:', error.message);
    return res.status(500).json(new JsonResponse(false, 'Error generating compliance analysis', error.message));
  }
}

/**
 * Force regeneration of compliance analysis (bypass cache)
 * farmer_id extracted from JWT token (req.apiUser._id)
 */
async function regenerateComplianceAnalysis(req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      return res.status(401).json(new JsonResponse(false, 'Unauthorized - invalid token', {}));
    }

    const farmer_id = req.apiUser._id;

    console.log('[COMPLIANCE] Force regenerating analysis for farmer:', farmer_id);

    // Clear cached version
    await ComplianceAnalysis.deleteOne({ farmer_id });
    console.log('[COMPLIANCE] Cleared cache, regenerating...');

    // Call getComplianceAnalysis to regenerate
    return getComplianceAnalysis(req, res);
  } catch (error) {
    console.error('[COMPLIANCE] Error regenerating:', error.message);
    return res.status(500).json(new JsonResponse(false, 'Error regenerating compliance analysis', error.message));
  }
}

/**
 * Get compliance trend data (historical progression)
 * Shows how compliance score has changed over time
 * farmer_id extracted from JWT token (req.apiUser._id)
 */
async function getComplianceTrend(req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      return res.status(401).json(new JsonResponse(false, 'Unauthorized - invalid token', {}));
    }

    const farmer_id = req.apiUser._id;

    console.log('[COMPLIANCE] Fetching trend for farmer:', farmer_id);

    // Fetch all activities for farmer
    const allActivities = await ActivityLog.find({ farmer_id }).sort({ entryDate: 1 });

    if (allActivities.length === 0) {
      return res.status(200).json(new JsonResponse(true, 'No trend data available', { trends: [] }));
    }

    // Group activities by month
    const monthlyTrends = {};

    allActivities.forEach((activity) => {
      const date = activity.entryDate;
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyTrends[monthKey]) {
        monthlyTrends[monthKey] = {
          month: monthKey,
          total_activities: 0,
          impact_scores: [],
          areas_requiring_attention: 0,
          achievements: 0
        };
      }

      monthlyTrends[monthKey].total_activities++;
      monthlyTrends[monthKey].impact_scores.push(activity.impact_score);

      if (activity.impact_score <= 2) {
        monthlyTrends[monthKey].areas_requiring_attention++;
      }
      if (activity.impact_score >= 4) {
        monthlyTrends[monthKey].achievements++;
      }
    });

    // Convert to array and calculate monthly scores
    const trends = Object.values(monthlyTrends).map((month) => {
      const avgScore = month.impact_scores.reduce((a, b) => a + b, 0) / month.impact_scores.length;
      const complianceScore = Math.round((avgScore / 5) * 100);
      return {
        month: month.month,
        compliance_score: complianceScore,
        grade: calculateGrade(complianceScore),
        total_activities: month.total_activities,
        areas_requiring_attention: month.areas_requiring_attention,
        achievements: month.achievements
      };
    });

    console.log('[COMPLIANCE] Generated trends for', trends.length, 'months');

    return res.status(200).json(new JsonResponse(true, 'Compliance trend retrieved successfully', { trends }));
  } catch (error) {
    console.error('[COMPLIANCE] Error in getComplianceTrend:', error.message);
    return res.status(500).json(new JsonResponse(false, 'Error retrieving compliance trend', error.message));
  }
}

module.exports = {
  getComplianceAnalysis,
  regenerateComplianceAnalysis,
  getComplianceTrend
};

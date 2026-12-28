const ActivityLog = require('../models/ActivityLog');
const ComplianceAnalysis = require('../models/ComplianceAnalysis');
const SavedAnalysis = require('../models/SavedAnalysis');
const Farmer = require('../models/Farmer');
const JsonResponse = require('../helper/JsonResponse');
const { generateComplianceRecommendations } = require('../helper/geminiHelper');
const { biosecurityQuality } = require('../helper/activityMetrics');
const models = require('../config/gemini');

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

/** Add the biosecurity quality (0 severe - 5 excellent) the compliance score is built on. */
const withQuality = (logs) => logs.map((log) => ({ ...log, quality: biosecurityQuality(log) }));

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

    // ===== GENERATE ANALYSIS =====
    console.log('[COMPLIANCE] Generating fresh analysis');

    // 1. Fetch all activities for farmer (all-time, entire history)
    const allActivities = withQuality(await ActivityLog.find({ farmer_id }).sort({ entryDate: -1 }).lean());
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
      impactScores.push(activity.quality);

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
      if (activity.quality <= 2) {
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
      const lowScoreActivities = activities.filter(a => a.quality <= 2);
      if (lowScoreActivities.length > 0) {
        const severity = getSeverityFromImpactScore(Math.min(...lowScoreActivities.map(a => a.quality)));
        areasRequiringAttention.push({
          activity_type: actType,
          severity,
          count: lowScoreActivities.length,
          examples: lowScoreActivities.slice(-3).map(a => a.description || a.value),
          description: `${lowScoreActivities.length} ${actType.replace(/_/g, ' ')} entries that weaken biosecurity`
        });
      }
    });

    console.log('[COMPLIANCE] Areas requiring attention:', areasRequiringAttention.length);

    // 5. Extract key achievements (impact score 4-5)
    const keyAchievements = [];
    Object.entries(activityTypeGroups).forEach(([actType, activities]) => {
      const highScoreActivities = activities.filter(a => a.quality >= 4);
      if (highScoreActivities.length > 0) {
        const daysActive = new Set(highScoreActivities.map(a => a.entryDate.toISOString().split('T')[0])).size;
        const consistency = Math.round((daysActive / Math.ceil(allActivities.length / activities.length)) * 100);
        keyAchievements.push({
          activity_type: actType,
          streak_days: daysActive,
          consistency_percentage: Math.min(consistency, 100),
          description: `Good practice recorded in ${highScoreActivities.length} of ${activities.length} ${actType.replace(/_/g, ' ')} entries`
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

    let aiRecommendations = [];
    let recommendationsError = null;
    try {
      aiRecommendations = await generateComplianceRecommendations(problemsForAI);
    } catch (error) {
      // The score is calculated from the logs, so keep it and show the failure
      recommendationsError = error.message;
    }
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
      description: `${data.count} ${type.replace(/_/g, ' ')} entries need attention`
    }));

    // 9. Prepare compliance data for response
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
      compliance_rate: complianceScore,
      recommendations_error: recommendationsError,
      demo_recommendations: !models.isAvailable()
    };

    console.log('[COMPLIANCE] Analysis generated successfully');

    // AUTO-SAVE to SavedAnalysis collection
    try {
      const savedAnalysisData = new SavedAnalysis({
        farmer_id,
        overall_score: complianceScore,
        grade,
        achievements: achievementsForDB,
        areas_requiring_attention: areasRequiringAttention,
        key_achievements: keyAchievements,
        risk_incidents: riskIncidentsForResponse,
        recommendations: aiRecommendations,
        compliance_analysis_data: complianceData,
        created_at: Date.now(),
        updated_at: Date.now()
      });

      await savedAnalysisData.save();
      console.log('[COMPLIANCE] Analysis auto-saved to SavedAnalysis collection');
    } catch (saveError) {
      console.error('[COMPLIANCE] Error saving to SavedAnalysis:', saveError.message);
      // Don't fail the request if save fails, just log it
    }

    return res.status(200).json(new JsonResponse(true, 'Compliance analysis generated successfully', complianceData));
  } catch (error) {
    console.error('[COMPLIANCE] Error in getComplianceAnalysis:', error.message);
    return res.status(500).json(new JsonResponse(false, 'Error generating compliance analysis', error.message));
  }
}

/**
 * Force regeneration of compliance analysis
 * farmer_id extracted from JWT token (req.apiUser._id)
 */
async function regenerateComplianceAnalysis(req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      return res.status(401).json(new JsonResponse(false, 'Unauthorized - invalid token', {}));
    }

    const farmer_id = req.apiUser._id;

    console.log('[COMPLIANCE] Regenerating analysis for farmer:', farmer_id);

    // Just call getComplianceAnalysis since it now generates fresh data every time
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
    const allActivities = withQuality(await ActivityLog.find({ farmer_id }).sort({ entryDate: 1 }).lean());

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
      monthlyTrends[monthKey].impact_scores.push(activity.quality);

      if (activity.quality <= 2) {
        monthlyTrends[monthKey].areas_requiring_attention++;
      }
      if (activity.quality >= 4) {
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

/**
 * Get latest saved analysis for farmer
 * farmer_id extracted from JWT token (req.apiUser._id)
 */
async function getSavedAnalysis(req, res) {
  try {
    if (!req.apiUser || !req.apiUser._id) {
      return res.status(401).json(new JsonResponse(false, 'Unauthorized - invalid token', {}));
    }

    const farmer_id = req.apiUser._id;

    console.log('[COMPLIANCE] Fetching latest saved analysis for farmer:', farmer_id);

    // Get the latest saved analysis (sorted by created_at descending, limit 1)
    const latestSavedAnalysis = await SavedAnalysis.findOne({ farmer_id })
      .sort({ created_at: -1 })
      .exec();

    if (!latestSavedAnalysis) {
      return res.status(200).json(new JsonResponse(true, 'No saved analysis yet', null));
    }

    console.log('[COMPLIANCE] Latest saved analysis found, created at:', new Date(latestSavedAnalysis.created_at));

    return res.status(200).json(new JsonResponse(true, 'Latest saved analysis retrieved successfully', latestSavedAnalysis));
  } catch (error) {
    console.error('[COMPLIANCE] Error in getSavedAnalysis:', error.message);
    return res.status(500).json(new JsonResponse(false, 'Error retrieving saved analysis', error.message));
  }
}

module.exports = {
  getComplianceAnalysis,
  regenerateComplianceAnalysis,
  getComplianceTrend,
  getSavedAnalysis
};

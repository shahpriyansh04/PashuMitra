const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const activityController = require('../controllers/activityController');
const complianceAnalysisController = require('../controllers/complianceAnalysisController');
const upload = require('../helper/multerConfig');

// Create activity log (protected) - supports both JSON and form-data
router.post('/create', (req, res, next) => {
  // If Content-Type is application/json, skip multer
  if (req.is('application/json')) {
    return next();
  }
  // Otherwise use multer for form-data/file uploads
  upload.any()(req, res, next);
}, AuthHelper.verifyToken, new TryCatch(activityController.createLog).tryCatchGlobe());

// Create activity from handwritten/printed note image (protected)
router.post('/create-from-note', upload.single('note'), AuthHelper.verifyToken, new TryCatch(activityController.createFromNote).tryCatchGlobe());

// Get activity by id (protected)
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(activityController.getById).tryCatchGlobe());

// Get activities for a farmer (protected)
router.get('/get-by-farmer/:farmer_id', AuthHelper.verifyToken, new TryCatch(activityController.getByFarmerId).tryCatchGlobe());

// Get activities by type for a farmer identified by phone number (protected)
router.get('/get-by-phone/:phone/type/:activity_type', AuthHelper.verifyToken, new TryCatch(activityController.getActivitiesByTypeAndPhone).tryCatchGlobe());

// Get all logs (protected)
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(activityController.getAllLogs).tryCatchGlobe());

// Update activity (protected) - supports both JSON and form-data
router.post('/update-by-id/:id', (req, res, next) => {
  // If Content-Type is application/json, skip multer
  if (req.is('application/json')) {
    return next();
  }
  // Otherwise use multer for form-data/file uploads
  upload.any()(req, res, next);
}, AuthHelper.verifyToken, new TryCatch(activityController.updateById).tryCatchGlobe());

// Delete activity (protected)
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(activityController.deleteById).tryCatchGlobe());

// Create multiple activities in bulk (protected)
router.post('/create-bulk', (req, res, next) => {
  // If Content-Type is application/json, skip multer
  if (req.is('application/json')) {
    return next();
  }
  upload.any()(req, res, next);
}, AuthHelper.verifyToken, new TryCatch(activityController.createLogBulk).tryCatchGlobe());

// Get today's daily checklist (protected)
router.get('/daily-checklist/today', AuthHelper.verifyToken, new TryCatch(activityController.getTodayChecklist).tryCatchGlobe());

// Get daily checklist for specific date (protected)
router.get('/daily-checklist/:date', AuthHelper.verifyToken, new TryCatch(activityController.getChecklistByDate).tryCatchGlobe());

// Get monthly checklist summary (protected)
router.get('/daily-checklist-summary/:year/:month', AuthHelper.verifyToken, new TryCatch(activityController.getMonthlyChecklistSummary).tryCatchGlobe());

// Get expert system report (protected)
router.post('/expert-system', (req, res, next) => {
  // Set timeout to 30 seconds for this endpoint
  req.setTimeout(45000);
  res.setTimeout(45000);

  // If Content-Type is application/json, skip multer
  if (req.is('application/json')) {
    return next();
  }
  upload.any()(req, res, next);
}, AuthHelper.verifyToken, new TryCatch(activityController.getComplianceReport).tryCatchGlobe());

// Create inventory log (protected) - supports both JSON and form-data
router.post('/create-inventory-log', (req, res, next) => {
  // If Content-Type is application/json, skip multer
  if (req.is('application/json')) {
    return next();
  }
  // Otherwise use multer for form-data/file uploads
  upload.any()(req, res, next);
}, AuthHelper.verifyToken, new TryCatch(activityController.createInventoryLog).tryCatchGlobe());

// Create trusted supplier (protected)
router.post('/create-trusted-supplier', (req, res, next) => {
  // If Content-Type is application/json, skip multer
  if (req.is('application/json')) {
    return next();
  }
  upload.any()(req, res, next);
}, AuthHelper.verifyToken, new TryCatch(activityController.createTrustedSupplier).tryCatchGlobe());

// Check inventory for a specific product (protected)
router.get('/check-inventory-product/:type/:product_name', AuthHelper.verifyToken, new TryCatch(activityController.checkInventoryProduct).tryCatchGlobe());

// Get all activity logs for today (protected)
router.get('/today', AuthHelper.verifyToken, new TryCatch(activityController.getTodayActivityLogs).tryCatchGlobe());

// ===== COMPLIANCE ANALYSIS ROUTES =====

// Get compliance analysis for farmer (protected) - all-time historical data
// farmer_id extracted from JWT token, no body needed
router.get('/compliance-analysis', AuthHelper.verifyToken, new TryCatch(complianceAnalysisController.getComplianceAnalysis).tryCatchGlobe());

// Regenerate compliance analysis (bypass cache) (protected)
// farmer_id extracted from JWT token, no body needed
router.post('/compliance-analysis/regenerate', AuthHelper.verifyToken, new TryCatch(complianceAnalysisController.regenerateComplianceAnalysis).tryCatchGlobe());

// Get compliance trend data (protected) - historical progression by month
// farmer_id extracted from JWT token, no body needed
router.get('/compliance-analysis/trend', AuthHelper.verifyToken, new TryCatch(complianceAnalysisController.getComplianceTrend).tryCatchGlobe());

// Get latest saved analysis (protected) - returns most recent saved analysis
// farmer_id extracted from JWT token, no body needed
router.get('/saved-analysis', AuthHelper.verifyToken, new TryCatch(complianceAnalysisController.getSavedAnalysis).tryCatchGlobe());

// ===== WEATHER ROUTES =====

// Get weather based on farmer's pincode from profile (protected)
// farmer_id extracted from JWT token, pincode fetched from profile
router.get('/weather', AuthHelper.verifyToken, new TryCatch(activityController.getWeatherByPincode).tryCatchGlobe());

// Get analysis results JSON (public)
router.get('/analysis-results', new TryCatch(activityController.getAnalysisResults).tryCatchGlobe());

module.exports = router;

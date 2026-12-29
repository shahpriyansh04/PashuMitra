/**
 * Fills the database with a fictional farm, vets and disease reports.
 *
 *   npm run seed                      farmer 9000000001 / demo1234
 *   npm run seed -- --phone 98...     logs for an existing farmer
 *
 * Running it again replaces the logs of that farmer and the seeded reports.
 */
require('dotenv').config();
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const { calculateMetricsFromActivityJson } = require('../helper/activityMetrics');

const phoneArg = process.argv.indexOf('--phone');
const PHONE = phoneArg > -1 ? process.argv[phoneArg + 1] : '9000000001';
const PASSWORD = 'demo1234';
const SEED = 'seed';

const day = (daysAgo) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date;
};
const iso = (daysAgo) => day(daysAgo).toLocaleDateString('en-CA');

const FARMER = {
  personal_details: { name: 'Savita Jadhav', phone: PHONE, email: 'savita@example.com', gender: 'female', category: 'OBC', annual_income: 240000 },
  aadhar_fields: {},
  location: { land_size_acres: 2.5, village: 'Kharadi', district: 'Pune', state: 'Maharashtra', pincode: '411014' },
  species: { species_type: 'poultry', poultry_details: { production_type: 'layers', flock_size: 1200, housing_type: 'closed', batching_system: 'all-in-all-out' }, pig_details: {} },
  monitoring: { sensors: ['temperature', 'humidity', 'water_level'], monitoring_equipment: ['cctv_ai', 'microphone_ai'] },
  financial_profile: { has_loan: false, has_insurance: true, loan_type: null, insurance_type: 'Poultry insurance' },
  biosecurity: { score: 68, compliance_level: 'Medium' },
  role: 'farmer'
};

const VETS = [
  ['Meena', 'Kulkarni', 'Poultry Specialist', 'Kharadi, Pune', '411014', true, 4.8],
  ['Arjun', 'Deshmukh', 'Livestock Veterinarian', 'Hadapsar, Pune', '411028', true, 4.6],
  ['Farida', 'Shaikh', 'Farm Animal Health', 'Yerwada, Pune', '411006', false, 4.7],
  ['Prakash', 'Nair', 'Veterinary Surgeon', 'Chakan, Pune', '410501', true, 4.5]
];

/** [days ago, time, type, fields]. The last three days show a respiratory illness spreading in shed 1. */
const LOGS = [
  [13, '09:10', 'visitor_entry', { visitor_name: 'Suresh Pawar', purpose: 'feed delivery', ppe_used: 'yes', footbath_used: 'yes', exit_time: '09:40' }],
  [12, '07:30', 'footbath_disinfection', { location: 'poultry_shed_1', status: 'yes' }],
  [12, '10:00', 'inventory_log', { type: 'food', source_of_purchase: 'Sai Feeds', name_of_product: 'Layer feed', quantity_of_purchase: '20 bags' }],
  [11, '08:00', 'feed_check', { location: 'poultry_shed_1', feed_given_percent: 100, feed_consumed_percent: 96 }],
  [11, '16:30', 'egg_production', { count_status: 'high', defect_noticed: false }],
  [10, '08:20', 'vaccination', { vaccination_name: 'Lasota (Ranikhet)', location: 'poultry_shed_2' }],
  [9, '11:15', 'vehicle_entry', { vehicle_number: 'MH 12 QT 4471', purpose: 'egg collection', vehicle_disinfected: 'yes', exit_time: '11:50' }],
  [9, '17:00', 'waste_disposal', { waste_type: 'litter', location: 'poultry_shed_1', disposal_method: 'compost_pit' }],
  [8, '07:45', 'water_disinfection', { chlorine_added: 'yes' }],
  [8, '18:00', 'mortality', { count: 1, disposal_method: 'burial', mortality_percent: 0.1 }],
  [7, '06:50', 'shed_disinfection', { location: 'poultry_shed_2', status: 'yes' }],
  [6, '14:20', 'visitor_entry', { visitor_name: 'Anil More', purpose: 'fan repair', ppe_used: 'no', footbath_used: 'no', exit_time: '15:30' }],
  [5, '08:10', 'feed_check', { location: 'poultry_shed_1', feed_given_percent: 100, feed_consumed_percent: 92 }],
  [5, '16:40', 'egg_production', { count_status: 'high', defect_noticed: false }],
  [4, '11:30', 'vehicle_entry', { vehicle_number: 'MH 14 BK 2093', purpose: 'feed delivery', vehicle_disinfected: 'no', exit_time: '12:10' }],
  [4, '17:30', 'general_note', { location: 'poultry_shed_1', note: 'Litter near the drinkers is damp' }],
  [2, '08:00', 'feed_check', { location: 'poultry_shed_1', feed_given_percent: 100, feed_consumed_percent: 78 }],
  [2, '09:00', 'morbidity', { morbidity_reported: ['mild coughing', 'some birds lethargic'] }],
  [2, '17:00', 'egg_production', { count_status: 'medium', defect_noticed: false }],
  [2, '18:00', 'mortality', { count: 3, disposal_method: 'burial', mortality_percent: 0.3 }],
  [1, '08:15', 'morbidity', { morbidity_reported: ['coughing', 'nasal discharge', 'rattling breath', 'khaansi bahut hai'] }],
  [1, '17:10', 'egg_production', { count_status: 'low', defect_noticed: true }],
  [1, '18:10', 'mortality', { count: 6, disposal_method: 'burial', mortality_percent: 0.5 }],
  [0, '07:00', 'footbath_disinfection', { location: 'poultry_shed_1', status: 'yes' }],
  [0, '07:20', 'morbidity', { morbidity_reported: ['foamy eyes', 'nasal discharge', 'coughing', 'not eating'] }],
  [0, '07:40', 'mortality', { count: 8, disposal_method: 'burial', mortality_percent: 0.7 }]
];

const ENVIRONMENT = [[26.5, 71, 91], [28.2, 74, 88], [27.1, 76, 82], [29.4, 79, 77], [27.8, 82, 71], [30.1, 84, 66]];

/** [disease, pincode, days ago, severity, animals]: some are too far, too old or about pigs on purpose. */
const REPORTS = [
  ['Newcastle Disease (Ranikhet)', '411036', 4, 'high', 'poultry', 6],
  ['Chronic Respiratory Disease', '411032', 9, 'medium', 'poultry', 4],
  ['Coccidiosis', '411014', 17, 'low', 'poultry', 2],
  ['Avian Influenza (suspected)', '410501', 3, 'critical', 'poultry', 10],
  ['Classical Swine Fever', '411006', 6, 'high', 'pig', 6],
  ['Fowl Pox', '411036', 48, 'medium', 'poultry', 3]
];

async function main() {
  const client = new MongoClient(process.env.CONNECTION_STRING);
  await client.connect();
  const db = client.db(process.env.DB_NAME || undefined);

  let farmer = await db.collection('farmer').findOne({ 'personal_details.phone': PHONE });
  if (!farmer) {
    if (phoneArg > -1) throw new Error(`No farmer with phone ${PHONE}. Register first.`);
    farmer = { ...FARMER, password: await bcrypt.hash(PASSWORD, 10), createdAt: day(60) };
    farmer._id = (await db.collection('farmer').insertOne(farmer)).insertedId;
  }

  await db.collection('activitylogs').deleteMany({ farmer_id: farmer._id });
  await db.collection('activitylogs').insertMany(LOGS.map(([daysAgo, time, activity_type, fields]) => {
    const isVisit = activity_type.endsWith('_entry');
    const activity_json = isVisit
      ? { ...fields, entry_date: iso(daysAgo), entry_time: time, exit_date: iso(daysAgo) }
      : { ...fields, [activity_type === 'inventory_log' ? 'date_of_purchase' : 'date']: iso(daysAgo), ...(activity_type !== 'inventory_log' && { time }) };
    const metrics = calculateMetricsFromActivityJson(activity_type, activity_json);
    const description = activity_type === 'inventory_log'
      ? `Purchased ${fields.quantity_of_purchase} of ${fields.name_of_product} from ${fields.source_of_purchase}`
      : metrics.description;
    const [hour, minute] = time.split(':').map(Number);
    const entryDate = day(daysAgo);
    entryDate.setHours(hour, minute, 0, 0);
    return {
      farmer_id: farmer._id, activity_type, value: description, description, activity_json,
      impact_score: metrics.impact_score, weight: metrics.weight, confidence: metrics.confidence,
      entryDate, entryTime: time, exitDate: isVisit ? entryDate : null, exitTime: fields.exit_time || '', meta: { location: '', quantity: 0 }
    };
  }));

  const owner = String(farmer._id);
  const readings = ENVIRONMENT.map(([temperature, humidity, water_level], i) => (
    { kind: 'environment', shed: 'poultry_shed_1', date: iso(2 - Math.floor(i / 2)), time: i % 2 ? '18:00' : '08:00', temperature, humidity, water_level }
  ));
  [['normal', 'normal'], ['normal', 'noisy_coughing'], ['huddling', 'noisy_coughing']].forEach(([activity_detected, audio_pattern], i) => {
    readings.push({ kind: 'cctv', date: iso(2 - i), time: '14:00', activity_detected }, { kind: 'microphone', date: iso(2 - i), time: '14:00', audio_pattern });
  });
  await db.collection('sensor').deleteMany({ 'sensorData.farmer_id': owner });
  await db.collection('sensor').insertMany(readings.map((reading) => ({ sensorData: { farmer_id: owner, ...reading }, createdAt: new Date() })));

  const today = iso(0);
  const done = LOGS.filter(([daysAgo]) => daysAgo === 0).map(([, , type]) => type);
  const activities = Object.fromEntries(['mortality', 'morbidity', 'footbath_disinfection', 'feed_check', 'egg_production']
    .map((type) => [type, { completed: done.includes(type), activity_id: null, completed_at: done.includes(type) ? new Date() : null }]));
  await db.collection('daily_checklist').deleteMany({ farmer_id: farmer._id });
  await db.collection('daily_checklist').insertOne({
    farmer_id: farmer._id, date: today, animal_type: farmer.species.species_type, activities,
    total_required: 5, total_completed: done.length, completion_percentage: Math.round((done.length / 5) * 100),
    checklist_completed: false, created_at: new Date(), updated_at: new Date(), completed_at: null
  });

  const vets = db.collection('vet');
  const vetPassword = await bcrypt.hash(PASSWORD, 10);
  for (const [name, lName, specialty, address, pincode, available, rating] of VETS) {
    const email = `${name.toLowerCase()}.vet@example.com`;
    await vets.updateOne({ email }, {
      $set: { name, lName, specialty, address, city: address, pincode, available, rating, contactNumber: '9000000200', role: 'vet' },
      $setOnInsert: { password: vetPassword, createdAt: new Date() }
    }, { upsert: true });
  }

  const reports = db.collection('sosdiseasealerts');
  await reports.deleteMany({ source: SEED });
  await reports.insertMany(REPORTS.map(([problem_reported, pincode, daysAgo, severity, farm_type, riskImpactScore]) => (
    { problem_reported, pincode, severity, farm_type, riskImpactScore, user_id: String(new ObjectId()), reported_date: day(daysAgo), source: SEED }
  )));

  const mine = { farmer_id: owner, source: SEED };
  await db.collection('cctvalert').deleteMany(mine);
  await db.collection('cctvalert').insertMany([
    { ...mine, alertType: 'Huddling', alertDesc: 'Birds stayed close together in shed 1 for more than 15 frames.', riskImpactScore: 4, createdAt: day(0) },
    { ...mine, alertType: 'Vehicle Entry', alertDesc: 'Feed vehicle MH 14 BK 2093 entered without disinfection.', riskImpactScore: 5, createdAt: day(4) }
  ]);
  await db.collection('diseaseconcern').deleteMany(mine);
  await db.collection('diseaseconcern').insertOne({
    ...mine, category: 'Respiratory illness', severity: 'Medium', notes: 'Coughing and nasal discharge in shed 1.', shed: 'poultry_shed_1',
    count: 14, symptoms: ['coughing', 'nasal discharge'], riskImpactScore: 5, createdAt: day(1)
  });

  console.log(`Seeded farm of ${farmer.personal_details.name} (${PHONE})`);
  await client.close();
}

main().catch((error) => {
  console.error('Seeding failed:', error.message);
  process.exit(1);
});

const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
  const Sensor = require("../models/Sensor");
  const WhatsappNotification = require ("../helper/WhatsappNotification");
const jwt = require("jsonwebtoken");

let alerted = false;
let counter = 0;

exports.createSensor = async function(req, res){
  let sensor = new Sensor(req.body)
 let sensorDoc = await sensor.createSensor();
 console.log(req.body);
  sensorData = req.body;
 if( !alerted && (sensorData.temperature > 35 || sensorData.humidity > 60 || sensorData.water_level_cm < 10)){
console.log("Alert: Temperature is too high");
  //send alert to farmer c
  console.log("Alert sent to farmer on whats app");
   
  let whatsappNotification = new WhatsappNotification("919930990504", `Alert: Temperature: ${sensorData.temperature} and Humidity: ${sensorData.humidity} and Water Level: ${sensorData.water_level_cm} `);
  whatsappNotification.sendWhatsappNotification();
  alerted = true;
  counter++;
 }

 if(counter > 100){
  alerted = false;
  counter = 0;
 }
 //@divam Implementyour alert api here.
 //dummy data (Console)
//  {
//   temperature: 26,
//   humidity: 57,
//   distance_cm: 3.7,
//   water_level_cm: 21.3
// }
 new JsonResponse(req, res).jsonSuccess(sensorDoc, "Created")
}

exports.getById = async function (req, res) {
  let sensor = new Sensor ()
let sensorDoc = await sensor.getById(req.params.id)
new JsonResponse(req, res).jsonSuccess(sensorDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.updateById = async function (req, res) {
  let sensor = new Sensor();
  let sensorDoc = await sensor.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(sensorDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.getAllSensors = async function (req, res) {
  let sensor = new Sensor ()
let sensors = await sensor.getAllSensors()
new JsonResponse(req, res).jsonSuccess(sensors, new Messages().SUCCESSFULLY_RECEIVED)
return sensors
}

exports.deleteById = async function (req, res) {
  let sensor = new Sensor ();
await sensor.deleteById()
new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}

exports.getMySheds = async function (req, res) {
  const sheds = await new Sensor().getLatestBySheds(String(req.apiUser._id));
  const data = sheds.map(({ _id, reading }) => ({
    shed: _id || 'shed',
    temperature: reading.temperature,
    humidity: reading.humidity,
    water_level: reading.water_level,
    measured_at: `${reading.date} ${reading.time}`
  }));
  new JsonResponse(req, res).jsonSuccess(data, new Messages().SUCCESSFULLY_RECEIVED);
};

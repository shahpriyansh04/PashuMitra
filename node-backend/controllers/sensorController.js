const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
  const Sensor = require("../models/Sensor");
const jwt = require("jsonwebtoken");

exports.createSensor = async function(req, res){
  let sensor = new Sensor(req.body)
 let sensorDoc = await sensor.createSensor();
 console.log(req.body);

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
const bcrypt = require("bcryptjs");
const Messages = require("../constants/Message");
const TryCatch = require("../helper/TryCatch");
const { ObjectId } = require('mongodb');
const sensorsCollection = require("../db").db().collection("sensor");

let Sensor = function (data) {
  this.data = data;
  this.errors = [];
};

Sensor.prototype.cleanUp = function () {
  // get rid of any bogus properties
  this.data = {
      
sensorData: this.data.sensorData,

//predfined start
    createdAt: new Date(),
//predefined end
  };
};

Sensor.prototype.createSensor = async function(){
  this.cleanUp()
 const sensorDoc = await sensorsCollection.insertOne(this.data);
  return sensorDoc
}
              
Sensor.prototype.getById = async function (id){
  let sensorDoc = await sensorsCollection.findOne({_id: new ObjectId(id)})
  return sensorDoc
}

Sensor.prototype.updateById = async function (id, data) {
  let sensorDoc = await sensorsCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        ...data,
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    }
  );

  return sensorDoc;
};

Sensor.prototype.getAllSensors = async function (){
  let sensorDoc = await sensorsCollection.find({}).toArray()
  return sensorDoc
}

Sensor.prototype.deleteById = async function (id){
 await sensorsCollection.deleteOne({_id: new ObjectId(id)})
  return 
}

module.exports = Sensor;
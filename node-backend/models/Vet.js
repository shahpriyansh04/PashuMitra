const bcrypt = require("bcryptjs");
const Messages = require("../constants/Message");
const TryCatch = require("../helper/TryCatch");
const { ObjectId } = require('mongodb');
const vetsCollection = require("../db").db().collection("vet");

let Vet = function (data) {
  this.data = data;
  this.errors = [];
};

Vet.prototype.cleanUp = function () {
  // get rid of any bogus properties
  this.data = {
    //predfined start
    name: this.data.name,
    lName: this.data.lName,
    email: this.data.email.trim().toLowerCase(),
    password: this.data.password,
    contactNumber: this.data.contactNumber,
    address: this.data.address,
    city: this.data.city,
    pincode: this.data.pincode,
    specialty: this.data.specialty,
    role: "vet",
    createdAt: new Date(),
//predefined end

  };
};

Vet.prototype.login = async function () {
  let attemptedUser = await vetsCollection.findOne({ email: this.data.email });
  this.cleanUp();
  if (
    attemptedUser &&
    bcrypt.compareSync(this.data.password, attemptedUser.password)
  ) {
    this.data = attemptedUser;
    return true;
  } else {
    return false;
  }
};

Vet.prototype.register =async function  () {
    this.cleanUp();
 
      let salt = bcrypt.genSaltSync(10);
      this.data.password = bcrypt.hashSync(this.data.password, salt);
      const { insertedId } = await vetsCollection.insertOne(this.data);
      this.data._id = insertedId;
      return true
    
};

Vet.prototype.findByEmail = async function (email) {
  let vetDoc = await vetsCollection.findOne({ email: email })
  return vetDoc
     
};

Vet.prototype.doesEmailExist = async function (email) {
 
    let vet = await vetsCollection.findOne({ email: email });
    if (vet) {
      return true;
    } else {
      return false;
    }
  }

Vet.prototype.getById = async function (id){
  let vetDoc = await vetsCollection.findOne({_id: new ObjectId(id)}, { projection: { password: 0 } })
  return vetDoc
}

Vet.prototype.updateById = async function (id, data) {
  let vetDoc = await vetsCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "vet",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return vetDoc;
};

Vet.prototype.updateByEmail = async function (email, data) {
  let vetDoc = await vetsCollection.findOneAndUpdate(
    { email: email },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "vet",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return vetDoc;
};


Vet.prototype.getAllVets = async function (){
  let vetDoc = await vetsCollection.find({}, { projection: { password: 0 } }).toArray()
  return vetDoc
}

Vet.prototype.deleteById = async function (id){
 await vetsCollection.deleteOne({_id: new ObjectId(id)})
  return 
}

module.exports = Vet;
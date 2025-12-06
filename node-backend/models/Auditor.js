const bcrypt = require("bcryptjs");
const Messages = require("../constants/Message");
const TryCatch = require("../helper/TryCatch");
const { ObjectId } = require('mongodb');
const auditorsCollection = require("../db").db().collection("auditor");

let Auditor = function (data) {
  this.data = data;
  this.errors = [];
};

Auditor.prototype.cleanUp = function () {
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
    role: "auditor",
    createdAt: new Date(),
//predefined end

  };
};

Auditor.prototype.login = async function () {
  let attemptedUser = await auditorsCollection.findOne({ email: this.data.email });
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

Auditor.prototype.register =async function  () {
    this.cleanUp();
 
      let salt = bcrypt.genSaltSync(10);
      this.data.password = bcrypt.hashSync(this.data.password, salt);
      await auditorsCollection.insertOne(this.data);
      return true
    
};

Auditor.prototype.findByEmail = async function (email) {
  let auditorDoc = await auditorsCollection.findOne({ email: email })
  return auditorDoc
     
};

Auditor.prototype.doesEmailExist = async function (email) {
 
    let auditor = await auditorsCollection.findOne({ email: email });
    if (auditor) {
      return true;
    } else {
      return false;
    }
  }

Auditor.prototype.getById = async function (id){
  let auditorDoc = await auditorsCollection.findOne({_id: new ObjectId(id)})
  return auditorDoc
}

Auditor.prototype.updateById = async function (id, data) {
  let auditorDoc = await auditorsCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "auditor",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return auditorDoc;
};

Auditor.prototype.updateByEmail = async function (email, data) {
  let auditorDoc = await auditorsCollection.findOneAndUpdate(
    { email: email },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "auditor",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return auditorDoc;
};


Auditor.prototype.getAllAuditors = async function (){
  let auditorDoc = await auditorsCollection.find({}).toArray()
  return auditorDoc
}

Auditor.prototype.deleteById = async function (id){
 await auditorsCollection.deleteOne({_id: new ObjectId(id)})
  return 
}

module.exports = Auditor;
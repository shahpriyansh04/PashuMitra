const bcrypt = require("bcryptjs");
const Messages = require("../constants/Message");
const TryCatch = require("../helper/TryCatch");
const { ObjectId } = require('mongodb');
const dummyusersCollection = require("../db").db().collection("dummyuser");

let DummyUser = function (data) {
  this.data = data;
  this.errors = [];
};

DummyUser.prototype.cleanUp = function () {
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
    role: "dummyuser",
    createdAt: new Date(),
//predefined end
gender: this.data.gender,

  };
};

DummyUser.prototype.login = async function () {
  let attemptedUser = await dummyusersCollection.findOne({ email: this.data.email });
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

DummyUser.prototype.register =async function  () {
    this.cleanUp();
 
      let salt = bcrypt.genSaltSync(10);
      this.data.password = bcrypt.hashSync(this.data.password, salt);
      await dummyusersCollection.insertOne(this.data);
      return true
    
};

DummyUser.prototype.findByEmail = async function (email) {
  let dummyuserDoc = await dummyusersCollection.findOne({ email: email })
  return dummyuserDoc
     
};

DummyUser.prototype.doesEmailExist = async function (email) {
 
    let dummyuser = await dummyusersCollection.findOne({ email: email });
    if (dummyuser) {
      return true;
    } else {
      return false;
    }
  }

DummyUser.prototype.getById = async function (id){
  let dummyuserDoc = await dummyusersCollection.findOne({_id: new ObjectId(id)})
  return dummyuserDoc
}

DummyUser.prototype.updateById = async function (id, data) {
  let dummyuserDoc = await dummyusersCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "dummyuser",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return dummyuserDoc;
};

DummyUser.prototype.updateByEmail = async function (email, data) {
  let dummyuserDoc = await dummyusersCollection.findOneAndUpdate(
    { email: email },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "dummyuser",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return dummyuserDoc;
};


DummyUser.prototype.getAllDummyUsers = async function (){
  let dummyuserDoc = await dummyusersCollection.find({}).toArray()
  return dummyuserDoc
}

DummyUser.prototype.deleteById = async function (id){
 await dummyusersCollection.deleteOne({_id: new ObjectId(id)})
  return 
}

module.exports = DummyUser;
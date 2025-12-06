const bcrypt = require("bcryptjs");
const Messages = require("../constants/Message");
const TryCatch = require("../helper/TryCatch");
const { ObjectId } = require('mongodb');
const cleanersCollection = require("../db").db().collection("cleaner");

let Cleaner = function (data) {
  this.data = data;
  this.errors = [];
};

Cleaner.prototype.cleanUp = function () {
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
    role: "cleaner",
    createdAt: new Date(),
//predefined end

  };
};

Cleaner.prototype.login = async function () {
  let attemptedUser = await cleanersCollection.findOne({ email: this.data.email });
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

Cleaner.prototype.register =async function  () {
    this.cleanUp();
 
      let salt = bcrypt.genSaltSync(10);
      this.data.password = bcrypt.hashSync(this.data.password, salt);
      await cleanersCollection.insertOne(this.data);
      return true
    
};

Cleaner.prototype.findByEmail = async function (email) {
  let cleanerDoc = await cleanersCollection.findOne({ email: email })
  return cleanerDoc
     
};

Cleaner.prototype.doesEmailExist = async function (email) {
 
    let cleaner = await cleanersCollection.findOne({ email: email });
    if (cleaner) {
      return true;
    } else {
      return false;
    }
  }

Cleaner.prototype.getById = async function (id){
  let cleanerDoc = await cleanersCollection.findOne({_id: new ObjectId(id)})
  return cleanerDoc
}

Cleaner.prototype.updateById = async function (id, data) {
  let cleanerDoc = await cleanersCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "cleaner",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return cleanerDoc;
};

Cleaner.prototype.updateByEmail = async function (email, data) {
  let cleanerDoc = await cleanersCollection.findOneAndUpdate(
    { email: email },
    {
      $set: {
        name: data.name,
        lName: data.lName,
        email: data.email,
        contactNumber: data.contactNumber,
        address: data.address,
        city: data.city,
        role: "cleaner",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  return cleanerDoc;
};


Cleaner.prototype.getAllCleaners = async function (){
  let cleanerDoc = await cleanersCollection.find({}).toArray()
  return cleanerDoc
}

Cleaner.prototype.deleteById = async function (id){
 await cleanersCollection.deleteOne({_id: new ObjectId(id)})
  return 
}

module.exports = Cleaner;
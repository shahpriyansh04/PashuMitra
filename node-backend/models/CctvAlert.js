const bcrypt = require("bcryptjs");
                const Messages = require("../constants/Message");
                const TryCatch = require("../helper/TryCatch");
                const { ObjectId } = require('mongodb');
                const cctvalertsCollection = require("../db").db().collection("cctvalert");
                
                let CctvAlert = function (data) {
                  this.data = data;
                  this.errors = [];
                };
                
                CctvAlert.prototype.cleanUp = function () {
                  // get rid of any bogus properties
                  this.data = {
                      
                alertType: this.data.alertType,
                alertDesc: this.data.alertDesc,
                riskImpactScore: Number(this.data.riskImpactScore),
                farmer_id: this.data.farmer_id,
                //predfined start
                createdAt: new Date(),
                //predefined end
                  };
                };

                CctvAlert.prototype.createCctvAlert = async function(){
                  this.cleanUp()
                 const cctvalertDoc = await cctvalertsCollection.insertOne(this.data);
                  return cctvalertDoc
                }
                              
                CctvAlert.prototype.getById = async function (id){
                  let cctvalertDoc = await cctvalertsCollection.findOne({_id: new ObjectId(id)})
                  return cctvalertDoc
                }

                CctvAlert.prototype.updateById = async function (id, data) {
                  let cctvalertDoc = await cctvalertsCollection.findOneAndUpdate(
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

                  return cctvalertDoc;
                };
                
                CctvAlert.prototype.getAllCctvAlerts = async function (){
                  let cctvalertDoc = await cctvalertsCollection.find({}).toArray()
                  return cctvalertDoc
                }
                
                CctvAlert.prototype.deleteById = async function (id){
                 await cctvalertsCollection.deleteOne({_id: new ObjectId(id)})
                  return 
                }
                
                module.exports = CctvAlert;
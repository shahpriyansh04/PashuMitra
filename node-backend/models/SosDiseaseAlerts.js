const bcrypt = require("bcryptjs");
                const Messages = require("../constants/Message");
                const TryCatch = require("../helper/TryCatch");
                const { ObjectId } = require('mongodb');
                const sosdiseasealertssCollection = require("../db").db().collection("sosdiseasealerts");
                
                let SosDiseaseAlerts = function (data) {
                  this.data = data;
                  this.errors = [];
                };
                
                SosDiseaseAlerts.prototype.cleanUp = function () {
                  // get rid of any bogus properties
                  this.data = {
                      
                    problem_reported: this.data.diseaseType,
                    farm_type: this.data.speciesType,
                    pincode: this.data.pincode,
                    severity: this.data.severity,
                    user_id: this.data.reportedBy,
                    riskImpactScore: Number(this.data.riskImpactScore),
                //predfined start
                    reported_date: new Date(),
                //predefined end
                  };
                };

                SosDiseaseAlerts.prototype.createSosDiseaseAlerts = async function(){
                  this.cleanUp()
                 const sosdiseasealertsDoc = await sosdiseasealertssCollection.insertOne(this.data);
                  return sosdiseasealertsDoc
                }
                              
                SosDiseaseAlerts.prototype.getById = async function (id){
                  let sosdiseasealertsDoc = await sosdiseasealertssCollection.findOne({_id: new ObjectId(id)})
                  return sosdiseasealertsDoc
                }

                SosDiseaseAlerts.prototype.updateById = async function (id, data) {
                  let sosdiseasealertsDoc = await sosdiseasealertssCollection.findOneAndUpdate(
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

                  return sosdiseasealertsDoc;
                };
                
                SosDiseaseAlerts.prototype.getAllSosDiseaseAlerts = async function (){
                  let sosdiseasealertsDoc = await sosdiseasealertssCollection.find({}).toArray()
                  return sosdiseasealertsDoc
                }
                
                SosDiseaseAlerts.prototype.deleteById = async function (id){
                 await sosdiseasealertssCollection.deleteOne({_id: new ObjectId(id)})
                  return 
                }
                
                module.exports = SosDiseaseAlerts;
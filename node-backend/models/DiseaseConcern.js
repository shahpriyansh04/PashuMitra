const bcrypt = require("bcryptjs");
                const Messages = require("../constants/Message");
                const TryCatch = require("../helper/TryCatch");
                const { ObjectId } = require('mongodb');
                const diseaseconcernsCollection = require("../db").db().collection("diseaseconcern");
                
                let DiseaseConcern = function (data) {
                  this.data = data;
                  this.errors = [];
                };
                
                DiseaseConcern.prototype.cleanUp = function () {
                  // get rid of any bogus properties
                  this.data = {
                      
                category: this.data.category,
severity: this.data.severity,
notes: this.data.notes,
shed: this.data.shed,
count: this.data.count,
symptoms: this.data.symptoms,
riskImpactScore: Number(this.data.riskImpactScore),

                //predfined start
                    createdAt: new Date(),
                //predefined end
                  };
                };

                DiseaseConcern.prototype.createDiseaseConcern = async function(){
                  this.cleanUp()
                 const diseaseconcernDoc = await diseaseconcernsCollection.insertOne(this.data);
                  return diseaseconcernDoc
                }
                              
                DiseaseConcern.prototype.getById = async function (id){
                  let diseaseconcernDoc = await diseaseconcernsCollection.findOne({_id: new ObjectId(id)})
                  return diseaseconcernDoc
                }

                DiseaseConcern.prototype.updateById = async function (id, data) {
                  let diseaseconcernDoc = await diseaseconcernsCollection.findOneAndUpdate(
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

                  return diseaseconcernDoc;
                };
                
                DiseaseConcern.prototype.getAllDiseaseConcerns = async function (){
                  let diseaseconcernDoc = await diseaseconcernsCollection.find({}).toArray()
                  return diseaseconcernDoc
                }
                
                DiseaseConcern.prototype.deleteById = async function (id){
                 await diseaseconcernsCollection.deleteOne({_id: new ObjectId(id)})
                  return 
                }
                
                module.exports = DiseaseConcern;
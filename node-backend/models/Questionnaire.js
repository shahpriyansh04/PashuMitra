const bcrypt = require("bcryptjs");
                const Messages = require("../constants/Message");
                const TryCatch = require("../helper/TryCatch");
                const { ObjectId } = require('mongodb');
                const questionnairesCollection = require("../db").db().collection("questionnaire");
                
                let Questionnaire = function (data) {
                  this.data = data;
                  this.errors = [];
                };
                
                Questionnaire.prototype.cleanUp = function () {
                  // get rid of any bogus properties
                  this.data = {
                      
                text: this.data.text,
documentRef: this.data.documentRef,
weight: Number(this.data.weight),
userChoice: this.data.userChoice,

                //predfined start
                    createdAt: new Date(),
                //predefined end
                  };
                };

                Questionnaire.prototype.createQuestionnaire = async function(){
                  this.cleanUp()
                 const questionnaireDoc = await questionnairesCollection.insertOne(this.data);
                  return questionnaireDoc
                }
                              
                Questionnaire.prototype.getById = async function (id){
                  let questionnaireDoc = await questionnairesCollection.findOne({_id: new ObjectId(id)})
                  return questionnaireDoc
                }

                Questionnaire.prototype.updateById = async function (id, data) {
                  let questionnaireDoc = await questionnairesCollection.findOneAndUpdate(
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

                  return questionnaireDoc;
                };
                
                Questionnaire.prototype.getAllQuestionnaires = async function (){
                  let questionnaireDoc = await questionnairesCollection.find({}).toArray()
                  return questionnaireDoc
                }
                
                Questionnaire.prototype.deleteById = async function (id){
                 await questionnairesCollection.deleteOne({_id: new ObjectId(id)})
                  return 
                }
                
                module.exports = Questionnaire;
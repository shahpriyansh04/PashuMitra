const bcrypt = require("bcryptjs");
                const Messages = require("../constants/Message");
                const TryCatch = require("../helper/TryCatch");
                const { ObjectId } = require('mongodb');
                const blogsCollection = require("../db").db().collection("blog");
                
                let Blog = function (data) {
                  this.data = data;
                  this.errors = [];
                };
                
                Blog.prototype.cleanUp = function () {
                  // get rid of any bogus properties
                  this.data = {
                      
                title: this.data.title,
bdy: this.data.bdy,

                //predfined start
                    createdAt: new Date(),
                //predefined end
                  };
                };

                Blog.prototype.createBlog = async function(){
                  this.cleanUp()
                 const blogDoc = await blogsCollection.insertOne(this.data);
                  return blogDoc
                }
                              
                Blog.prototype.getById = async function (id){
                  let blogDoc = await blogsCollection.findOne({_id: new ObjectId(id)})
                  return blogDoc
                }

                Blog.prototype.updateById = async function (id, data) {
                  let blogDoc = await blogsCollection.findOneAndUpdate(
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

                  return blogDoc;
                };
                
                Blog.prototype.getAllBlogs = async function (){
                  let blogDoc = await blogsCollection.find({}).toArray()
                  return blogDoc
                }
                
                Blog.prototype.deleteById = async function (id){
                 await blogsCollection.deleteOne({_id: new ObjectId(id)})
                  return 
                }
                
                module.exports = Blog;
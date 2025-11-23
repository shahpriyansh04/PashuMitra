const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
  const Blog = require("../models/Blog");
const jwt = require("jsonwebtoken");

exports.createBlog = async function(req, res){
  let blog = new Blog(req.body)
 let blogDoc = await blog.createBlog();
 new JsonResponse(req, res).jsonSuccess(blogDoc, "Created")
}

exports.getById = async function (req, res) {
  let blog = new Blog ()
let blogDoc = await blog.getById(req.params.id)
new JsonResponse(req, res).jsonSuccess(blogDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.updateById = async function (req, res) {
  let blog = new Blog();
  let blogDoc = await blog.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(blogDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.getAllBlogs = async function (req, res) {
  let blog = new Blog ()
let blogs = await blog.getAllBlogs()
new JsonResponse(req, res).jsonSuccess(blogs, new Messages().SUCCESSFULLY_RECEIVED)
return blogs
}

exports.deleteById = async function (req, res) {
  let blog = new Blog ();
await blog.deleteById()
new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}
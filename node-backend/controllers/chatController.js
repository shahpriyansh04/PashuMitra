const Messages = require("../constants/Message");
const JsonResponse = require("../helper/JsonResponse");
const Chat = require("../models/Chat");

exports.sendChat = async function(req, res){
    // the sender is always the signed-in user
    let chat = new Chat({ ...req.body, senderId: req.apiUser._id });
    await chat.sendChat();
    new JsonResponse(req, res).jsonSuccess("sent", new Messages().SUCCESSFULLY_RECEIVED)
}

exports.getChatConvo = async function(req, res){
    
    if (![req.params.id, req.params.chatContactId].includes(String(req.apiUser._id))) {
        res.locals.data = { isValid: false };
        res.locals.message = 'You can only read your own chats';
        res.locals.status_code = 403;
        return new JsonResponse(req, res).jsonError();
    }
    let chat = new Chat();
   let chats = await chat.getChatConvo(req.params.id, req.params.chatContactId);
   new JsonResponse(req, res).jsonSuccess(chats, new Messages().SUCCESSFULLY_RECEIVED)

}
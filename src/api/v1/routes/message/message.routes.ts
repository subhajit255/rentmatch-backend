import express from "express";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import { getMessages, markAsRead, sendMessage, getChatusersList } from "../../controllers/Message/message.controller";
import { toggleMuteChat, toggleBlockChat, getChatPreferences, getBlockedUsersList } from "../../controllers/Chat/Chat.controller";
const router = express.Router();


// router.route("/add").post(generalAuth, addMessage);
// router.route("/list/:toUserId?").get(generalAuth, listMessage);

//send message socket.io
router.route('/list/:userId').get(generalAuth, getMessages);
router.route('/add').post(generalAuth, sendMessage);
router.route('/:messageId/read').patch(generalAuth, markAsRead);
router.route('/chat-users-list').get(generalAuth, getChatusersList);
router.route('/mute').post(generalAuth, toggleMuteChat);
router.route('/block').post(generalAuth, toggleBlockChat);
router.route('/preferences/:targetUserId?').get(generalAuth, getChatPreferences);
router.route('/blocked-users').get(generalAuth, getBlockedUsersList);

module.exports = router;
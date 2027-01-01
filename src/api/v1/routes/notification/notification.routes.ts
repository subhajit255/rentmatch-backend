import express from "express";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import {
	notificationList,
	notificationMarkAsRead,
	notificationUpdateStatus,
	registerFcmToken,
	removeFcmToken
} from "../../controllers/notification/notification.controller";

const router = express.Router();

// Notification listing & read/unread status
router.route("/list/:page?/:limit?").get(generalAuth, notificationList);
router.route("/send-notifaction-list/:page?/:limit?").get(generalAuth, notificationList);
router.route("/notifaction-mark-as-read/:memberId?").patch(generalAuth, notificationMarkAsRead);
router.route("/update-status/:id").patch(generalAuth, notificationUpdateStatus);

// Firebase Cloud Messaging (Web + Android + iOS) device tokens
router.route("/register-token").post(generalAuth, registerFcmToken);
router.route("/remove-token").delete(generalAuth, removeFcmToken);

module.exports = router;

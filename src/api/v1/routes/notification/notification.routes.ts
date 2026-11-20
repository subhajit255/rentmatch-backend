import express from "express";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import {
	notificationList,
	// notificationStatus, 
	notificationMarkAsRead
} from "../../controllers/notification/notification.controller";

const router = express.Router();

module.exports = router; // Exporting the router
//make a route for update status notification
router.route("/send-notifaction-list/:page?/:limit?").get(generalAuth, notificationList);
// router.route("/update-status-notification/:id?").patch(generalAuth, notificationStatus);
router.route("/notifaction-mark-as-read/:memberId").patch(generalAuth, notificationMarkAsRead);


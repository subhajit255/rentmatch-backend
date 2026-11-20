import express from "express";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import {
	getProfile, memberList, updateProfile, updateProfileImage,
	memberManagementDetails, memberManagementPropertyList,
	memberPropertydetails,
	memberManagementPostList,
	memberManagementPostDetails,
	memberManagementChatList,
	memberManagementChatDetails,
	memberManagementScheduleList,
	userStatusUpdate,
} from "../../controllers/userManagment/userManagment.controller";
import { upload } from "../../../../middlewares/multer.middleware";
import groupOwnerAuth from "../../../../middlewares/auth/groupOwnerAuth.middleware";
const router = express.Router();

router.route("/get-profile").get(generalAuth, getProfile);
router.route("/update-profile").put(generalAuth, updateProfile);
router.route("/update-profile-image").put(generalAuth, upload.fields([{ name: "profileImages", maxCount: 1 }]), updateProfileImage);

// router.route("/list/:role/:page?/:limit?").get(generalAuth, memberList);

// Users Management
router.route("/status-update/:role/:uid").get(groupOwnerAuth, userStatusUpdate);
router.route("/list/:role/:page?/:limit?").get(groupOwnerAuth, memberList);
router.route("/member-details/:uid").get(groupOwnerAuth, memberManagementDetails);
router.route("/member-property-list/:uid/:page?/:limit?/").get(groupOwnerAuth, memberManagementPropertyList);
router.route("/member-property-list-details/:propertyId").get(groupOwnerAuth, memberPropertydetails);
router.route("/member-post-list/:uid/:page?/:limit?").get(groupOwnerAuth, memberManagementPostList);
router.route("/member-post-list-details/:postId").get(groupOwnerAuth, memberManagementPostDetails);

//chat list
router.route("/member-chat-list/:userObjectId").get(groupOwnerAuth, memberManagementChatList);
router.route("/member-chat-details/:sid/:rid").get(groupOwnerAuth, memberManagementChatDetails);

//Schedule
router.route("/member-schedule-list/:uid/:page?/:limit?").get(groupOwnerAuth, memberManagementScheduleList);
module.exports = router;

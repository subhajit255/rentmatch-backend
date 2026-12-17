import express from "express";
import { upload } from "../../../../middlewares/multer.middleware";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import groupOwnerAuth from "../../../../middlewares/auth/groupOwnerAuth.middleware";
import { submitUserReport, listUserReports, reviewUserReport } from "../../controllers/Chat/Chat.controller";
import { acceptRejectpropertyRequest, addProperty, saveDraftProperty, scanPropertyImages, adminPropertyList, adminVerifyProperty, addWishlistProperty, deleteProperty, detailsProperty, exploerPropertyList, listProperty, listWishlistProperty, propertyDocumentUpdate, propertyMasterCreate, propertyMasterDelete, propertyMasterList, propertyRecivedRequest, propertyRecivedRequestDetails, propertyWiseRecivedRequest, removeWishlistProperty, setRentalAvailability, updateProperty, listcategoryWishlistProperty, listExploerProperty } from "../../controllers/PropertyManagment/Property.controller";
import { postDetails, postList, recivedpostRequestList, recivedpostRequestDetails,
	tenantInvitations, sendpostRequest, acceptRejectPostRequest, savePostAdd, savePostList, savePostRemove } from "../../controllers/PropeatyPostManagment/PropeatyPostManagment.controller";
import { listSubscription } from "../../controllers/GroupOwner/subscription/subscription.controller";
import { memberCreateSubscription, verifySubscriptionPaymentViaStripe, cancelMemberSubscription, getMemberSubscriptionHistory } from "../../controllers/subscription/memberSubscription.controller";
import generalGuestAuth from "../../../../middlewares/auth/generalGuestAuth.middleware";
import {
	createSchedule,
	scheduleList,
	scheduleDetails,
	deleteSchedule,
	updateSchedule,
	scheduleByProperty,
	scheduleByVisitor,
	scheduleAcceptedRejected,
	scheduleListDatewise
} from "../../controllers/schedule/scheduleManagment.controller";
import { featureFeedbackUpdate, sendFeedback, sendFeedbackList } from "../../controllers/cms/cms/cms.controller";
import { addAction, createTicket, deleteTicket, getTicket, getTickets, updateTicket } from "../../controllers/common/common.controller";
import { changePassword } from "../../controllers/userManagment/userManagment.controller";
const router = express.Router();

router.route("/property/add").post(generalAuth, addProperty);
router.route("/property/save-draft").post(generalAuth, saveDraftProperty);
router.route("/property/scan-images").post(generalAuth, upload.array("images", 20), scanPropertyImages);
router.route("/property/document-update").post(generalAuth, upload.fields([{ name: "images", maxCount: 5 }, { name: "videos", maxCount: 1 }, { name: "floor_plans", maxCount: 5 }]), propertyDocumentUpdate);

//fillter
// router.route("/property/filter/:page?/:limit?").get(generalAuth, filterWishlistProperty);

//property create wise list
router.route("/property/list/:page?/:limit?").get(generalAuth, listProperty);
router.route("/property/details/:id?").get(generalAuth, detailsProperty);
router.route("/property/:id?").put(generalAuth, upload.fields([{ name: "images", maxCount: 5 }, { name: "videos", maxCount: 1 }, { name: "floor_plans", maxCount: 5 }]), updateProperty);
router.route("/property/:id?").delete(generalAuth, deleteProperty);
router.route("/property/set-rental-availability/:id?").get(generalAuth, setRentalAvailability);

//wishlist property
router.route("/property/add-wishlist").post(generalAuth, addWishlistProperty);
router.route("/property/show-wishlist/:page?/:limit?/:id?").get(generalAuth, listWishlistProperty);
router.route("/property/remove-wishlist/:id?").delete(generalAuth, removeWishlistProperty);
router.route("/property/show-category-wishlist/:page?/:limit?").get(generalAuth, listcategoryWishlistProperty);

//exploer property 
router.route("/property/list-exploer").get(generalAuth, listExploerProperty);
router.route("/property/exploer/:page?/:limit?").get(generalAuth, exploerPropertyList);
// router.route("/property/search/:page?/:limit?").get(generalGuestAuth, searchPropertyList);
router.route("/property/recived-request/:page?/:limit?").get(generalAuth, propertyRecivedRequest);
router.route("/property/property-wise-request/:pid?/:page?/:limit?").get(generalAuth, propertyWiseRecivedRequest);
router.route("/property/recived-request-details/:id?").get(generalAuth, propertyRecivedRequestDetails);
router.route("/property/accept-reject-send-request").patch(generalAuth, acceptRejectpropertyRequest);

//Subscription 
router.route("/subcription/list/:roel_type?").get(listSubscription);
router.route("/subcription/member-subscribe").post(generalAuth, memberCreateSubscription);
router.route("/subcription/verify-subscribe").patch(generalAuth, verifySubscriptionPaymentViaStripe);
router.route("/subcription/cancel-subscribe").patch(generalAuth, cancelMemberSubscription);
router.route("/subcription/history").get(generalAuth, getMemberSubscriptionHistory);

// schedule
router.route("/schedule/create").post(generalAuth, createSchedule);
router.route("/schedule/list/:type?").get(generalAuth, scheduleList);
router.route("/schedule/details/:id?").get(generalAuth, scheduleDetails);
router.route("/schedule/date-wise/:date?").get(generalAuth, scheduleListDatewise);
router.route("/schedule/:id?").delete(generalAuth, deleteSchedule);
router.route("/schedule/:id?").put(generalAuth, updateSchedule);
router.route("/schedule/property/:id?").get(generalAuth, scheduleByProperty);
router.route("/schedule/visitor/:visitorId?").get(generalAuth, scheduleByVisitor);
router.route("/schedule/accept-reject/:id?").patch(generalAuth, scheduleAcceptedRejected);

// ********************************************************************************
//Property post for [landlord, propatyManager, groupOwner]
router.route("/post/list/:page?/:limit?").get(generalGuestAuth, postList);
router.route("/post/details/:id?").get(generalAuth, postDetails);
router.route("/post/send-request").post(generalAuth, sendpostRequest);
router.route("/post/accept-reject-send-request").patch(generalAuth, acceptRejectPostRequest);
router.route("/post/recived-request/:page?/:limit?/:postid?").get(generalAuth, recivedpostRequestList);
router.route("/post/recived-request-details/:id?").get(generalAuth, recivedpostRequestDetails);
router.route("/post/tenant-invitations").get(generalAuth, tenantInvitations);

//save post
router.route("/post/wishlist").post(generalAuth, savePostAdd);
router.route("/post/wishlist").get(generalAuth, savePostList);
router.route("/post/wishlist/:postId").delete(generalAuth, savePostRemove);

// router.route("/post/wishlist").post(generalAuth, savePost);
// router.route("/post/recived-request/:page?/:limit?").get(generalAuth, recivedpostRequestList);
// router.route("/post/list-filter/:page?/:limit?").get(generalGuestAuth, postListfilter);
// router.route("/post/send-request/:id?").get(generalAuth, sendpostRequest);

//master api
router.route("/property/master").post(generalAuth, propertyMasterCreate);
router.route("/property/master/:data?").get(generalAuth, propertyMasterList);
router.route("/property/master/:type?/:slug?").delete(generalAuth, propertyMasterDelete);

//Send Feedback Screen
router.route("/feedback").post(generalAuth, sendFeedback);
router.route("/feedback").get(generalAuth, sendFeedbackList);
router.route("/feature-feedback/:id").patch(generalAuth, featureFeedbackUpdate);

router.route("/feed-back").post(generalAuth, createTicket);
// the ObjectId-shaped route must come first, otherwise "/feed-back/:page?" swallows every id
router.route("/feed-back/:id([0-9a-fA-F]{24})").get(generalAuth, getTicket);
router.route("/feed-back/:page?/:limit?").get(generalAuth, getTickets);
router.route("/feed-back/:id").put(generalAuth, updateTicket);
router.route("/feed-back/status-update/:id").patch(generalAuth, addAction);
router.route("/feed-back/:id").delete(generalAuth, deleteTicket);

module.exports = router;

// User chat reports & admin moderation
router.route("/user-report/submit").post(generalAuth, submitUserReport);
router.route("/user-report/list").get(groupOwnerAuth, listUserReports);
router.route("/user-report/review/:id").patch(groupOwnerAuth, reviewUserReport);

// Admin & Superadmin property verification & approval
router.route("/property/admin/list").get(groupOwnerAuth, adminPropertyList);
router.route("/property/admin/verify/:propertyId").patch(groupOwnerAuth, adminVerifyProperty);

// Change password for all authenticated user roles
router.route("/change-password").post(generalAuth, changePassword).patch(generalAuth, changePassword);

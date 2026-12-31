import express from "express";
import groupOwnerAuth from "../../../../middlewares/auth/groupOwnerAuth.middleware";
import { createFaq, deleteFaq, listFaq, updateFaq } from "../../controllers/cms/faq/faq.controller";
import { createLegalTerms, getLegalTerms, getLegalTermsDetails } from "../../controllers/cms/privacyPolicy/privacypolicy.controller";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import { exploerPropertyList, listfeaturedProperty } from "../../controllers/PropertyManagment/Property.controller";
import { listPropertyType } from "../../controllers/GroupOwner/PropertyType/PropertyType.controller";
import { addContactUs, addWhatWeDo, cmsFeedbackList, listContactUs, listWhatWeDo, sendFeedback, sendFeedbackList } from "../../controllers/cms/cms/cms.controller";
import { group } from "console";
import { addHelpDeak, listHelpDeak } from "../../controllers/common/common.controller";
import { postList } from "../../controllers/PropeatyPostManagment/PropeatyPostManagment.controller";
import {
	registerPrelaunch,
	getPrelaunchStats,
	listPrelaunchRegistrations
} from "../../controllers/cms/prelaunch/prelaunch.controller";

const router = express.Router();
//faq Management
router.route("/faq").post(groupOwnerAuth, createFaq);
router.route("/faq/:id?").put(groupOwnerAuth, updateFaq);
router.route("/faq/:id?").delete(groupOwnerAuth, deleteFaq);
router.route("/faq/:page?/:limit?").get(listFaq);
router.route("/faq/:id?").get(listFaq);

//client feedback list
router.route("/feedback-list").get(cmsFeedbackList);

// faq Management
router.route("/policy-terms-conditions").post(groupOwnerAuth, createLegalTerms);
router.route("/policy-terms-conditions/:type?").get(getLegalTerms);
router.route("/policy-terms-conditions-details/:id?").get(getLegalTermsDetails);

//Property List
router.route("/property/featured/:page?/:limit?").get(listfeaturedProperty);

//Property type List
router.route("/property/type/:page?/:limit?").get(listPropertyType);

//send Help 
router.route("/help-deak").post(generalAuth, addHelpDeak);
router.route("/help-deak").get(generalAuth, listHelpDeak);

//Send WHAT WE DO,Screen
router.route("/what_we_do").post(groupOwnerAuth, addWhatWeDo);
router.route("/what_we_do").get(listWhatWeDo);

//Drop Us A Line
router.route("/drop_us_a_line").post(addContactUs);
router.route("/drop_us_a_line").get(groupOwnerAuth, listContactUs);
router.route("/property/exploer/:page?/:limit?").get(exploerPropertyList);
router.route("/post/list/:page?/:limit?").get(postList);

// Prelaunch Waitlist
router.route("/prelaunch/register").post(registerPrelaunch);
router.route("/prelaunch/stats").get(getPrelaunchStats);
router.route("/prelaunch/list").get(groupOwnerAuth, listPrelaunchRegistrations);

module.exports = router;


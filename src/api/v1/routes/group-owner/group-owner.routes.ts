import express from "express";
import groupOwnerAuth from "../../../../middlewares/auth/groupOwnerAuth.middleware";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";

import { createSubscription, statusUpdateSubscription, deleteSubscription, editSubscription, listSubscription, updateSubscription } from "../../controllers/GroupOwner/subscription/subscription.controller";
import { createPropertyType, deletePropertyType, editPropertyType, listPropertyType, updatePropertyType } from "../../controllers/GroupOwner/PropertyType/PropertyType.controller";
import { upload } from "../../../../middlewares/multer.middleware";
import { addfeaturedProperty, featuredPropertyList, addProperty, deleteProperty, detailsProperty, listProperty, propertyDocumentUpdate, updateProperty } from "../../controllers/PropertyManagment/Property.controller";
import { memberList } from "../../controllers/userManagment/userManagment.controller";
import { addAdmin } from "../../controllers/auth/registration/adminRegistration/adminregistration.controller";

const router = express.Router();

//Add Admin 
router.route("/add-admin").post(groupOwnerAuth, addAdmin);

//Subscription
router.route("/subscription/add").post(groupOwnerAuth, createSubscription);
router.route("/subscription/list/:roel_type?").get(groupOwnerAuth, listSubscription);
router.route("/subscription/edit/:id?").get(groupOwnerAuth, editSubscription);
router.route("/subscription/:id?").put(groupOwnerAuth, updateSubscription);
router.route("/subscription/:id?").delete(groupOwnerAuth, deleteSubscription);
router.route("/subscription-status/:id?").patch(groupOwnerAuth, statusUpdateSubscription);

//Property Type
// generalAuth, validator(validators.competitionValidator, null), upload.fields([{ name: "feature_image", maxCount: 1 }]),
// router.route("/property-type/add").post(groupOwnerAuth, upload.fields([{ name: "feature_image", maxCount: 1 }]), createPropertyType);
router.route("/property-type/add").post(groupOwnerAuth, createPropertyType);
router.route("/property-type/list").get(generalAuth, listPropertyType);
router.route("/property-type/edit/:id?").get(groupOwnerAuth, editPropertyType);
router.route("/property-type/:id?").put(groupOwnerAuth, updatePropertyType);
router.route("/property-type/:id?").delete(groupOwnerAuth, deletePropertyType);

//property add, list, details, update, delete
router.route("/property/add").post(groupOwnerAuth, addProperty);
router.route("/property/document-update").post(groupOwnerAuth, groupOwnerAuth, upload.fields([{ name: "images", maxCount: 5 }, { name: "videos", maxCount: 1 }, { name: "floor_plans", maxCount: 5 }]), propertyDocumentUpdate);
router.route("/property/list/:page?/:limit?").get(generalAuth, listProperty);
router.route("/property/details/:id?").get(generalAuth, detailsProperty);
router.route("/property/:id?").put(groupOwnerAuth, upload.fields([{ name: "images", maxCount: 5 }, { name: "videos", maxCount: 1 }, { name: "floor_plans", maxCount: 5 }]), updateProperty);
router.route("/property/:id?").delete(groupOwnerAuth, deleteProperty);

//
router.route("/property/featured").post(groupOwnerAuth, addfeaturedProperty);
router.route("/property/featured-list").get(groupOwnerAuth, featuredPropertyList);


// //chat Message management between two users
// router.route("/chat").post(generalAuth, sendFeedback);
// router.route("/chat").get(generalAuth, sendFeedbackList);

module.exports = router;
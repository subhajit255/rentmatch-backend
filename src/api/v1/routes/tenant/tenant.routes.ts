import express from "express";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import tenantAuth from "../../../../middlewares/auth/tenantAuth.middleware";
import { addWishlistProperty, listcategoryWishlistProperty, listProperty, listWishlistProperty, propertyRequestList, propertySendRequest, removeWishlistProperty } from "../../controllers/PropertyManagment/Property.controller";
import { addPost, postDelete, postDetails, postIsActive, postList, postUpdate } from "../../controllers/PropeatyPostManagment/PropeatyPostManagment.controller";
import {
	deleteUserPreference,
	getUserPreference,
	saveUserPreference
} from "../../controllers/userPreference/userPreference.controller";

const router = express.Router();

// User Preferences (from preference modal)
router
	.route("/preference")
	.get(generalAuth, getUserPreference)
	.post(generalAuth, saveUserPreference)
	.put(generalAuth, saveUserPreference)
	.delete(generalAuth, deleteUserPreference);

router.route("/property/list/:page?/:limit?").get(tenantAuth, listProperty);

//send request
router.route("/property/send-request").post(tenantAuth, propertySendRequest);
router.route("/property/request-list/:page?/:limit?").get(tenantAuth, propertyRequestList);

//wishlist
router.route("/property/add-wishlist").post(tenantAuth, addWishlistProperty);
router.route("/property/remove-wishlist/:id?").delete(tenantAuth, removeWishlistProperty);
router.route("/property/show-wishlist/:page?/:limit?/:id?").get(generalAuth, listWishlistProperty);
router.route("/property/show-category-wishlist").get(generalAuth, listcategoryWishlistProperty);

//post
router.route("/post/add").post(tenantAuth, addPost);
router.route("/post/list/:page?/:limit?/:status?").get(tenantAuth, postList);
router.route("/post/details/:id?").get(tenantAuth, postDetails);
router.route("/post/update/:id?").put(tenantAuth, postUpdate);
router.route("/post/delete/:id?").delete(tenantAuth, postDelete);
router.route("/post/is_active/:id?").patch(tenantAuth, postIsActive);

module.exports = router;
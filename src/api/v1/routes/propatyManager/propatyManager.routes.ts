import experss from "express";
import { upload } from "../../../../middlewares/multer.middleware";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import { addProperty, deleteProperty, detailsProperty, listProperty, propertyDocumentUpdate, updateProperty } from "../../controllers/PropertyManagment/Property.controller";

const router = experss.Router();

router.route("/property/add").post(generalAuth, addProperty);
router.route("/property/document-update").post(generalAuth, generalAuth, upload.fields([{ name: "images", maxCount: 5 }, { name: "videos", maxCount: 1 }, { name: "floor_plans", maxCount: 5 }]), propertyDocumentUpdate);

//property create wise list
router.route("/property/list/:page?/:limit?").get(generalAuth, listProperty);
router.route("/property/details/:id?").get(generalAuth, detailsProperty);
router.route("/property/:id?").put(generalAuth, upload.fields([{ name: "images", maxCount: 5 }, { name: "videos", maxCount: 1 }, { name: "floor_plans", maxCount: 5 }]), updateProperty);
router.route("/property/:id?").delete(generalAuth, deleteProperty);

module.exports = router;
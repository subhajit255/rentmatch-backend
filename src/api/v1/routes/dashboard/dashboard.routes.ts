import express, { Router } from "express";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import { dashboardCount, planDataAnalysis, PropertyCountTypeWise, subscriberList } from "../../controllers/Dashboard/Dashboard.controller";
import { group } from "node:console";
import groupOwnerAuth from "../../../../middlewares/auth/groupOwnerAuth.middleware";

const router = express.Router();

//Add Admin 
router.route("/").get(generalAuth, dashboardCount);
router.route("/property-count").get(generalAuth, PropertyCountTypeWise);
router.route("/plan/subscriber-list/:page?/:limit?").get(groupOwnerAuth, subscriberList);
router.route("/plan/data-analysis").get(groupOwnerAuth, planDataAnalysis);

module.exports = router;


// Plan Performance
// total basic plain in price
// total Standardplain in price
// total Proplain in price
 
// make the sum of all plans 
// and also send the parcentage 
 
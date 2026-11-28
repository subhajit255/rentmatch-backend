import express from "express";
import generalAuth from "../../../../middlewares/auth/generalAuth.middleware";
import {
	saveUserPreference,
	getUserPreference,
	deleteUserPreference
} from "../../controllers/userPreference/userPreference.controller";

const router = express.Router();

router
	.route("/")
	.get(generalAuth, getUserPreference)
	.post(generalAuth, saveUserPreference)
	.put(generalAuth, saveUserPreference)
	.delete(generalAuth, deleteUserPreference);

module.exports = router;

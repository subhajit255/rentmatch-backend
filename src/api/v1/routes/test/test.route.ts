import express from "express";
import { upload } from "../../../../middlewares/multer.middleware";
import { musicalDocumentUpdate } from "../../controllers/test/test.controller";
const router = express.Router();

router.route("/musical").post(upload.fields([{ name: "videos", maxCount: 5 }]), musicalDocumentUpdate);

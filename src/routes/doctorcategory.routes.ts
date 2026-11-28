
import express from "express";

import {
    getAllDoctorCategories,
    getDoctorCategoryById,
    createDoctorCategory,
    updateDoctorCategory,
    deleteDoctorCategory
} from "../controllers/doctorcategory.controller";
import multerFileUploader from "../middlewares/multer.middleware";
import { authenticate } from "../middlewares/auth.middleware";
import { Role } from "../types/enum.types";

const router = express.Router();
const upload=multerFileUploader();

// Get all doctor categories
router.get("/", getAllDoctorCategories);

// Get a single doctor category
router.get("/:id",getDoctorCategoryById);

// Create a doctor category
router.post("/", upload.single("image"), createDoctorCategory);

// Update a doctor category
router.patch("/:id", upload.single("image"), updateDoctorCategory);

// Delete a doctor category
router.delete("/:id", deleteDoctorCategory);

export default router;

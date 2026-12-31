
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
const upload = multerFileUploader();

// Get all doctor categories - Public
router.get("/", getAllDoctorCategories);

// Get a single doctor category - Public
router.get("/:id", getDoctorCategoryById);

// Create a doctor category - Admin only
router.post(
    "/",
    authenticate([Role.ADMIN]),
    upload.single("image"),
    createDoctorCategory
);

// Update a doctor category - Admin only
router.patch(
    "/:id",
    authenticate([Role.ADMIN]),
    upload.single("image"),
    updateDoctorCategory
);

// Delete a doctor category - Admin only
router.delete(
    "/:id",
    authenticate([Role.ADMIN]),
    deleteDoctorCategory
);

export default router;

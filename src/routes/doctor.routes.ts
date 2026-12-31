
import { Router } from "express";

import {
    approveDoctor,
    createDoctor,
    deleteDoctor,
    getAllDoctors,
    getApprovedDoctors,
    getDoctorById,
    updateDoctor
} from "../controllers/doctor.controller";

import { validate } from "../middlewares/validator.middleware";

import {
    createdoctorvalidatorschema,
    doctoridvalidatorschema,
    updatedoctorvalidatorschema
} from "../validators/doctor.validator";

import multerFileUploader from "../middlewares/multer.middleware";
import { authenticate } from "../middlewares/auth.middleware";
import { Role } from "../types/enum.types";

const router = Router();
const upload = multerFileUploader();

// GET ALL DOCTORS
router.get(
    "/",
    authenticate([
        Role.ADMIN,
        Role.DOCTOR,
        Role.PATIENT,
        Role.RECEPTIONIST
    ]),
    getAllDoctors
);

// GET APPROVED DOCTORS
// Patients can see approved doctors for booking appointments
router.get(
    "/approved",
    authenticate([
        Role.ADMIN,
        Role.DOCTOR,
        Role.PATIENT,
        Role.RECEPTIONIST
    ]),
    getApprovedDoctors
);

// GET SINGLE DOCTOR
router.get(
    "/:id",
    authenticate([
        Role.ADMIN,
        Role.DOCTOR,
        Role.PATIENT,
        Role.RECEPTIONIST
    ]),
    getDoctorById
);

// CREATE DOCTOR
router.post(
    "/",
    authenticate([Role.ADMIN]),
    upload.single("profile_image"),
    validate(createdoctorvalidatorschema),
    createDoctor
);

// UPDATE DOCTOR
router.patch(
    "/:id",
    authenticate([Role.ADMIN]),
    validate(updatedoctorvalidatorschema),
    updateDoctor
);

// DELETE DOCTOR
router.delete(
    "/:id",
    authenticate([Role.ADMIN]),
    validate(doctoridvalidatorschema),
    deleteDoctor
);

// APPROVE DOCTOR
router.patch(
    "/:id/approve",
    authenticate([Role.ADMIN]),
    validate(doctoridvalidatorschema),
    approveDoctor
);

export default router;

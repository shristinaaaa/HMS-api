
import { Router } from "express";

import {
    createPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient,
} from "../controllers/patient.controller";

import { validate } from "../middlewares/validator.middleware";
import { updatepatientvalidatorschema } from "../validators/patient.validator";
import multerFileUploader from "../middlewares/multer.middleware";

import { authenticate } from "../middlewares/auth.middleware";
import { Role } from "../types/enum.types";

const router = Router();
const upload = multerFileUploader();

// CREATE PATIENT
// Admin and receptionist can create patient records
router.post(
    "/",
    authenticate([Role.ADMIN, Role.RECEPTIONIST]),
    upload.single("image"),
    createPatient
);

// READ ALL PATIENTS
// Only admin and receptionist
router.get(
    "/",
    authenticate([Role.ADMIN, Role.RECEPTIONIST]),
    getAllPatients
);

// READ SINGLE PATIENT
// All logged-in roles, but controller must check ownership/access
router.get(
    "/:id",
    authenticate([
        Role.ADMIN,
        Role.RECEPTIONIST,
        Role.DOCTOR,
        Role.PATIENT
    ]),
    getPatientById
);

// UPDATE PATIENT
// Admin, receptionist and patient (own profile only)
router.patch(
    "/:id",
    authenticate([
        Role.ADMIN,
        Role.RECEPTIONIST,
        Role.PATIENT
    ]),
    validate(updatepatientvalidatorschema),
    updatePatient
);

// DELETE PATIENT
// Only admin
router.delete(
    "/:id",
    authenticate([Role.ADMIN]),
    deletePatient
);

export default router;

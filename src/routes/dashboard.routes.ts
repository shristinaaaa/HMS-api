import { Router } from "express";

import {
    getAdminDashboard,
    getDoctorDashboard,
    getPatientDashboard,
    getReceptionistDashboard
} from "../controllers/dashboard.controller";

import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// Admin dashboard
router.get("/admin", authenticate, getAdminDashboard);

// Doctor dashboard
router.get("/doctor", authenticate, getDoctorDashboard);

// Patient dashboard
router.get("/patient", authenticate, getPatientDashboard);

// Receptionist dashboard
router.get("/receptionist", authenticate, getReceptionistDashboard);

export default router;
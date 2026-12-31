
import { Router } from "express";


import { authenticate } from "../middlewares/auth.middleware";
import { Role } from "../types/enum.types";
import { getAvailableSlots, getDoctorAvailability, getMyAvailability, setDoctorAvailability } from "../controllers/doctorAvailability.controller";

const router = Router();

// Doctor saves availability.
router.post(
    "/",
    authenticate([Role.DOCTOR]),
    setDoctorAvailability
);

// Doctor views own availability.
router.get(
    "/me",
    authenticate([Role.DOCTOR]),
    getMyAvailability
);

// Patient views available time slots.
router.get(
    "/:doctorID/slots",
    authenticate([Role.PATIENT]),
    getAvailableSlots
);

router.get(
    "/:doctorID/availability",
    authenticate([Role.PATIENT]),
    getDoctorAvailability
);

export default router;
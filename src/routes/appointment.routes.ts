
import { Router } from "express";

import {
    createAppointment,
    getAllAppointments,
    getAppointmentById,
    getPatientAppointments,
    getDoctorAppointments,
    updateAppointment,
    updateAppointmentStatus,
    deleteAppointment,
    getMyAppointments,
} from "../controllers/appointment.controller";

import { authenticate } from "../middlewares/auth.middleware";
import { Role } from "../types/enum.types";

const router = Router();

// CREATE APPOINTMENT
// Only patients can book appointments
router.post(
    "/",
    authenticate([Role.PATIENT]),
    createAppointment
);

// GET ALL APPOINTMENTS
// Admin and receptionist can see all appointments
router.get(
    "/",
    authenticate([Role.ADMIN, Role.RECEPTIONIST]),
    getAllAppointments
);

// GET PATIENT APPOINTMENTS
router.get(
    "/patient/:patientID",
    authenticate([Role.PATIENT, Role.ADMIN, Role.RECEPTIONIST]),
    getPatientAppointments
);

// GET DOCTOR APPOINTMENTS
router.get(
    "/doctor/:doctorID",
    authenticate([Role.DOCTOR, Role.ADMIN, Role.RECEPTIONIST]),
    getDoctorAppointments
);

// GET SINGLE APPOINTMENT
router.get(
    "/:id",
    authenticate([Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR, Role.PATIENT]),
    getAppointmentById
);

// UPDATE APPOINTMENT
router.patch(
    "/:id",
    authenticate([Role.PATIENT, Role.ADMIN,Role.RECEPTIONIST]),
    updateAppointment
);

// UPDATE APPOINTMENT STATUS
router.patch(
    "/:id/status",
    authenticate([Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR]),
    updateAppointmentStatus
);

// DELETE APPOINTMENT
router.delete(
    "/:id",
    authenticate([Role.ADMIN,Role.RECEPTIONIST,Role.DOCTOR]),
    deleteAppointment
);

router.get(
    "/my-appointments",
    authenticate([Role.PATIENT]),
    getMyAppointments
);

export default router;

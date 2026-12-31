
import express from "express";

//* importing routes
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import patientRoutes from "./patient.routes";
import doctorRoutes from "./doctor.routes";
import receptionistRoutes from "./receptionist.routes";
import appointmentRoutes from "./appointment.routes";
import doctorCategoryRoutes from "./doctorcategory.routes"
import dashboardRoutes from "./dashboard.routes"
import doctorAvailabilityRoutes from "./doctorAvailability.routes"
import adminRoutes from "./admin.routes"
const router = express.Router();

//* using routes
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/patients", patientRoutes);
router.use("/doctors", doctorRoutes);
router.use("/receptionists", receptionistRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/doctor-categories",doctorCategoryRoutes);
router.use("/dashboard",dashboardRoutes);
router.use("/doctor-availability",doctorAvailabilityRoutes)
router.use("/admin",adminRoutes)

export default router;

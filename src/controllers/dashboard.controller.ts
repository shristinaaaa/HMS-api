
import { Request, Response } from "express";

import User from "../models/user.model";
import Patient from "../models/patient.model";
import Doctor from "../models/doctor.model";
import Receptionist from "../models/receptionist.model";
import Appointment from "../models/appointment.model";

import AppError from "../utils/appError.utils";
import sendResponse from "../utils/sendresponse.utils";
import { catchasync } from "../utils/catchasync.utils";

import { Role } from "../types/enum.types";




export const getAdminDashboard = catchasync(
    async (req: Request, res: Response) => {

        // Only admin can access
        if (!req.user || req.user.role !== Role.ADMIN) {
            throw new AppError("Unauthorized access", 403);
        }

        // Fetch all dashboard information
        const [
            totalPatients,
            totalDoctors,
            totalReceptionists,
            totalAppointments,
            pendingDoctors,
            recentAppointments
        ] = await Promise.all([

            // Count patients
            Patient.countDocuments(),

            // Count doctors
            Doctor.countDocuments(),

            // Count receptionists
            Receptionist.countDocuments(),

            // Count appointments
            Appointment.countDocuments(),

            // Count doctors waiting for approval
            Doctor.countDocuments({
                is_approved: false
            }),

            // Get latest 5 appointments
            Appointment.find()
                .sort({ createdAt: -1 })
                .limit(5)
                .populate({
                    path: "patientID",
                    populate: {
                        path: "userId",
                        select: "full_name email profile_image"
                    }
                })
                .populate({
                    path: "doctorID",
                    populate: {
                        path: "userId",
                        select: "full_name email"
                    }
                })
        ]);

        sendResponse(res, {
            message: "Admin dashboard fetched successfully",

            data: {
                statistics: {
                    totalPatients,
                    totalDoctors,
                    totalReceptionists,
                    totalAppointments,
                    pendingDoctors
                },

                recentAppointments
            },

            statusCode: 200
        });

    }
);




export const getDoctorDashboard = catchasync(
    async (req: Request, res: Response) => {

        if (!req.user || req.user.role !== Role.DOCTOR) {
            throw new AppError("Unauthorized access", 403);
        }

        // Find doctor using logged-in user ID
        const doctor = await Doctor.findOne({
            userId: req.user._id
        });

        if (!doctor) {
            throw new AppError("Doctor profile not found", 404);
        }

        // Today's date
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const [
            totalAppointments,
            todayAppointments,
            upcomingAppointments,
            recentAppointments
        ] = await Promise.all([

            // Total appointments assigned to doctor
            Appointment.countDocuments({
                doctorID: doctor._id
            }),

            // Today's appointments
            Appointment.countDocuments({
                doctorID: doctor._id,
                appointment_date: {
                    $gte: today,
                    $lt: tomorrow
                }
            }),

            // Upcoming appointments
            Appointment.countDocuments({
                doctorID: doctor._id,
                appointment_date: {
                    $gte: today
                }
            }),

            // Latest 5 appointments
            Appointment.find({
                doctorID: doctor._id
            })
                .sort({ createdAt: -1 })
                .limit(5)
                .populate({
                    path: "patientID",
                    populate: {
                        path: "userId",
                        select: "full_name email phone profile_image"
                    }
                })
        ]);

        sendResponse(res, {
            message: "Doctor dashboard fetched successfully",

            data: {
                doctor,

                statistics: {
                    totalAppointments,
                    todayAppointments,
                    upcomingAppointments
                },

                recentAppointments
            },

            statusCode: 200
        });

    }
);




export const getPatientDashboard = catchasync(
    async (req: Request, res: Response) => {

        if (!req.user || req.user.role !== Role.PATIENT) {
            throw new AppError("Unauthorized access", 403);
        }

        // Find patient using logged-in user ID
        const patient = await Patient.findOne({
            userId: req.user._id
        });

        if (!patient) {
            throw new AppError("Patient profile not found", 404);
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [
            totalAppointments,
            upcomingAppointments,
            recentAppointments
        ] = await Promise.all([

            // Total appointments
            Appointment.countDocuments({
                patientID: patient._id
            }),

            // Upcoming appointments
            Appointment.countDocuments({
                patientID: patient._id,
                appointment_date: {
                    $gte: today
                }
            }),

            // Latest 5 appointments
            Appointment.find({
                patientID: patient._id
            })
                .sort({ createdAt: -1 })
                .limit(5)
                .populate({
                    path: "doctorID",
                    populate: {
                        path: "userId",
                        select: "full_name email phone profile_image"
                    }
                })
                .populate({
                    path: "doctorID",
                    populate: {
                        path: "category",
                        select: "name"
                    }
                })
        ]);

        sendResponse(res, {
            message: "Patient dashboard fetched successfully",

            data: {
                patient,

                statistics: {
                    totalAppointments,
                    upcomingAppointments
                },

                recentAppointments
            },

            statusCode: 200
        });

    }
);




export const getReceptionistDashboard = catchasync(
    async (req: Request, res: Response) => {

        if (!req.user || req.user.role !== Role.RECEPTIONIST) {
            throw new AppError("Unauthorized access", 403);
        }

        // Check receptionist profile
        const receptionist = await Receptionist.findOne({
            userId: req.user._id
        });

        if (!receptionist) {
            throw new AppError(
                "Receptionist profile not found",
                404
            );
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const [
            totalPatients,
            totalDoctors,
            totalAppointments,
            todayAppointments,
            upcomingAppointments,
            recentAppointments
        ] = await Promise.all([

            // Total registered patients
            Patient.countDocuments(),

            // Total approved doctors
            Doctor.countDocuments({
                is_approved: true
            }),

            // Total appointments
            Appointment.countDocuments(),

            // Today's appointments
            Appointment.countDocuments({
                appointment_date: {
                    $gte: today,
                    $lt: tomorrow
                }
            }),

            // Upcoming appointments
            Appointment.countDocuments({
                appointment_date: {
                    $gte: today
                }
            }),

            // Latest 5 appointments
            Appointment.find()
                .sort({ createdAt: -1 })
                .limit(5)
                .populate({
                    path: "patientID",
                    populate: {
                        path: "userId",
                        select: "full_name email phone profile_image"
                    }
                })
                .populate({
                    path: "doctorID",
                    populate: {
                        path: "userId",
                        select: "full_name email phone"
                    }
                })
        ]);

        sendResponse(res, {
            message: "Receptionist dashboard fetched successfully",

            data: {
                statistics: {
                    totalPatients,
                    totalDoctors,
                    totalAppointments,
                    todayAppointments,
                    upcomingAppointments
                },

                recentAppointments
            },

            statusCode: 200
        });

    }
);

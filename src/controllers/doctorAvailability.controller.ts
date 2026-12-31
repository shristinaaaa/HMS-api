
import { Request, Response, NextFunction } from "express";

import DoctorAvailability from "../models/doctorAvailability.model";
import Doctor from "../models/doctor.model";
import Appointment from "../models/appointment.model";

import AppError from "../utils/appError.utils";
import sendResponse from "../utils/sendresponse.utils";
import { catchasync } from "../utils/catchasync.utils";

const isValidTime = (time: string) => {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
};

const validateSlots = (
    slots: { startTime: string; endTime: string }[]
) => {
    if (!Array.isArray(slots)) {
        throw new AppError("Slots must be an array", 400);
    }

    const sortedSlots = [...slots].sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
    );

    for (let i = 0; i < sortedSlots.length; i++) {
        const slot = sortedSlots[i];

        if (
            !isValidTime(slot.startTime) ||
            !isValidTime(slot.endTime)
        ) {
            throw new AppError("Invalid time format. Use HH:mm", 400);
        }

        if (slot.startTime >= slot.endTime) {
            throw new AppError(
                "End time must be later than start time",
                400
            );
        }

        if (
            i > 0 &&
            sortedSlots[i - 1].endTime > slot.startTime
        ) {
            throw new AppError(
                "Availability time slots cannot overlap",
                400
            );
        }
    }
};

// DOCTOR: Save weekly schedule and specific date overrides
export const setDoctorAvailability = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const doctor = await Doctor.findOne({
            userId: req.user?._id,
        });

        if (!doctor) {
            return next(new AppError("Doctor profile not found", 404));
        }

        if (!doctor.is_approved) {
            return next(
                new AppError("Your doctor account is not approved", 403)
            );
        }

        const {
            weeklySchedule,
            dateOverrides,
            appointmentDuration,
        } = req.body;

        if (
            !Array.isArray(weeklySchedule) ||
            !Array.isArray(dateOverrides)
        ) {
            return next(
                new AppError("Invalid availability data", 400)
            );
        }

        if (
            !Number.isInteger(appointmentDuration) ||
            appointmentDuration < 5 ||
            appointmentDuration > 240
        ) {
            return next(
                new AppError("Invalid appointment duration", 400)
            );
        }

        const days = weeklySchedule.map(
            (day: { dayOfWeek: number }) => day.dayOfWeek
        );

        if (
            weeklySchedule.some(
                (day: any) =>
                    !Number.isInteger(day.dayOfWeek) ||
                    day.dayOfWeek < 0 ||
                    day.dayOfWeek > 6 ||
                    typeof day.isAvailable !== "boolean" ||
                    !Array.isArray(day.slots)
            ) ||
            new Set(days).size !== days.length
        ) {
            return next(
                new AppError("Invalid or duplicate weekly schedule days", 400)
            );
        }

        for (const day of weeklySchedule) {
            validateSlots(day.slots);

            if (!day.isAvailable && day.slots.length > 0) {
                return next(
                    new AppError(
                        "Unavailable days cannot contain time slots",
                        400
                    )
                );
            }
        }

        const overrideDates = dateOverrides.map(
            (item: { date: string }) => item.date
        );

        for (const override of dateOverrides) {
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(override.date) ||
                typeof override.isAvailable !== "boolean" ||
                !Array.isArray(override.slots)
            ) {
                return next(
                    new AppError("Invalid date override", 400)
                );
            }

            const [year, month, day] = override.date
                .split("-")
                .map(Number);

            const parsedDate = new Date(year, month - 1, day);

            if (
                parsedDate.getFullYear() !== year ||
                parsedDate.getMonth() !== month - 1 ||
                parsedDate.getDate() !== day
            ) {
                return next(
                    new AppError("Invalid calendar date", 400)
                );
            }

            validateSlots(override.slots);

            if (!override.isAvailable && override.slots.length > 0) {
                return next(
                    new AppError(
                        "Unavailable dates cannot contain time slots",
                        400
                    )
                );
            }
        }

        if (new Set(overrideDates).size !== overrideDates.length) {
            return next(
                new AppError("Duplicate override dates are not allowed", 400)
            );
        }

        const availability = await DoctorAvailability.findOneAndUpdate(
            {
                doctorID: doctor._id,
            },
            {
                $set: {
                    weeklySchedule,
                    dateOverrides,
                    appointmentDuration,
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        return sendResponse(res, {
            message: "Doctor availability saved successfully",
            data: availability,
            statusCode: 200,
        });
    }
);

// DOCTOR: Get own availability
export const getMyAvailability = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const doctor = await Doctor.findOne({
            userId: req.user?._id,
        });

        if (!doctor) {
            return next(new AppError("Doctor profile not found", 404));
        }

        const availability = await DoctorAvailability.findOne({
            doctorID: doctor._id,
        });

        return sendResponse(res, {
            message: "Doctor availability fetched successfully",
            data: availability,
            statusCode: 200,
        });
    }
);

// PATIENT: Get available time slots for a doctor on a date
export const getAvailableSlots = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { doctorID } = req.params;
        const { date } = req.query;

        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            return next(
                new AppError("Please provide a valid date (YYYY-MM-DD)", 400)
            );
        }

        const [year, month, day] = date.split("-").map(Number);
        const selectedDate = new Date(year, month - 1, day);

        if (
            selectedDate.getFullYear() !== year ||
            selectedDate.getMonth() !== month - 1 ||
            selectedDate.getDate() !== day
        ) {
            return next(new AppError("Invalid calendar date", 400));
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (selectedDate < today) {
            return next(
                new AppError("Cannot book an appointment in the past", 400)
            );
        }

        const doctor = await Doctor.findOne({
            _id: doctorID,
            is_approved: true,
        });

        if (!doctor) {
            return next(
                new AppError("Approved doctor not found", 404)
            );
        }

        const availability = await DoctorAvailability.findOne({
            doctorID: doctor._id,
        });

        if (!availability) {
            return sendResponse(res, {
                message: "Doctor has not configured availability",
                data: [],
                statusCode: 200,
            });
        }

        // Check whether a specific date override exists.
        const override = availability.dateOverrides.find(
            (item) => item.date === date
        );

        let workingSlots = [];

        if (override) {
            // Specific date takes priority over weekly schedule.
            if (!override.isAvailable) {
                return sendResponse(res, {
                    message: "Doctor is unavailable on this date",
                    data: [],
                    statusCode: 200,
                });
            }

            workingSlots = override.slots;
        } else {
            // JavaScript: Sunday = 0, Monday = 1, ..., Saturday = 6.
            const dayOfWeek = selectedDate.getDay();

            const weeklyDay = availability.weeklySchedule.find(
                (item) => item.dayOfWeek === dayOfWeek
            );

            if (!weeklyDay || !weeklyDay.isAvailable) {
                return sendResponse(res, {
                    message: "Doctor is unavailable on this day",
                    data: [],
                    statusCode: 200,
                });
            }

            workingSlots = weeklyDay.slots;
        }

        const duration = availability.appointmentDuration;
        const generatedSlots: string[] = [];

        for (const workingSlot of workingSlots) {
            const [startHour, startMinute] =
                workingSlot.startTime.split(":").map(Number);

            const [endHour, endMinute] =
                workingSlot.endTime.split(":").map(Number);

            let currentMinutes = startHour * 60 + startMinute;
            const endMinutes = endHour * 60 + endMinute;

            while (currentMinutes + duration <= endMinutes) {
                const hours = Math.floor(currentMinutes / 60);
                const minutes = currentMinutes % 60;

                const time =
                    `${String(hours).padStart(2, "0")}:` +
                    `${String(minutes).padStart(2, "0")}`;

                generatedSlots.push(time);

                currentMinutes += duration;
            }
        }

        // Find already booked appointments.
        const bookedAppointments = await Appointment.find({
            doctorID: doctor._id,
            appointment_date: date,
            status: { $in: ["pending", "approved"] },
        }).select("appointment_time");

        const bookedTimes = bookedAppointments.map(
            (appointment) => appointment.appointment_time
        );

        const availableSlots = generatedSlots.filter(
            (slot) => !bookedTimes.includes(slot)
        );

        // If the patient selects today, hide past time slots.
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();

        const finalSlots = availableSlots.filter((slot) => {
            if (date !== [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, "0"),
                String(now.getDate()).padStart(2, "0"),
            ].join("-")) {
                return true;
            }

            const [hours, minutes] = slot.split(":").map(Number);

            return hours * 60 + minutes > currentMinutes;
        });

        return sendResponse(res, {
            message: "Available time slots fetched successfully",
            data: finalSlots,
            statusCode: 200,
        });
    }
);

export const getDoctorAvailability = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { doctorID } = req.params;

        const doctor = await Doctor.findOne({
            _id: doctorID,
            is_approved: true,
        });

        if (!doctor) {
            return next(new AppError("Approved doctor not found", 404));
        }

        const availability = await DoctorAvailability.findOne({
            doctorID: doctor._id,
        });

        if (!availability) {
            return next(
                new AppError("Doctor has not configured availability", 404)
            );
        }

        return sendResponse(res, {
            message: "Doctor availability fetched successfully",
            data: availability,
            statusCode: 200,
        });
    }
);

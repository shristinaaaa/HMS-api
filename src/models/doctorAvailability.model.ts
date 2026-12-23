
import mongoose, { Schema, Document, Types } from "mongoose";

export interface ITimeSlot {
    startTime: string;
    endTime: string;
}

export interface IWeeklySchedule {
    dayOfWeek: number;
    isAvailable: boolean;
    slots: ITimeSlot[];
}

export interface IDateOverride {
    date: string;
    isAvailable: boolean;
    slots: ITimeSlot[];
}

export interface IDoctorAvailability extends Document {
    doctorID: Types.ObjectId;
    appointmentDuration: number;
    weeklySchedule: IWeeklySchedule[];
    dateOverrides: IDateOverride[];
}

const timeSlotSchema = new Schema<ITimeSlot>(
    {
        startTime: {
            type: String,
            required: true,
        },
        endTime: {
            type: String,
            required: true,
        },
    },
    { _id: false }
);

const weeklyScheduleSchema = new Schema<IWeeklySchedule>(
    {
        dayOfWeek: {
            type: Number,
            required: true,
            min: 0,
            max: 6,
        },
        isAvailable: {
            type: Boolean,
            default: true,
        },
        slots: {
            type: [timeSlotSchema],
            default: [],
        },
    },
    { _id: false }
);

const dateOverrideSchema = new Schema<IDateOverride>(
    {
        date: {
            type: String,
            required: true,
        },
        isAvailable: {
            type: Boolean,
            default: true,
        },
        slots: {
            type: [timeSlotSchema],
            default: [],
        },
    },
    { _id: false }
);

const doctorAvailabilitySchema = new Schema<IDoctorAvailability>(
    {
        doctorID: {
            type: Schema.Types.ObjectId,
            ref: "Doctor",
            required: true,
            unique: true,
        },

        appointmentDuration: {
            type: Number,
            default: 30,
            min: 5,
        },

        weeklySchedule: {
            type: [weeklyScheduleSchema],
            default: [],
        },

        dateOverrides: {
            type: [dateOverrideSchema],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

const DoctorAvailability = mongoose.model<IDoctorAvailability>(
    "DoctorAvailability",
    doctorAvailabilitySchema
);

export default DoctorAvailability;

import mongoose, { Document } from "mongoose";


interface IAppointment extends Document {
    patientID: mongoose.Types.ObjectId;
    doctorID: mongoose.Types.ObjectId;
    appointment_date: Date;
    appointment_time: string;
    reason: string;
    status: string;
    notes?: string;
}


const appointmentSchema = new mongoose.Schema<IAppointment>(
    {
        patientID: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Patient",
            required: true,
        },

        doctorID: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Doctor",
            required: true,
        },

        appointment_date: {
            type: Date,
            required: true,
        },

        appointment_time: {
            type: String,
            required: true,
        },

        reason: {
            type: String,
            required: true,
        },

        status: {
            type: String,
            enum: [
                "pending",
                "approved",
                "rejected",
                "cancelled",
                "completed",
            ],
            default: "pending",
        },

        notes: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);


const Appointment = mongoose.model<IAppointment>(
    "Appointment",
    appointmentSchema
);


export default Appointment;

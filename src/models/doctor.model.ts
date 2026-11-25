
import mongoose, { Document } from "mongoose";

interface IDoctor extends Document {
    userId: mongoose.Types.ObjectId;
    category: mongoose.Types.ObjectId;
    qualification: string;
    license_number: string;
    experience?: number;
    is_approved: boolean;
}

const doctorSchema = new mongoose.Schema<IDoctor>({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
    },

    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "DoctorCategory",
        required: true,
    },

    qualification: {
        type: String,
        required: true,
    },

    license_number: {
        type: String,
        required: true,
        unique: true,
    },

    experience: {
        type: Number,
        default: 0,
    },

    is_approved: {
        type: Boolean,
        default: false,
    },

}, { timestamps: true });

const Doctor = mongoose.model<IDoctor>("Doctor", doctorSchema);

export default Doctor;


import mongoose, { Schema, Document, Types } from "mongoose";
import { OtpType } from "../types/enum.types";

export interface IOtp extends Document {
    userId: Types.ObjectId;
    otpHash: string;
    type: OtpType;
    expiresAt: Date;
    isUsed: boolean;
    attempts: number;
    newEmail?: string;
}

const otpSchema = new Schema<IOtp>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        otpHash: {
            type: String,
            required: true,
        },

        type: {
            type: String,
            enum: Object.values(OtpType),
            required: true,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        isUsed: {
            type: Boolean,
            default: false,
        },

        attempts: {
            type: Number,
            default: 0,
        },

        newEmail: {
            type: String,
            lowercase: true,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

// Automatically remove expired OTP documents
otpSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const Otp = mongoose.model<IOtp>("Otp", otpSchema);

export default Otp;

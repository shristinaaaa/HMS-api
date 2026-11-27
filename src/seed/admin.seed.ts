
import User from "../models/user.model";
import { Role } from "../types/enum.types";
import ENV_CONFIG from "../config/env.config";
import { catchasync } from "../utils/catchasync.utils";
import AppError from "../utils/appError.utils";
import { hashPassword } from "../utils/bcrypt.utils";
import { Request, Response } from "express";
import sendResponse from "../utils/sendresponse.utils";

export const createAdmin = catchasync(
    async (req: Request, res: Response) => {

        //* check if admin already exists
        const existingAdmin = await User.findOne({
            role: Role.ADMIN,
        });

        if (existingAdmin) {
            throw new AppError("Admin already exists", 409);
        }

        //* get admin details from env
        const full_name = ENV_CONFIG.ADMIN_NAME;
        const email = ENV_CONFIG.ADMIN_EMAIL?.toLowerCase().trim();
        const password = ENV_CONFIG.ADMIN_PASSWORD;
        const phone = ENV_CONFIG.ADMIN_PHONE;

        //* validate admin details
        if (!full_name || !email || !password || !phone) {
            throw new AppError(
                "Admin environment variables are missing",
                400
            );
        }

        //* check whether email already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            throw new AppError(
                "Email is already registered with another user",
                409
            );
        }

        //* hash password
        const hashedPassword = await hashPassword(password);

        //* create admin
        const admin = await User.create({
            full_name,
            email,
            password: hashedPassword,
            phone,
            role: Role.ADMIN,
            is_active: true,
        });

        //* send success response
        sendResponse(res, {
            statusCode: 201,
            message: "Admin created successfully",
            data: {
                full_name: admin.full_name,
                email: admin.email,
                phone: admin.phone,
                role: admin.role,
            },
        });
    }
);
 

import { NextFunction, Request, Response } from "express";

import User from "../models/user.model";
import Patient from "../models/patient.model";
import Doctor from "../models/doctor.model";
import Receptionist from "../models/receptionist.model";
import DoctorCategory from "../models/doctorcategory.model";

import { comparePassword, hashPassword } from "../utils/bcrypt.utils";
import AppError from "../utils/appError.utils";
import sendResponse from "../utils/sendresponse.utils";
import { catchasync } from "../utils/catchasync.utils";
import { generateJwtToken } from "../utils/jwt.utils";
import ENV_CONFIG from "../config/env.config";

import { Role } from "../types/enum.types";
import { uploadFileToCloudinary } from "../utils/cloudinary.utils";
import Otp from "../models/otp.model";
import { OtpType } from "../types/enum.types";
import { generateOtp, verifyOtp } from "../utils/otp.utils";
import sendEmail from "../utils/sendemail.utils";
//* REGISTER

export const register = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const {
            full_name,
            email,
            password,
            phone,
            role,

            //* patient fields
            date_of_birth,
            gender,
            blood_group,
            address,
            emergency_contact,

            //* doctor fields
            category,
            qualification,
            license_number,
            experience,

        } = req.body;

        const file = req.file;


        //* check required fields

        if (!full_name) {
            throw new AppError("Fullname is required", 400);
        }

        if (!email) {
            throw new AppError("Email is required", 400);
        }

        if (!password) {
            throw new AppError("Password is required", 400);
        }


        //* determine role
        //* if role is not provided, default to patient

        const userRole = (
            typeof role === "string"
                ? role.toLowerCase()
                : Role.PATIENT
        ) as Role;


        //* only patient, doctor and receptionist registration allowed

        if (
            userRole !== Role.PATIENT &&
            userRole !== Role.DOCTOR &&
            userRole !== Role.RECEPTIONIST
        ) {
            throw new AppError(
                "Invalid registration role",
                400
            );
        }


        //* check doctor-specific fields

        if (userRole === Role.DOCTOR) {

            if (
                !category ||
                !qualification ||
                !license_number
            ) {
                throw new AppError(
                    "Category, qualification and license number are required for doctors",
                    400
                );
            }

            //* check whether doctor category exists

            const categoryExists = await DoctorCategory.findById(category);

            if (!categoryExists) {
                throw new AppError(
                    "Invalid doctor category",
                    400
                );
            }

        }


        //* hash password

        const hash = await hashPassword(password);


        //* create user instance

        const user = new User({
            full_name,
            email,
            phone,
            password: hash,
            role: userRole
        });


        //* upload profile image

        if (file) {

            const { path, public_id } =
                await uploadFileToCloudinary(file, "/profileimg");

            user.profile_image = {
                path,
                public_id
            };
        }


        //* save user

        await user.save();


        try {

            //* if patient, create patient profile

            if (userRole === Role.PATIENT) {

                await Patient.create({
                    userId: user._id,
                    date_of_birth,
                    gender,
                    blood_group,
                    address,
                    emergency_contact,
                });

            }


            //* if doctor, create doctor profile

            else if (userRole === Role.DOCTOR) {

                await Doctor.create({
                    userId: user._id,
                    category,
                    qualification,
                    license_number,
                    experience,

                    //* doctor must wait for admin approval
                    is_approved: false,
                });

            }


            //* if receptionist, create receptionist profile

            else if (userRole === Role.RECEPTIONIST) {

                await Receptionist.create({
                    userId: user._id,
                });

            }


        } catch (error) {

            //* if profile creation fails,
            //* delete the user created above

            await User.findByIdAndDelete(user._id);

            throw error;
        }


        //* remove password from response

        const { password: _, ...rest } = user.toObject();


        //* send response

        sendResponse(res, {
            message:
                userRole === Role.DOCTOR
                    ? "Doctor registration submitted. Waiting for admin approval."
                    : userRole === Role.RECEPTIONIST
                        ? "Receptionist registered successfully!"
                        : "Patient registered successfully!",

            data: rest,
            statusCode: 201,
        });

    }
);



//* LOGIN

export const login = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { email, password } = req.body;


        //* check email

        if (!email) {
            throw new AppError("Email is required", 400);
        }


        //* check password

        if (!password) {
            throw new AppError("Password is required", 400);
        }


        //* find user
        //* password is select:false in user model
        //* so explicitly select it

        const user = await User.findOne({ email })
            .select("+password");


        if (!user) {
            throw new AppError(
                "Invalid email or password",
                401
            );
        }


        //* compare password

        const isPasswordMatched = await comparePassword(
            password,
            user.password
        );


        if (!isPasswordMatched) {
            throw new AppError(
                "Invalid email or password",
                401
            );
        }


        //* check whether account is active

        if (!user.is_active) {
            throw new AppError(
                "Your account is inactive",
                403
            );
        }


        //* check whether doctor is approved

        if (user.role === Role.DOCTOR) {

            const doctor = await Doctor.findOne({
                userId: user._id
            });

            if (!doctor || !doctor.is_approved) {
                throw new AppError(
                    "Your doctor account is waiting for admin approval",
                    403
                );
            }

        }


        //* generate JWT token

        const access_token = generateJwtToken({
            _id: user._id,
            email: user.email,
            role: user.role,
        });


        //* remove password from response

        const { password: _, ...rest } = user.toObject();


        //* set cookie

        res.cookie("access_token", access_token, {
            secure: ENV_CONFIG.NODE_ENV !== "development",
            httpOnly: true,
            expires: new Date(
                Date.now() +
                ENV_CONFIG.COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000
            ),
            sameSite:
                ENV_CONFIG.NODE_ENV === "development"
                    ? "lax"
                    : "none",
        });


        //* send response

        sendResponse(res, {
            message: "Login successful!",
            data: {
                user: rest,
                access_token,
            },
            statusCode: 200,
        });

    }
);



//* LOGOUT

export const logout = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        //* clear access token cookie

        res.clearCookie("access_token", {
            secure: ENV_CONFIG.NODE_ENV !== "development",
            httpOnly: true,
            sameSite:
                ENV_CONFIG.NODE_ENV === "development"
                    ? "lax"
                    : "none",
        });


        //* send response

        sendResponse(res, {
            message: "Logout successful!",
            data: null,
            statusCode: 200,
        });

    }
);

//*get profile

export const getProfile = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const { _id } = req.user;

        const profile = await User.findById(_id);

        if (!profile) {
            return next(new AppError("User not found", 404));
        }

        sendResponse(res, {
            statusCode: 200,
            message: "Profile fetched successfully",
            data: profile
        });
    }
);

//* FORGOT PASSWORD - SEND OTP

export const forgotPassword = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { email } = req.body;

        if (!email) {
            throw new AppError("Email is required", 400);
        }

        //* Find user using email

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        //* Avoid revealing whether an email is registered

        if (!user) {
            sendResponse(res, {
                statusCode: 200,
                message: "If the account exists, an OTP has been sent.",
                data: null
            });
            return;
        }

        //* Generate OTP

        const { otp, otpHash, expiresAt } = generateOtp();

        //* Delete previous unused forgot-password OTPs

        await Otp.deleteMany({
            userId: user._id,
            type: OtpType.FORGOT_PASSWORD,
            isUsed: false
        });

        //* Store hashed OTP

        await Otp.create({
            userId: user._id,
            otpHash,
            type: OtpType.FORGOT_PASSWORD,
            expiresAt
        });

        //* Send OTP to email

        await sendEmail({
            to: user.email,
            subject: "Hospital Management System - Password Reset OTP",
            html: `
                <h2>Password Reset</h2>
                <p>Hello ${user.full_name},</p>
                <p>Your password reset OTP is:</p>
                <h1>${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>If you did not request this, please ignore this email.</p>
            `
        });

        sendResponse(res, {
            statusCode: 200,
            message: "If the account exists, an OTP has been sent.",
            data: null
        });

    }
);

//* RESET PASSWORD - VERIFY OTP AND UPDATE PASSWORD

export const resetPassword = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { email, otp, newPassword } = req.body;

        //* Validate required fields

        if (!email || !otp || !newPassword) {
            throw new AppError(
                "Email, OTP and new password are required",
                400
            );
        }

        if (newPassword.length < 8) {
            throw new AppError(
                "Password must contain at least 8 characters",
                400
            );
        }

        if (!/^\d{6}$/.test(String(otp))) {
            throw new AppError("Invalid OTP format", 400);
        }

        //* Find user

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            throw new AppError("Invalid OTP or email", 400);
        }

        //* Find valid OTP

        const otpRecord = await Otp.findOne({
            userId: user._id,
            type: OtpType.FORGOT_PASSWORD,
            isUsed: false,
            expiresAt: { $gt: new Date() }
        }).sort({ createdAt: -1 });

        if (!otpRecord) {
            throw new AppError(
                "OTP has expired or does not exist. Request a new OTP.",
                400
            );
        }

        //* Limit OTP attempts

        if (otpRecord.attempts >= 5) {
            await Otp.deleteOne({ _id: otpRecord._id });

            throw new AppError(
                "Too many incorrect attempts. Request a new OTP.",
                429
            );
        }

        //* Verify OTP

        const isOtpValid = verifyOtp(
            String(otp),
            otpRecord.otpHash
        );

        if (!isOtpValid) {

            otpRecord.attempts += 1;

            await otpRecord.save();

            throw new AppError("Invalid OTP", 400);
        }

        //* Hash new password

        const hashedPassword = await hashPassword(newPassword);

        //* Update user password

        user.password = hashedPassword;

        await user.save();

        //* Delete OTP after successful verification

        await Otp.deleteOne({
            _id: otpRecord._id
        });

        //* Send response

        sendResponse(res, {
            statusCode: 200,
            message: "Password reset successfully!",
            data: null
        });

    }
);

//* CHANGE EMAIL - SEND OTP TO NEW EMAIL

export const requestEmailChange = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { newEmail } = req.body;

        if (!newEmail) {
            throw new AppError("New email is required", 400);
        }

        const normalizedEmail = newEmail.toLowerCase().trim();

        //* Find logged-in user

        const user = await User.findById(req.user._id);

        if (!user) {
            throw new AppError("User not found", 404);
        }

        //* Check if new email is same as current email

        if (user.email === normalizedEmail) {
            throw new AppError(
                "New email must be different from current email",
                400
            );
        }

        //* Check whether email is already registered

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            throw new AppError(
                "This email is already registered",
                409
            );
        }

        //* Generate OTP

        const { otp, otpHash, expiresAt } = generateOtp();

        //* Delete previous unused change-email OTPs

        await Otp.deleteMany({
            userId: user._id,
            type: OtpType.CHANGE_EMAIL,
            isUsed: false
        });

        //* Store OTP hash and new email

        await Otp.create({
            userId: user._id,
            otpHash,
            type: OtpType.CHANGE_EMAIL,
            expiresAt,
            newEmail: normalizedEmail
        });

        //* Send OTP to NEW email

        await sendEmail({
            to: normalizedEmail,
            subject: "Hospital Management System - Email Change OTP",
            html: `
                <h2>Verify Your New Email</h2>
                <p>Hello ${user.full_name},</p>
                <p>Your email verification OTP is:</p>
                <h1>${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>If you did not request this change, please ignore this email.</p>
            `
        });

        sendResponse(res, {
            statusCode: 200,
            message: "OTP sent successfully to your new email",
            data: null
        });

    }
);

//* CHANGE EMAIL - VERIFY OTP AND UPDATE EMAIL

export const verifyEmailChange = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { otp } = req.body;

        if (!otp) {
            throw new AppError("OTP is required", 400);
        }

        if (!/^\d{6}$/.test(String(otp))) {
            throw new AppError("Invalid OTP format", 400);
        }

        //* Find logged-in user

        const user = await User.findById(req.user._id);

        if (!user) {
            throw new AppError("User not found", 404);
        }

        //* Find valid change-email OTP

        const otpRecord = await Otp.findOne({
            userId: user._id,
            type: OtpType.CHANGE_EMAIL,
            isUsed: false,
            expiresAt: { $gt: new Date() }
        }).sort({ createdAt: -1 });

        if (!otpRecord) {
            throw new AppError(
                "OTP has expired or does not exist. Request a new OTP.",
                400
            );
        }

        //* Check attempts

        if (otpRecord.attempts >= 5) {
            await Otp.deleteOne({ _id: otpRecord._id });

            throw new AppError(
                "Too many incorrect attempts. Request a new OTP.",
                429
            );
        }

        //* Verify OTP

        const isOtpValid = verifyOtp(
            String(otp),
            otpRecord.otpHash
        );

        if (!isOtpValid) {

            otpRecord.attempts += 1;

            await otpRecord.save();

            throw new AppError("Invalid OTP", 400);
        }

        //* Get new email from OTP document

        const newEmail = otpRecord.newEmail;

        if (!newEmail) {
            throw new AppError("New email not found", 400);
        }

        //* Check again whether email is already registered

        const existingUser = await User.findOne({
            email: newEmail,
            _id: { $ne: user._id }
        });

        if (existingUser) {
            throw new AppError(
                "This email is already registered",
                409
            );
        }

        //* Update email

        user.email = newEmail;

        await user.save();

        //* Delete OTP after successful verification

        await Otp.deleteOne({
            _id: otpRecord._id
        });

        //* Send response

        sendResponse(res, {
            statusCode: 200,
            message: "Email changed successfully!",
            data: {
                email: user.email
            }
        });

    }
);
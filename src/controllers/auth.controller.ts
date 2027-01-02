
import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";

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

import { Role, OtpType } from "../types/enum.types";

import { deleteFileFromCloudinary, uploadFileToCloudinary } from "../utils/cloudinary.utils";
import Otp from "../models/otp.model";

import { generateOtp, verifyOtp } from "../utils/otp.utils";
import { sendEmail } from "../utils/sendemail.utils";

import {
    generateAccountCreatedHtml,
    generateLoginDetectedHtml
} from "../utils/emailTemplate.utils";


//* REGISTER

export const register = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const {
            full_name,
            email,
            password,
            phone,
            role,

            // Patient fields
            date_of_birth,
            gender,
            blood_group,
            address,
            emergency_contact,

            // Doctor fields
            category,
            qualification,
            license_number,
            experience,

        } = req.body;

        const file = req.file;


        //* CHECK REQUIRED FIELDS

        if (!full_name || !String(full_name).trim()) {
            throw new AppError("Fullname is required", 400);
        }

        if (!email || !String(email).trim()) {
            throw new AppError("Email is required", 400);
        }

        if (!password) {
            throw new AppError("Password is required", 400);
        }


        //* DETERMINE ROLE

        const userRole = (
            typeof role === "string"
                ? role.toLowerCase().trim()
                : Role.PATIENT
        ) as Role;


        //* VALIDATE ROLE

        if (
            userRole !== Role.PATIENT &&
            userRole !== Role.DOCTOR &&
            userRole !== Role.RECEPTIONIST
        ) {
            throw new AppError("Invalid registration role", 400);
        }
     

        //* CHECK DUPLICATE EMAIL

        const existingUser = await User.findOne({
            email: String(email).trim().toLowerCase()
        });

        if (existingUser) {
            throw new AppError("Email already registered", 409);
        }


        //* DOCTOR-SPECIFIC VALIDATION

        let doctorCategoryId: mongoose.Types.ObjectId | undefined;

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


            //* VALIDATE CATEGORY ID

            const categoryId = String(category).trim();

            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                throw new AppError(
                    "Invalid doctor category ID",
                    400
                );
            }


            //* CHECK CATEGORY EXISTS

            const categoryExists = await DoctorCategory.findById(categoryId);

            if (!categoryExists) {
                throw new AppError(
                    "Doctor category not found",
                    404
                );
            }

            doctorCategoryId = new mongoose.Types.ObjectId(categoryId);

        }


        //* HASH PASSWORD

        const hash = await hashPassword(password);


        //* CREATE USER

        const user = new User({
            full_name: String(full_name).trim(),
            email: String(email).trim().toLowerCase(),
            phone,
            password: hash,
            role: userRole
        });


        //* UPLOAD PROFILE IMAGE

        if (file) {

            const { path, public_id } =
                await uploadFileToCloudinary(file, "/profileimg");

            user.profile_image = {
                path,
                public_id
            };

        }


        //* SAVE USER

        await user.save();


        try {

            //* CREATE PATIENT PROFILE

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


            //* CREATE DOCTOR PROFILE

            else if (userRole === Role.DOCTOR) {

                await Doctor.create({
                    userId: user._id,
                    category: doctorCategoryId,
                    qualification: String(qualification).trim(),
                    license_number: String(license_number).trim(),

                    experience: experience !== undefined
                        ? Number(experience)
                        : 0,

                    //* DOCTOR MUST WAIT FOR ADMIN APPROVAL

                    is_approved: false,
                });

            }


            //* CREATE RECEPTIONIST PROFILE

            else if (userRole === Role.RECEPTIONIST) {

                await Receptionist.create({
                    userId: user._id,
                });

            }


        } catch (error) {

            //* DELETE USER IF PROFILE CREATION FAILS

            await User.findByIdAndDelete(user._id);

            throw error;
        }


        //* SEND ACCOUNT CREATED EMAIL

        await sendEmail({
            to: user.email,
            subject: "Account Created",
            html: generateAccountCreatedHtml({
                full_name: user.full_name,
                email: user.email,
                created_at: new Date(),
                user_agent: req.headers["user-agent"],
            }),
        });


        //* REMOVE PASSWORD FROM RESPONSE

        const { password: _, ...rest } = user.toObject();


        //* SEND RESPONSE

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


        //* CHECK EMAIL

        if (!email) {
            throw new AppError("Email is required", 400);
        }


        //* CHECK PASSWORD

        if (!password) {
            throw new AppError("Password is required", 400);
        }


        //* FIND USER
        //* PASSWORD IS SELECT FALSE IN USER MODEL
        //* SO EXPLICITLY SELECT IT

        const user = await User.findOne({
            email: String(email).trim().toLowerCase()
        }).select("+password");


        if (!user) {
            throw new AppError(
                "Invalid email or password",
                401
            );
        }


        //* COMPARE PASSWORD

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


        //* CHECK ACCOUNT STATUS

        if (!user.is_active) {
            throw new AppError(
                "Your account is inactive",
                403
            );
        }


        //* CHECK DOCTOR APPROVAL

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


        //* GENERATE JWT TOKEN

        const access_token = generateJwtToken({
            _id: user._id,
            email: user.email,
            role: user.role,
        });


        //* REMOVE PASSWORD FROM RESPONSE

        const { password: _, ...rest } = user.toObject();


        //* SEND LOGIN DETECTED EMAIL

        await sendEmail({
            to: user.email,
            subject: "New Login Detected",
            html: generateLoginDetectedHtml({
                full_name: user.full_name,
                email: user.email,
                login_at: new Date(),
                user_agent: req.headers["user-agent"],
            }),
        });


        //* SET COOKIE

        res.cookie("access_token", access_token, {
            secure: ENV_CONFIG.NODE_ENV !== "development",
            httpOnly: true,

            expires: new Date(
                Date.now() +
                Number(ENV_CONFIG.COOKIE_EXPIRES_IN.replace("d", "")) * 24 * 60 * 60 * 1000
            ),

            sameSite:
                ENV_CONFIG.NODE_ENV === "development"
                    ? "lax"
                    : "none",
        });


        //* SEND RESPONSE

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

        //* CLEAR ACCESS TOKEN COOKIE

        res.clearCookie("access_token", {
            secure: ENV_CONFIG.NODE_ENV !== "development",
            httpOnly: true,

            sameSite:
                ENV_CONFIG.NODE_ENV === "development"
                    ? "lax"
                    : "none",
        });


        //* SEND RESPONSE

        sendResponse(res, {
            message: "Logout successful!",
            data: null,
            statusCode: 200,
        });

    }
);



//* GET PROFILE

export const getProfile = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        if (!req.user) {
            return next(
                new AppError("Unauthorized", 401)
            );
        }


        //* GET USER ID FROM AUTHENTICATED REQUEST

        const { _id } = req.user;


        //* FIND USER

        const profile = await User.findById(_id);


        if (!profile) {
            throw new AppError("User not found", 404);
        }


        //* SEND RESPONSE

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

        if (!email || !String(email).trim()) {
            throw new AppError("Email is required", 400);
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        // Generic response prevents revealing whether an account exists
        if (!user) {
            return sendResponse(res, {
                message: "If the account exists, an OTP has been sent",
                data: null,
                statusCode: 200
            });
        }

        //* GENERATE OTP

        const { otp, otpHash, expiresAt } = generateOtp();

        //* REMOVE PREVIOUS FORGOT PASSWORD OTP

        await Otp.deleteMany({
            userId: user._id,
            type: OtpType.FORGOT_PASSWORD
        });

        //* SAVE OTP HASH

        await Otp.create({
            userId: user._id,
            otpHash,
            type: OtpType.FORGOT_PASSWORD,
            expiresAt
        });

        //* SEND OTP EMAIL

        await sendEmail({
            to: user.email,
            subject: "Password Reset OTP",
            html: `
                <h2>Password Reset Request</h2>
                <p>Hello ${user.full_name},</p>
                <p>Your password reset OTP is:</p>
                <h1>${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>If you did not request this, please ignore this email.</p>
            `
        });

        sendResponse(res, {
            message: "If the account exists, an OTP has been sent",
            data: null,
            statusCode: 200
        });

    }
);

//* RESET PASSWORD

export const resetPassword = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { email, otp, newPassword } = req.body;

        if (!email || !otp || !newPassword) {
            throw new AppError(
                "Email, OTP and new password are required",
                400
            );
        }

        if (String(newPassword).length < 8) {
            throw new AppError(
                "Password must be at least 8 characters",
                400
            );
        }

        //* FIND USER

        const user = await User.findOne({
            email: String(email).trim().toLowerCase()
        });

        if (!user) {
            throw new AppError("Invalid OTP or email", 400);
        }

        //* FIND VALID OTP

        const otpRecord = await Otp.findOne({
            userId: user._id,
            type: OtpType.FORGOT_PASSWORD,
            isUsed: false,
            expiresAt: { $gt: new Date() }
        }).sort({ createdAt: -1 });

        if (!otpRecord) {
            throw new AppError("OTP expired or not found", 400);
        }

        //* CHECK OTP ATTEMPTS

        if (otpRecord.attempts >= 5) {
            await otpRecord.deleteOne();

            throw new AppError(
                "Maximum OTP attempts exceeded. Request a new OTP",
                429
            );
        }

        //* VERIFY OTP

        const isOtpValid = verifyOtp(
            String(otp),
            otpRecord.otpHash
        );

        if (!isOtpValid) {
            otpRecord.attempts += 1;
            await otpRecord.save();

            throw new AppError("Invalid OTP", 400);
        }

        //* HASH NEW PASSWORD

        const hashedPassword = await hashPassword(newPassword);

        //* UPDATE PASSWORD

        user.password = hashedPassword;
        await user.save();

        //* MARK OTP AS USED

        otpRecord.isUsed = true;
        await otpRecord.save();

        //*SEND PASSWORD RESET CONFIRMATION EMAIL
        try{
            await sendEmail({
                to:user.email,
                subject:"Password Reset Status | Medicare HMS ",
                html:`<h2>Password Reset Successful</h2>

                    <p>Hello ${user.full_name},</p>

                    <p>Your MediCare HMS account password has been
                    successfully reset.</p>

                    <p>If you made this change, no further action
                    is required.</p>

                    <p>If you did not reset your password, please
                    contact our support team immediately.</p>

                    <br/>

                    <p>Regards,</p>
                    <p><strong>MediCare HMS Team</strong></p>`
            });
        }catch(error){
            console.error("Password reset confirmation email failed",error);
        }


        sendResponse(res, {
            message: "Password reset successfully. Please login again",
            data: null,
            statusCode: 200
        });

    }
);


//* REQUEST EMAIL CHANGE OTP

export const requestEmailChange = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        if (!req.user) {
            throw new AppError("User not authenticated", 401);
        }

        const { newEmail } = req.body;

        if (!newEmail || !String(newEmail).trim()) {
            throw new AppError("New email is required", 400);
        }

        const normalizedEmail = String(newEmail).trim().toLowerCase();

        //* FIND CURRENT USER

        const user = await User.findById(req.user._id);

        if (!user) {
            throw new AppError("User not found", 404);
        }

        //* CHECK IF NEW EMAIL IS SAME

        if (normalizedEmail === user.email.toLowerCase()) {
            throw new AppError(
                "New email must be different from current email",
                400
            );
        }

        //* CHECK IF EMAIL ALREADY EXISTS

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            throw new AppError("Email already registered", 409);
        }

        //* GENERATE OTP

        const { otp, otpHash, expiresAt } = generateOtp();

        //* DELETE PREVIOUS EMAIL CHANGE OTP

        await Otp.deleteMany({
            userId: user._id,
            type: OtpType.CHANGE_EMAIL
        });

        //* SAVE OTP

        await Otp.create({
            userId: user._id,
            otpHash,
            type: OtpType.CHANGE_EMAIL,
            expiresAt,
            newEmail: normalizedEmail
        });

        //* SEND OTP TO NEW EMAIL

        await sendEmail({
            to: normalizedEmail,
            subject: "Verify Your New Email",
            html: `
                <h2>Email Change Verification</h2>
                <p>Hello ${user.full_name},</p>
                <p>Your email verification OTP is:</p>
                <h1>${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>If you did not request this change, please ignore this email.</p>
            `
        });

        sendResponse(res, {
            message: "OTP sent to your new email address",
            data: null,
            statusCode: 200
        });

    }
);


//* VERIFY EMAIL CHANGE OTP

export const verifyEmailChange = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        if (!req.user) {
            throw new AppError("User not authenticated", 401);
        }

        const { otp } = req.body;

        if (!otp) {
            throw new AppError("OTP is required", 400);
        }

        //* FIND USER

        const user = await User.findById(req.user._id);

        if (!user) {
            throw new AppError("User not found", 404);
        }

        //* FIND EMAIL CHANGE OTP

        const otpRecord = await Otp.findOne({
            userId: user._id,
            type: OtpType.CHANGE_EMAIL,
            isUsed: false,
            expiresAt: { $gt: new Date() }
        }).sort({ createdAt: -1 });

        if (!otpRecord || !otpRecord.newEmail) {
            throw new AppError("OTP expired or not found", 400);
        }

        //* CHECK ATTEMPTS

        if (otpRecord.attempts >= 5) {
            await otpRecord.deleteOne();

            throw new AppError(
                "Maximum OTP attempts exceeded. Request a new OTP",
                429
            );
        }

        //* VERIFY OTP

        const isOtpValid = verifyOtp(
            String(otp),
            otpRecord.otpHash
        );

        if (!isOtpValid) {
            otpRecord.attempts += 1;
            await otpRecord.save();

            throw new AppError("Invalid OTP", 400);
        }

        //* CHECK EMAIL AGAIN

        const existingUser = await User.findOne({
            email: otpRecord.newEmail,
            _id: { $ne: user._id }
        });

        if (existingUser) {
            throw new AppError("Email already registered", 409);
        }

        //* UPDATE EMAIL

        user.email = otpRecord.newEmail;
        await user.save();

        //* MARK OTP AS USED

        otpRecord.isUsed = true;
        await otpRecord.save();

        try {
        await sendEmail({
        to: user.email,
        subject: "Email Address Changed Successfully | MediCare HMS",
        html: `
            <h2>Email Address Changed Successfully</h2>

            <p>Hello ${user.full_name},</p>

            <p>
                Your MediCare HMS account email address has been
                successfully changed.
            </p>

            <p>
                Your new registered email address is:
                <strong>${user.email}</strong>
            </p>

            <p>
                You can now use this email address to log in to
                your MediCare HMS account.
            </p>

            <p>
                If you did not make this change, please contact
                our support team immediately.
            </p>

            <br/>

            <p>Regards,</p>
            <p><strong>MediCare HMS Team</strong></p>
        `
    });

    } catch (error) {
    console.error("Email change confirmation failed:", error);
   }

        sendResponse(res, {
            message: "Email changed successfully",
            data: {
                email: user.email
            },
            statusCode: 200
        });

    }
);


// Edit user profile
export const editProfile = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        // 1. Check whether the user is authenticated
        if (!req.user) {
            throw new AppError("User not authenticated", 401);
        }

        // 2. Get the logged-in user's ID
        const { _id } = req.user;

        // 3. Get editable fields from request body
        const { full_name, phone } = req.body;

        // 4. Find the user in the database
        const user = await User.findById(_id);

        if (!user) {
            throw new AppError("User not found", 404);
        }

        // 5. Update only the fields provided by the user
        if (full_name !== undefined) {
            if (typeof full_name !== "string" || full_name.trim().length < 3) {
                throw new AppError("Full name must contain at least 3 characters", 400);
            }

            user.full_name = full_name.trim();
        }

        if (phone !== undefined) {
            if (phone !== null && (typeof phone !== "string" || phone.trim().length < 10 || phone.trim().length > 15)) {
                throw new AppError("Phone number must be between 10 and 15 characters", 400);
            }

            user.phone = phone === null || phone.trim() === "" ? undefined : phone.trim();
        }

        // 6. Save updated information
        await user.save();

        // 7. Send response
        sendResponse(res, {
            message: "Profile updated successfully",
            data: user,
            statusCode: 200,
        });
    }
);

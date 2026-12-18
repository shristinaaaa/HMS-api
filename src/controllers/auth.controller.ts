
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
                ENV_CONFIG.COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000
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


//*forgot pw l->login nai hudaina email ma otp match vayo vane pw reset garne
//*change email

//*update profile image  
export const changeProfileImage=catchasync(
    async(req: Request, res: Response, next: NextFunction)=>{
       if(!req.user){
        throw new AppError("User not authenticated",401);
       } 
       const{_id}=req.user;
       const file=req.file;
       if(!file) throw new AppError("image is required",400);
       const user=await User.findById(_id);
       if(!user) throw new AppError("profile not found",400);
       const {public_id,path}=await uploadFileToCloudinary(file,"/profileimg");
       if(user.profile_image) {
        await deleteFileFromCloudinary(user.profile_image?.public_id);
       }
       user.profile_image={
        public_id,path,
       };
       await user.save();
       sendResponse(res,
        {
        message:'profile updated',
        data:user,
        statusCode:200,
        });
      });
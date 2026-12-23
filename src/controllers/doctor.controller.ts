
import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Doctor from "../models/doctor.model";
import User from "../models/user.model";
import DoctorCategory from "../models/doctorcategory.model";
import AppError from "../utils/appError.utils";
import sendResponse from "../utils/sendresponse.utils";
import { catchasync } from "../utils/catchasync.utils";
import { Role } from "../types/enum.types";
import { getpagination } from "../utils/pagination.utils";


//* CREATE DOCTOR

export const createDoctor = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const {
            userId,
            category,
            qualification,
            license_number,
            experience,
        } = req.body;

        //* check userId
        if (!userId) {
            throw new AppError("User ID is required", 400);
        }

        //* check whether user exists
        const user = await User.findById(userId);

        if (!user) {
            throw new AppError("User not found", 404);
        }

        //* check user role
        if (user.role !== Role.DOCTOR) {
            throw new AppError("User is not registered as a doctor", 400);
        }

        //* check whether doctor profile already exists
        const existingDoctor = await Doctor.findOne({ userId });

        if (existingDoctor) {
            throw new AppError("Doctor profile already exists", 409);
        }

        //* check category
        if (!category) {
            throw new AppError("Doctor category is required", 400);
        }

        //* validate category ID
        const categoryId = String(category);

        if (!mongoose.Types.ObjectId.isValid(categoryId)) {
            throw new AppError("Invalid doctor category ID", 400);
        }

        //* check whether category exists
        const existingCategory = await DoctorCategory.findById(categoryId);

        if (!existingCategory) {
            throw new AppError("Doctor category not found", 404);
        }

        //* create doctor
        const doctor = await Doctor.create({
            userId,
            category: categoryId,
            qualification,
            license_number,
            experience,
        });

        const populatedDoctor = await Doctor.findById(doctor._id)
            .populate("userId", "full_name email phone profile_image")
            .populate("category", "name description image");//fetches a doctor from MongoDB and also fetches the related User and DoctorCategory details using populate().

        //* send success response
        sendResponse(res, {
            message: "Doctor created successfully!",
            data: populatedDoctor,
            statusCode: 201,
        });
    }
);


//* GET ALL DOCTORS

export const getAllDoctors = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const filter: any = {};//This object will contain the conditions used to search for doctors in MongoDB.

        const {
            query,
            category,
            minexperience,
            maxexperience,
            is_approved,
            page = 1,
            limit = 10,
        } = req.query;

        const currentpage = Math.max(1, Number(page) || 1);//The || operator checks whether the left side is truthy or falsy.If the left side is falsy, it returns 1.
        const perpage = Math.max(1, Number(limit) || 10);
        const skip = (currentpage - 1) * perpage;

        //* search by qualification and category name
        if (query) {

            const matchingCategories = await DoctorCategory.find({
                name: {
                    $regex: String(query),//regex Allows partial text matching.
                    $options: "i",
                },
            }).select("_id");

            const categoryIds = matchingCategories.map(
                (item) => item._id
            );

            filter.$or = [
                {
                    qualification: {
                        $regex: String(query),
                        $options: "i",
                    },
                },
                {
                    category: { $in: categoryIds },//It finds doctors belonging to either of those categories,which are in categoryid
                },
            ];
        }

        //* filter by category ID
        if (category) {

            const categoryId = String(category);

            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                throw new AppError("Invalid doctor category ID", 400);
            }

            filter.category = new mongoose.Types.ObjectId(categoryId);
        }

        //* filter by experience
        if (minexperience !== undefined || maxexperience !== undefined) {

            filter.experience = {};

            if (minexperience !== undefined) {
                filter.experience.$gte = Number(minexperience);
            }

            if (maxexperience !== undefined) {
                filter.experience.$lte = Number(maxexperience);
            }
        }

        //* filter by approval status
        if (is_approved !== undefined) {
            filter.is_approved = String(is_approved) === "true";
        }

        //* get doctors
        const doctors = await Doctor.find(filter)
            .populate("userId", "full_name email phone profile_image")
            .populate("category", "name description image")
            .limit(perpage)
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await Doctor.countDocuments(filter);

        //* send success response
        sendResponse(res, {
            message: "Doctors fetched successfully!",
            data: {
                doctors,
                pagination: getpagination(currentpage, perpage, total),
            },
            statusCode: 200,
        });
    }
);


//* GET SINGLE DOCTOR

export const getDoctorById = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { id } = req.params;
        const doctorId = String(id);

        //* find doctor by ID
        const doctor = await Doctor.findById(doctorId)
            .populate("userId", "full_name email phone profile_image")
            .populate("category", "name description image");

        if (!doctor) {
            throw new AppError("Doctor not found", 404);
        }

        //* send success response
        sendResponse(res, {
            message: "Doctor fetched successfully!",
            data: doctor,
            statusCode: 200,
        });
    }
);


//* GET DOCTORS BY CATEGORY

export const getDoctorsByCategory = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const category = String(req.params.category);

        const {
            page = 1,
            limit = 10,
        } = req.query;

        const currentpage = Math.max(1, Number(page) || 1);
        const perpage = Math.max(1, Number(limit) || 10);
        const skip = (currentpage - 1) * perpage;

        //* validate category ID
        if (!mongoose.Types.ObjectId.isValid(category)) {
            throw new AppError("Invalid doctor category ID", 400);
        }

        //* check whether category exists
        const existingCategory = await DoctorCategory.findById(category);

        if (!existingCategory) {
            throw new AppError("Doctor category not found", 404);
        }

        //* find doctors by category ID
        const filter = {
            category: new mongoose.Types.ObjectId(category),
        };

        const doctors = await Doctor.find(filter)
            .populate("userId", "full_name email phone profile_image")
            .populate("category", "name description image")
            .limit(perpage)
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await Doctor.countDocuments(filter);

        //* send success response
        sendResponse(res, {
            message: "Doctors fetched by category successfully!",
            data: {
                doctors,
                pagination: getpagination(currentpage, perpage, total),
            },
            statusCode: 200,
        });
    }
);


//* UPDATE DOCTOR

export const updateDoctor = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { id } = req.params;

        const {
            category,
            qualification,
            license_number,
            experience,
        } = req.body;

        //* find doctor
        const doctor = await Doctor.findById(String(id));

        if (!doctor) {
            throw new AppError("Doctor not found", 404);
        }

        //* update category
        if (category !== undefined) {

            const categoryId = String(category);

            //* validate category ID
            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                throw new AppError("Invalid doctor category ID", 400);
            }

            //* check whether category exists
            const existingCategory = await DoctorCategory.findById(categoryId);

            if (!existingCategory) {
                throw new AppError("Doctor category not found", 404);
            }

            doctor.category = new mongoose.Types.ObjectId(categoryId);
        }

        //* update qualification
        if (qualification !== undefined) {
            doctor.qualification = qualification;
        }

        //* update license number
        if (license_number !== undefined) {
            doctor.license_number = license_number;
        }

        //* update experience
        if (experience !== undefined) {
            doctor.experience = experience;
        }

        //* save updated doctor
        await doctor.save();

        const updatedDoctor = await Doctor.findById(String(id))
            .populate("userId", "full_name email phone profile_image")
            .populate("category", "name description image");

        //* send success response
        sendResponse(res, {
            message: "Doctor updated successfully!",
            data: updatedDoctor,
            statusCode: 200,
        });
    }
);


//* DELETE DOCTOR

export const deleteDoctor = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { id } = req.params;

        //* find and delete doctor
        const doctor = await Doctor.findByIdAndDelete(String(id));

        if (!doctor) {
            throw new AppError("Doctor not found", 404);
        }

        //* send success response
        sendResponse(res, {
            message: "Doctor deleted successfully!",
            data: null,
            statusCode: 200,
        });
    }
);


//* APPROVE DOCTOR

export const approveDoctor = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { id } = req.params;

        //* find doctor
        const doctor = await Doctor.findById(String(id));

        if (!doctor) {
            throw new AppError("Doctor not found", 404);
        }

        //* approve doctor
        doctor.is_approved = true;

        await doctor.save();

        const approvedDoctor = await Doctor.findById(String(id))
            .populate("userId", "full_name email phone profile_image")
            .populate("category", "name description image");

        //* send success response
        sendResponse(res, {
            message: "Doctor approved successfully!",
            data: approvedDoctor,
            statusCode: 200,
        });
    }
);


//*FETCH APPROVED DOCTORS

export const getApprovedDoctors = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const doctors = await Doctor.find({
            is_approved: true,
        })
            .populate("userId", "full_name email")
            .populate("category", "name");

        sendResponse(res, {
            message: "Approved doctors fetched successfully!",
            data: doctors,
            statusCode: 200,
        });
    }
);

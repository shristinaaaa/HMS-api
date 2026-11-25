
import { Request, Response, NextFunction } from "express";
import DoctorCategory from "../models/doctorcategory.model";
import AppError from "../utils/appError.utils";
import sendResponse from "../utils/sendresponse.utils";
import { catchasync } from "../utils/catchasync.utils";
import {
    deleteFileFromCloudinary,
    uploadFileToCloudinary,
} from "../utils/cloudinary.utils";
import { getpagination } from "../utils/pagination.utils";

const folder = "/doctor_categories";


//* GET ALL DOCTOR CATEGORIES

export const getAllDoctorCategories = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const filter: any = {};

        const {
            query,
            page = 1,
            limit = 10,
        } = req.query;

        const currentpage = Math.max(1, Number(page) || 1);
        const perpage = Math.max(1, Number(limit) || 10);
        const skip = (currentpage - 1) * perpage;

        //* search by name and description
        if (query) {
            filter.$or = [
                {
                    name: {
                        $regex: String(query),
                        $options: "i",
                    },
                },
                {
                    description: {
                        $regex: String(query),
                        $options: "i",
                    },
                },
            ];
        }

        //* get categories
        const categories = await DoctorCategory.find(filter)
            .limit(perpage)
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await DoctorCategory.countDocuments(filter);

        //* send success response
        sendResponse(res, {
            message: "Doctor categories fetched successfully!",
            data: {
                categories,
                pagination: getpagination(currentpage, perpage, total),
            },
            statusCode: 200,
        });
    }
);


//* GET DOCTOR CATEGORY BY ID

export const getDoctorCategoryById = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { id } = req.params;

        //* find category
        const category = await DoctorCategory.findById(id);

        if (!category) {
            throw new AppError("Doctor category not found", 404);
        }

        //* send success response
        sendResponse(res, {
            message: "Doctor category fetched successfully!",
            data: category,
            statusCode: 200,
        });
    }
);


//* CREATE DOCTOR CATEGORY

export const createDoctorCategory = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { name, description } = req.body;
        const file = req.file;

        //* check image
        if (!file) {
            throw new AppError("Doctor category image is required", 400);
        }

        //* check duplicate category
        const existingCategory = await DoctorCategory.findOne({
            name: name.trim(),
        });

        if (existingCategory) {
            throw new AppError("Doctor category already exists", 409);
        }

        //* create category
        const category = new DoctorCategory({
            name,
            description,
        });

        //* upload image to Cloudinary
        const { path, public_id } = await uploadFileToCloudinary(
            file,
            folder
        );

        category.image = {
            path,
            public_id,
        };

        //* save category
        await category.save();

        //* send success response
        sendResponse(res, {
            message: "Doctor category created successfully!",
            data: category,
            statusCode: 201,
        });
    }
);


//* UPDATE DOCTOR CATEGORY

export const updateDoctorCategory = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { id } = req.params;
        const { name, description } = req.body;
        const file = req.file;

        //* find category
        const category = await DoctorCategory.findById(id);

        if (!category) {
            throw new AppError("Doctor category not found", 404);
        }

        //* update name
        if (name !== undefined) {

            //* check whether another category has the same name
            const existingCategory = await DoctorCategory.findOne({
                name: name.trim(),
                _id: { $ne: id },
            });

            if (existingCategory) {
                throw new AppError("Doctor category name already exists", 409);
            }

            category.name = name;
        }

        //* update description
        if (description !== undefined) {
            category.description = description;
        }

        //* update image if a new file is uploaded
        if (file) {

            //* upload new image
            const { path, public_id } = await uploadFileToCloudinary(
                file,
                folder
            );

            //* delete old image
            await deleteFileFromCloudinary(
                category.image.public_id
            );

            //* replace old image
            category.image = {
                path,
                public_id,
            };
        }

        //* save updated category
        await category.save();

        //* send success response
        sendResponse(res, {
            message: "Doctor category updated successfully!",
            data: category,
            statusCode: 200,
        });
    }
);


//* DELETE DOCTOR CATEGORY

export const deleteDoctorCategory = catchasync(
    async (req: Request, res: Response, next: NextFunction) => {

        const { id } = req.params;

        //* find category
        const category = await DoctorCategory.findById(id);

        if (!category) {
            throw new AppError("Doctor category not found", 404);
        }

        //* delete category image from Cloudinary
        await deleteFileFromCloudinary(
            category.image.public_id
        );

        //* delete category from database
        await category.deleteOne();

        //* send success response
        sendResponse(res, {
            message: "Doctor category deleted successfully!",
            data: null,
            statusCode: 200,
        });
    }
);

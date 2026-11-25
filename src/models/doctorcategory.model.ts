
import mongoose, { Document } from "mongoose";
import imageschema from "./image.model";

interface IDoctorCategory extends Document {
    name: string;
    description: string;
    image: {
        path: string;
        public_id: string;
    };
}

const doctorCategorySchema = new mongoose.Schema<IDoctorCategory>(
    {
        name: {
            type: String,
            required: [true, "Category name is required"],
            trim: true,
            unique: true,
        },

        description: {
            type: String,
            required: [true, "Category description is required"],
            trim: true,
        },

        image: {
            type: imageschema,
            required: [true, "Category image is required"],
        },
    },
    {
        timestamps: true,
    }
);

const DoctorCategory = mongoose.model<IDoctorCategory>(
    "DoctorCategory",
    doctorCategorySchema
);

export default DoctorCategory;

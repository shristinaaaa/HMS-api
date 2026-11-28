
import User from "../models/user.model";
import { Role } from "../types/enum.types";
import ENV_CONFIG from "../config/env.config";
import { hashPassword } from "../utils/bcrypt.utils";
import Admin from "../models/admin.model";

export const createAdmin = async () => {

    //* check if admin already exists
    const existingAdmin = await User.findOne({
        role: Role.ADMIN,
    });

    if (existingAdmin) {
        console.log("Admin already exists!");
        return;
    }

    //* get admin details from env
    const full_name = ENV_CONFIG.ADMIN_NAME;
    const email = ENV_CONFIG.ADMIN_EMAIL?.toLowerCase().trim();
    const password = ENV_CONFIG.ADMIN_PASSWORD;
    const phone = ENV_CONFIG.ADMIN_PHONE;

    //* validate admin details
    if (!full_name || !email || !password || !phone) {
        throw new Error("Admin environment variables are missing");
    }

    //* check whether email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw new Error("Email is already registered with another user");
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
    await Admin.create({
        userId:admin._id
    })

    console.log("Admin created successfully!", admin.email);
};


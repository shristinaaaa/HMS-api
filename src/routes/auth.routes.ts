
import express from "express";

import {
    getProfile,
    login,
    logout,
    register,
    forgotPassword,
    resetPassword,
    requestEmailChange,
    verifyEmailChange,
    editProfile,
} from "../controllers/auth.controller";

import { validate } from "../middlewares/validator.middleware";

import {
    loginvalidatorschema,
    registervalidatorschema
} from "../validators/auth.validator";

import multerFileUploader from "../middlewares/multer.middleware";
import { authenticate } from "../middlewares/auth.middleware";

const router = express.Router();

const upload = multerFileUploader();


//* REGISTER
router.post(
    "/register",
    upload.single("profile_image"),
    validate(registervalidatorschema),
    register
);


//* LOGIN
router.post(
    "/login",
    validate(loginvalidatorschema),
    login
);


//* LOGOUT
router.post(
    "/logout",
    logout
);


//* GET LOGGED-IN USER PROFILE
router.get(
    "/profile",
    authenticate(),
    getProfile
);


//* FORGOT PASSWORD - SEND OTP
router.post(
    "/forgot-password",
    forgotPassword
);


//* RESET PASSWORD
router.post(
    "/reset-password",
    resetPassword
);


//* REQUEST EMAIL CHANGE OTP
router.post(
    "/request-email-change",
    authenticate(),
    requestEmailChange
);


//* VERIFY EMAIL CHANGE OTP
router.post(
    "/verify-email-change",
    authenticate(),
    verifyEmailChange
);


//* EDIT USER PROFILE
router.patch(
    "/edit-profile",
    authenticate(),
    editProfile
);


export default router;


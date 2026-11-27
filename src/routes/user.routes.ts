
import { Router } from "express";

import {
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    updateUserStatus,
} from "../controllers/user.controller";

import { validate } from "../middlewares/validator.middleware";
import { authenticate } from "../middlewares/auth.middleware";
import { Role } from "../types/enum.types";

import {
    updateuserstatusvalidatorschema,
    updateuservalidatorschema
} from "../validators/user.validator";

const router = Router();

// GET ALL USERS
router.get("/", authenticate([Role.ADMIN]), getAllUsers);

// GET SINGLE USER
router.get("/:id", authenticate([Role.ADMIN]), getUserById);

// UPDATE USER
router.patch(
    "/:id",
    authenticate([Role.ADMIN]),
    validate(updateuservalidatorschema),
    updateUser
);

// ACTIVATE / DEACTIVATE USER
router.patch(
    "/:id/status",
    authenticate([Role.ADMIN]),
    validate(updateuserstatusvalidatorschema),
    updateUserStatus
);

// DELETE USER
router.delete("/:id", authenticate([Role.ADMIN]), deleteUser);

export default router;

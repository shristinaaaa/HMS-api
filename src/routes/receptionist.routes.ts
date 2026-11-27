
import { Router } from "express";

import {
    createReceptionist,
    deleteReceptionist,
    getAllReceptionists,
    getReceptionistById,
    updateReceptionist
} from "../controllers/receptionist.controller";

import { authenticate } from "../middlewares/auth.middleware";
import { Role } from "../types/enum.types";

const router = Router();

router.post(
    "/",
    authenticate([Role.ADMIN]),
    createReceptionist
);

router.get(
    "/",
    authenticate([Role.ADMIN]),
    getAllReceptionists
);

router.get(
    "/:id",
    authenticate([Role.ADMIN]),
    getReceptionistById
);

router.patch(
    "/:id",
    authenticate([Role.ADMIN]),
    updateReceptionist
);

router.delete(
    "/:id",
    authenticate([Role.ADMIN]),
    deleteReceptionist
);

export default router;

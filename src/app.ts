
import express, { NextFunction, Request, Response } from "express";
import errorHandler from "./middlewares/errorHandler.middleware";
import AppError from "./utils/appError.utils";
import cookieParser from "cookie-parser";
import cors from 'cors';

//* importing routes
import routes from "./routes";

const app = express();

//* GLOBAL MIDDLEWARES

app.use(
    cors({
        origin: "http://localhost:3000",
        credentials: true,
    })
)

app.use(cookieParser());

//* Parse incoming JSON requests
app.use(express.json({ limit: "10mb" }));

//* Parse URL-encoded requests
app.use(express.urlencoded({ extended: true }));

//* Make uploads folder publicly accessible
app.use(
    "/api/v1/uploads",
    express.static("uploads")
);

//* TEST ROUTE
app.get("/", (req, res) => {
    res.status(200).json({
        message: "server is up and running",
        status: "success",
        success: true,
        data: null,
    });
});

//* USING ROUTES
app.use("/api/v1", routes);

//* PATH NOT FOUND MIDDLEWARE
app.use(
    (req: Request, res: Response, next: NextFunction) => {
        const message = `cant use ${req.method} on ${req.path}`;
        next(new AppError(message, 404));
    }
);

//* ERROR HANDLER MIDDLEWARE
app.use(errorHandler);

export default app;

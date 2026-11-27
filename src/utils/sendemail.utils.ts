
import nodemailer from "nodemailer";
import AppError from "./appError.utils";

//* Create email transporter

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: process.env.EMAIL_SECURE === "true",

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    },
});

//* Send email utility

interface SendEmailOptions {
    to: string;
    subject: string;
    html: string;
}

const sendEmail = async ({
    to,
    subject,
    html,
}: SendEmailOptions) => {

    try {

        if (
            !process.env.EMAIL_USER ||
            !process.env.EMAIL_PASSWORD
        ) {
            throw new AppError(
                "Email credentials are missing from environment variables",
                500
            );
        }

        const info = await transporter.sendMail({
            from: `"Hospital Management System" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            html,
        });

        return info;

    } catch (error) {

        console.error("Email sending failed:", error);

        throw new AppError(
            "Failed to send email. Please try again later.",
            500
        );
    }
};

export default sendEmail;

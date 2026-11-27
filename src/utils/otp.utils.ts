
import { randomInt, createHmac, timingSafeEqual } from "crypto";

const OTP_SECRET = process.env.OTP_SECRET;

if (!OTP_SECRET) {
    throw new Error("OTP_SECRET is missing from environment variables");
}

// Generate a 6-digit OTP
export const generateOtp = () => {

    const otp = randomInt(100000, 1000000).toString();

    // Hash OTP using a secret key
    const otpHash = createHmac("sha256", OTP_SECRET!)
        .update(otp)
        .digest("hex");

    // OTP expires after 5 minutes
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    return {
        otp,
        otpHash,
        expiresAt,
    };
};

// Verify entered OTP
export const verifyOtp = (otp: string, storedHash: string) => {

    const enteredHash = createHmac("sha256", OTP_SECRET!)
        .update(otp)
        .digest("hex");

    return timingSafeEqual(
        Buffer.from(enteredHash, "hex"),
        Buffer.from(storedHash, "hex")
    );
};

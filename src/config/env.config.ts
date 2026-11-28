import 'dotenv/config'

const ENV_CONFIG={
    NODE_ENV:process.env.NODE_ENV ??'development',
    PORT: process.env.PORT ?? 8080,
    DB_URI:process.env.DB_URI!!,// exclamation ko matlab db_uri ko value sure aauxa vaneko

    //*jwt
    JWT_SECRET:process.env.JWT_SECRET,
    JWT_EXPIRES_IN:process.env.JWT_EXPIRES_IN ?? '7d',


    //*cookie
    COOKIE_EXPIRES_IN:Number(process.env.COOKIE_EXPIRES_IN),
   
    //*nodemailer

    //*cloudinary
    CLOUDINARY_CLOUD_NAME:process.env.CLOUDINARY_CLOUD_NAME!!,
    CLOUDINARY_API_KEY:process.env.CLOUDINARY_API_KEY!!,
    CLOUDINARY_API_SECRET:process.env.CLOUDINARY_API_SECRET!!,

    //*admin details
    ADMIN_NAME:process.env.ADMIN_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_PHONE: process.env.ADMIN_PHONE,

    //*nodemailer
    SMTP_HOST:process.env.SMTP_HOST!!,
    SMTP_PORT:process.env.SMTP_PORT!!,
    SMTP_SERVICE:process.env.SMTP_SERVICE!!,
    SMTP_USER:process.env.SMTP_USER!!,
    SMTP_PASS:process.env.SMTP_PASS!!,
    SMTP_MAIL_FROM:process.env.SMTP_MAIL_FROM!!,
}

export default ENV_CONFIG;
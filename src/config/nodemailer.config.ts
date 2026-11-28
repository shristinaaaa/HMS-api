import nodemailer from "nodemailer";//googlmyaccount->security and sign in ->2 step verification on->App password->
import ENV_CONFIG from "./env.config";

const transporter=nodemailer.createTransport({
    host:ENV_CONFIG.SMTP_HOST,
    service:ENV_CONFIG.SMTP_SERVICE,
    port:Number(ENV_CONFIG.SMTP_PORT),
    secure:Number(ENV_CONFIG.SMTP_PORT)===465,
    auth:{
        user:ENV_CONFIG.SMTP_USER,
        pass:ENV_CONFIG.SMTP_PASS,
    }
});

export const verifySmtpConnection=async()=>{
    try{
        await transporter.verify();
        console.log("server is ready to send email");
    }catch(error){
        console.log(error);
    }
};

export default transporter;
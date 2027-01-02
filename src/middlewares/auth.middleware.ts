import { NextFunction, Request, Response } from "express"
import AppError from "../utils/appError.utils";
import { verifyToken } from "../utils/jwt.utils";
import { Role } from "../types/enum.types";


export const authenticate =(roles?:Role[])=>{
    return async (req:Request,res:Response,next:NextFunction)=>{
        try{
            console.log("authenticate middleware");
            //*get access token
            const token = req.cookies["access_token"] ||
            (req.headers.authorization?.startsWith("Bearer ")
            ? req.headers.authorization.split(" ")[1]
            : undefined);
            if(!token){
                throw new AppError("unauthorized, login required",401);
            }
            //*verify access token
            const decoded_data=verifyToken(token);
            if(!decoded_data){
                throw new AppError("unauthorized,access denied",401);
            }

            //Attach loggedin user to request
            req.user={
                _id:decoded_data._id.toString(),
                email:decoded_data.email,
                role:decoded_data.role
            };

            //*role based access
            if(roles && !roles.includes(decoded_data.role)){
                throw new AppError("forbidden ,access denied",403);
            }
            next();

        }catch(error){
            if(error instanceof Error && error.name === "TokenExpiredError"){
                next(new AppError("Session expired.Please login again",401));
                return;
            }
            next(error);
        }
    };
};
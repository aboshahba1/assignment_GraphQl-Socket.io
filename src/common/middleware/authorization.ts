import { type NextFunction, type Request, type Response } from "express";
import { AppError } from "../utils/globalErrorHandling.js";
import { RoleEnum } from "../enum/user.enum.js";

export const authorization = (allowedRoles: RoleEnum[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                throw new AppError("User not authenticated", 401);
            }

            if (!allowedRoles.includes(req.user.role as RoleEnum)) {
                throw new AppError("You are not authorized", 403);
            }

            next();

        } catch (error) {
            next(error);
        }
    };
};
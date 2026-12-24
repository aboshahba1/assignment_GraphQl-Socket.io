
import { type NextFunction, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import { GraphQLError } from "graphql";
import { ACCESS_TOKEN_SIGNATURE } from "../../config/config.service.js";
import { AppError } from "../utils/globalErrorHandling.js";
import { getValue } from "../../DB/service/redis.service.js";
import UserRepository from "../../DB/repositories/user.repository.js";
import userModel from "../../DB/models/user.model.js";
import { Compare } from "../security/hash.js";

export interface TokenPayload {
    id: string;
    email: string;
    jti: string;
    role: string;
}

export const decoded_and_fetch_user = async (authorization: string) => {

    if (!authorization) {
        throw new AppError("Token not exist", 401);
    }

    const [prefix, token] = authorization.split(" ");

    if (!token) {
        throw new AppError("Token not exist", 401);
    }

    switch (prefix) {
        case "Bearer": {
            const decoded = jwt.verify(
                token,
                ACCESS_TOKEN_SIGNATURE
            ) as TokenPayload;

            if (!decoded.jti) {
                throw new AppError("Invalid token", 401);
            }

            const session = await getValue(`session::${decoded.jti}`);

            if (!session || String(session) !== decoded.id) {
                throw new AppError("Session expired or revoked", 401);
            }

            const user = await UserRepository.findUserById(decoded.id);

            if (!user) {
                throw new AppError("User not found", 400);
            }

            return { data: user, decoded };
        }

        default:
            throw new AppError("Invalid authentication prefix", 401);
    }
};

export const authentication = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith("Bearer ")) {
            throw new AppError("Token is required", 401);
        }

        const result = await decoded_and_fetch_user(authorization);

        req.user = result.decoded;

        next();

    } catch (error) {
        next(error);
    }
};

// ================= GraphQL Authentication =================

export const authentication_gql = async (authorization: string) => {

    if (!authorization) {
        throw new GraphQLError("authorization not exist");
    }

    const [prefix, token] = authorization.split(" ");

    if (!token) {
        throw new GraphQLError("token not exist");
    }

    switch (prefix) {

        case "Bearer": {
            try {
                const decoded = jwt.verify(
                    token,
                    ACCESS_TOKEN_SIGNATURE
                ) as TokenPayload;

                if (!decoded.jti) {
                    throw new GraphQLError("Invalid token");
                }

                const session = await getValue(`session::${decoded.jti}`);

                if (!session || String(session) !== decoded.id) {
                    throw new GraphQLError("Session expired or revoked");
                }

                const user = await UserRepository.findUserById(decoded.id);

                if (!user) {
                    throw new GraphQLError("User not found");
                }

                return { user, decoded };

            } catch (error) {
                if (error instanceof GraphQLError) {
                    throw error;
                }

                throw new GraphQLError("Invalid or expired token");
            }
        }

        case "Basic": {
            try {
                const data = Buffer.from(token, "base64").toString();
                const separatorIndex = data.indexOf(":");

                if (separatorIndex === -1) {
                    throw new GraphQLError("Invalid Basic authorization");
                }

                const email = data.slice(0, separatorIndex);
                const password = data.slice(separatorIndex + 1);

                if (!email || !password) {
                    throw new GraphQLError("Email and password are required");
                }

                const user = await UserRepository.findOne({
                    model: userModel,
                    filter: { email: email.toLowerCase() }
                });

                if (!user) {
                    throw new GraphQLError("User not found");
                }

                if (!user.password) {
                    throw new GraphQLError("Password not found");
                }

                const isPasswordValid = await Compare(
                    password,
                    user.password
                );

                if (!isPasswordValid) {
                    throw new GraphQLError("Invalid password");
                }

                return { user, decoded: null };

            } catch (error) {
                if (error instanceof GraphQLError) {
                    throw error;
                }

                throw new GraphQLError("Basic authentication failed");
            }
        }

        default:
            throw new GraphQLError("Invalid authentication prefix");
    }
};

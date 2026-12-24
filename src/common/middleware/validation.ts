
import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/globalErrorHandling.js";
import { GraphQLError } from "graphql";

type ReqType = keyof Request;
type SchemaType = Partial<Record<ReqType, ZodType>>;

// Express Validation
export const Validation = (schema: SchemaType) => {
    return async (req: Request, res: Response, next: NextFunction) => {

        const ResultError: string[] = [];

        for (const key of Object.keys(schema) as ReqType[]) {
            const currentSchema = schema[key];

            if (!currentSchema) continue;

            const result = currentSchema.safeParse(req[key]);

            if (!result.success) {
                ResultError.push(
                    ...result.error.issues.map(issue => issue.message)
                );
            }
        }

        if (ResultError.length > 0) {
            throw new AppError(ResultError.join(", "), 400);
        }

        next();
    };
};

// GraphQL Validation
export const ValidationGQL = (schema: ZodType) => {
    return (args: any) => {
        const result = schema.safeParse(args);

        if (!result.success) {
            throw new GraphQLError(
                result.error.issues.map(issue => issue.message).join(", "),
                {
                    extensions: {
                        code: "BAD_USER_INPUT"
                    }
                }
            );
        }

        return result.data;
    };
};

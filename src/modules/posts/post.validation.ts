
import * as z from "zod";
import { generalRules } from "../../common/utils/generalRules.js";
import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum.js";

export const createPostSchema = {
    body: z.strictObject({
        content: z.string().min(1).trim().optional(),
        attachments: z.array(generalRules.file).optional(),

        allowComment: z.enum(AllowEnum).default(AllowEnum.allow),
        availability: z.enum(AvailabilityEnum).default(AvailabilityEnum.public),
        tags: z.array(generalRules.id).optional()

    }).superRefine((args, ctx) => {

        // Content is required if there are no attachments
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                path: ["content"]
            });
        }

        // Check for duplicate tags
        if (args.tags?.length) {
            const uniqueTags = new Set(args.tags);

            if (args.tags.length !== uniqueTags.size) {
                ctx.addIssue({
                    code: "custom",
                    message: "Duplicate on tags id",
                    path: ["tags"]
                });
            }
        }

    })
};


export const updatePostSchema = {
    body: z.strictObject({
        content: z.string().min(1).trim().optional(),
        attachments: z.array(generalRules.file).optional(),
        allowComment: z.enum(AllowEnum).optional(),
        availability: z.enum(AvailabilityEnum).optional(),
        tags: z.array(generalRules.id).optional()
    }).refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one field is required"
        }
    )
};


import * as z from "zod";
import { generalRules } from "../../common/utils/generalRules.js";


export const createCommentSchema = {
    params: z.strictObject({
        postId: generalRules.id
    }),
    body: z.strictObject({
        content: z.string().min(1).trim(),
        parentId: generalRules.id.optional()
    })
};


export const getPostCommentsSchema = {
    params: z.strictObject({
        postId: generalRules.id
    })
};

export const getSingleCommentSchema = {
    params: z.strictObject({
        id: generalRules.id
    })
};

export const updateCommentSchema = {
    params: z.strictObject({
        id: generalRules.id
    }),
    body: z.strictObject({
        content: z.string().min(1).trim()
    })
};

export const deleteCommentSchema = {
    params: z.strictObject({
        id: generalRules.id
    })
};


import { Router } from "express";
import { authentication } from "../../common/middleware/authentication.js";
import { Validation } from "../../common/middleware/validation.js";
import CS from "./comment.service.js";
import {
    createCommentSchema,
    getPostCommentsSchema,
    getSingleCommentSchema,
    updateCommentSchema,
    deleteCommentSchema
} from "./comment.validation.js";

const commentRouter = Router();

commentRouter.post("/createComment/:postId", authentication, Validation(createCommentSchema), CS.createComment);
commentRouter.get("/getPostComments/:postId", authentication, Validation(getPostCommentsSchema), CS.getPostComments);
commentRouter.get("/getSingleComment/:id", authentication, Validation(getSingleCommentSchema), CS.getSingleComment);
commentRouter.patch("/updateComment/:id", authentication, Validation(updateCommentSchema), CS.updateComment);
commentRouter.delete("/deleteComment/:id", authentication, Validation(deleteCommentSchema), CS.deleteComment);

export default commentRouter;

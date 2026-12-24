
import { Router } from "express";
import { authentication } from "../../common/middleware/authentication.js";
import { Validation } from "../../common/middleware/validation.js";
import PS from "./post.service.js";

import {
    createPostSchema,
    updatePostSchema
} from "./post.validation.js";

const postRouter = Router();

postRouter.post("/createPost", authentication, Validation(createPostSchema), PS.createPost);
postRouter.get("/getAllPosts", authentication, PS.getAllPosts);
postRouter.get("/getSinglePost/:id", authentication, PS.getSinglePost);
postRouter.patch("/updatePost/:id", authentication, Validation(updatePostSchema), PS.updatePost);
postRouter.patch("/likePost/:id", authentication, PS.likePost);
postRouter.delete("/deletePost/:id", authentication, PS.deletePost);

export default postRouter;

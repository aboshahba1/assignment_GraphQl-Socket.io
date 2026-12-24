
import { Router } from "express";
import { authentication } from "../../common/middleware/authentication.js";
import { Validation } from "../../common/middleware/validation.js";
import US from "./user.service.js";
import { authorization } from "../../common/middleware/authorization.js";
import { RoleEnum } from "../../common/enum/user.enum.js";

import {
    followUserSchema,
    unfollowUserSchema,
    searchUsersSchema,
    updatePrivacySchema
} from "./user.validation.js";

const userRouter = Router();


userRouter.post("/follow/:id", authentication, Validation(followUserSchema), US.followUser);
userRouter.delete("/unfollow/:id", authentication, Validation(unfollowUserSchema), US.unfollowUser);
userRouter.get("/searchUsers", authentication, Validation(searchUsersSchema), US.searchUsers);
userRouter.get("/suggestUsers", authentication, US.suggestUsers);
userRouter.patch("/privacy", authentication, Validation(updatePrivacySchema), US.updatePrivacy);
userRouter.patch("/saveFcmToken", authentication, US.saveFcmToken);
userRouter.get("/adminTest", authentication, authorization([RoleEnum.admin]), (req, res) => {
    return res.json({ message: "Welcome Admin" });
});
export default userRouter;

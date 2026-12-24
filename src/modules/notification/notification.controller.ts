
import { Router } from "express";
import { authentication } from "../../common/middleware/authentication.js";
import { Validation } from "../../common/middleware/validation.js";
import notificationService from "./notification.service.js";
import { notificationIdSchema } from "./notification.validation.js";

const router = Router();

router.get("/getNotifications", authentication, notificationService.getNotifications);
router.patch("/markAsSeen/:id", authentication, Validation(notificationIdSchema), notificationService.markAsSeen);
router.patch("/markAllAsSeen", authentication, notificationService.markAllAsSeen);
router.delete("/deleteNotification/:id", authentication, Validation(notificationIdSchema), notificationService.deleteNotification);

export default router;

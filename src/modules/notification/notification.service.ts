
import mongoose from "mongoose";
import type { Request } from "express";
import notificationRepository from "../../DB/repositories/notification.repository.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { successResponse } from "../../common/utils/success.response.js";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";

class NotificationService {
    private readonly _notificationRepository = notificationRepository;

    // Create notification
    async createNotification(data: {
        recipient_id: string;
        sender_id: string;
        type: NotificationTypeEnum;
        target_id?: string;
    }) {
        if (
            !mongoose.Types.ObjectId.isValid(data.recipient_id) ||
            !mongoose.Types.ObjectId.isValid(data.sender_id) ||
            (data.target_id && !mongoose.Types.ObjectId.isValid(data.target_id))
        ) {
            throw new AppError("Invalid notification data", 400);
        }

        const notificationData = {
            recipient_id: new mongoose.Types.ObjectId(data.recipient_id),
            sender_id: new mongoose.Types.ObjectId(data.sender_id),
            type: data.type,
            ...(data.target_id && {
                target_id: new mongoose.Types.ObjectId(data.target_id)
            })
        };

        return await this._notificationRepository.createNotification(
            notificationData
        );
    }

    // Get notifications and unseen count
    getNotifications = successResponse(async (req: Request) => {
        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const [notifications, unseenCount] = await Promise.all([
            this._notificationRepository.findNotificationsByRecipient(
                req.user.id
            ),
            this._notificationRepository.countUnseenNotifications(
                req.user.id
            )
        ]);

        return {
            statusCode: 200,
            message: "Notifications retrieved successfully",
            data: {
                notifications,
                unseenCount
            }
        };
    });

    // Mark one notification as seen
    markAsSeen = successResponse(async (req: Request) => {
        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const id = req.params.id;

        if (
            !id ||
            Array.isArray(id) ||
            !mongoose.Types.ObjectId.isValid(id)
        ) {
            throw new AppError("Invalid notification ID", 400);
        }

        const result = await this._notificationRepository.markAsSeen(
            id,
            req.user.id
        );

        if (result.matchedCount === 0) {
            throw new AppError("Notification not found", 404);
        }

        return {
            statusCode: 200,
            message: "Notification marked as seen successfully"
        };
    });

    // Mark all notifications as seen
    markAllAsSeen = successResponse(async (req: Request) => {
        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        await this._notificationRepository.markAllAsSeen(req.user.id);

        return {
            statusCode: 200,
            message: "All notifications marked as seen successfully"
        };
    });

    // Delete one notification
    deleteNotification = successResponse(async (req: Request) => {
        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const id = req.params.id;

        if (
            !id ||
            Array.isArray(id) ||
            !mongoose.Types.ObjectId.isValid(id)
        ) {
            throw new AppError("Invalid notification ID", 400);
        }

        const result = await this._notificationRepository.deleteNotification(
            id,
            req.user.id
        );

        if (result.deletedCount === 0) {
            throw new AppError("Notification not found", 404);
        }

        return {
            statusCode: 200,
            message: "Notification deleted successfully"
        };
    });
}

export default new NotificationService();

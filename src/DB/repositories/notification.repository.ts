
import mongoose from "mongoose";
import notificationModel from "../models/notification.model.js";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";
import { DBRepository } from "./db.repository.js";

class NotificationRepository extends DBRepository {
    private readonly _notificationModel = notificationModel;

    async createNotification(data: {
        recipient_id: mongoose.Types.ObjectId;
        sender_id: mongoose.Types.ObjectId;
        type: NotificationTypeEnum;
        target_id?: mongoose.Types.ObjectId;
    }) {
        return await this.create({
            model: this._notificationModel,
            data
        });
    }

    async findNotificationsByRecipient(recipientId: string) {
        return await this.find({
            model: this._notificationModel,
            filter: { recipient_id: recipientId },
            options: {
                sort: { created_at: -1 },
                populate: [
                    {
                        path: "sender_id",
                        select: "fName lName profileImage"
                    }
                ]
            }
        });
    }

    // Count unseen notifications
    async countUnseenNotifications(recipientId: string) {
        return await this._notificationModel.countDocuments({
            recipient_id: recipientId,
            is_seen: false
        });
    }

    // Mark one notification as seen
    async markAsSeen(notificationId: string, recipientId: string) {
        return await this._notificationModel.updateOne(
            {
                _id: notificationId,
                recipient_id: recipientId
            },
            {
                $set: { is_seen: true }
            }
        );
    }

    // Mark all notifications as seen
    async markAllAsSeen(recipientId: string) {
        return await this._notificationModel.updateMany(
            {
                recipient_id: recipientId,
                is_seen: false
            },
            {
                $set: { is_seen: true }
            }
        );
    }

    // Delete one notification belonging to its recipient
    async deleteNotification(notificationId: string, recipientId: string) {
        return await this._notificationModel.deleteOne({
            _id: notificationId,
            recipient_id: recipientId
        });
    }
}

export default new NotificationRepository();

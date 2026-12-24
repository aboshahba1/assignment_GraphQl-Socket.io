
import mongoose, { Schema, Types } from "mongoose";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";

export interface INotification {
    recipient_id: Types.ObjectId;
    sender_id: Types.ObjectId;
    type: NotificationTypeEnum;
    target_id?: Types.ObjectId;
    is_seen: boolean;
    created_at: Date;
}

const notificationSchema = new Schema<INotification>(
    {
        recipient_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        sender_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        type: {
            type: String,
            enum: Object.values(NotificationTypeEnum),
            required: true
        },
        target_id: {
            type: Schema.Types.ObjectId
        },
        is_seen: {
            type: Boolean,
            default: false
        },
        created_at: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: false
    }
);

const NotificationModel =
    (mongoose.models.Notification as mongoose.Model<INotification>) ||
    mongoose.model<INotification>("Notification", notificationSchema);

export default NotificationModel;

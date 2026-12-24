
import mongoose, { type Types } from "mongoose";
import NotificationModel from "./notification.model.js";

export interface IComment {
    content: string;
    createdBy: Types.ObjectId;
    postId: Types.ObjectId;
    parentId?: Types.ObjectId | null;
}

const CommentSchema = new mongoose.Schema<IComment>(
    {
        content: {
            type: String,
            required: true,
            trim: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        postId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Post",
            required: true
        },
        parentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Comment",
            default: null
        }
    },
    {
        timestamps: true,
        strictQuery: true
    }
);

CommentSchema.index({ postId: 1, parentId: 1 });

// Cascade delete: comments, nested replies, and their notifications.
CommentSchema.pre(
    "deleteOne",
    { document: false, query: true },
    async function () {
        const comment = await this.model
            .findOne(this.getFilter())
            .select("_id")
            .lean();

        if (!comment) return;

        const commentIds: Types.ObjectId[] = [comment._id];
        let parentIds: Types.ObjectId[] = [comment._id];

        // Find every nested reply, including replies of replies.
        while (parentIds.length > 0) {
            const replies = await this.model
                .find({ parentId: { $in: parentIds } })
                .select("_id")
                .lean();

            parentIds = replies.map(reply => reply._id);
            commentIds.push(...parentIds);
        }

        // Delete all descendant comments.
        await this.model.deleteMany({
            _id: { $in: commentIds.slice(1) }
        });

        // Delete notifications associated with these comments.
        await NotificationModel.deleteMany({
            target_id: { $in: commentIds }
        });
    }
);

const CommentModel =
    (mongoose.models.Comment as mongoose.Model<IComment>) ||
    mongoose.model<IComment>("Comment", CommentSchema);

export default CommentModel;

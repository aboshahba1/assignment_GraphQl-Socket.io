
import mongoose, { type Types } from "mongoose";
import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum.js";
import CommentModel from "./comment.model.js";
import NotificationModel from "./notification.model.js";

export interface IPost {
    content: string;
    attachments: string[];
    createdBy: Types.ObjectId;
    folderId?: string;
    tags: Types.ObjectId[];
    likes?: Types.ObjectId[];
    allowComment?: AllowEnum;
    availability?: AvailabilityEnum;
}

const PostSchema = new mongoose.Schema<IPost>(
    {
        content: {
            type: String,
            required: function (this: IPost) {
                return !this.attachments?.length;
            },
            trim: true
        },
        attachments: [String],
        folderId: {
            type: String,
            trim: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        tags: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        allowComment: {
            type: String,
            enum: AllowEnum,
            default: AllowEnum.allow
        },
        availability: {
            type: String,
            enum: AvailabilityEnum,
            default: AvailabilityEnum.public
        }
    },
    {
        timestamps: true,
        strictQuery: true
    }
);

// Cascade delete: all comments, replies, and their notifications.
PostSchema.pre(
    "deleteOne",
    { document: false, query: true },
    async function () {
        const post = await this.model
            .findOne(this.getFilter())
            .select("_id")
            .lean();

        if (!post) return;

        // Find all comments belonging to this post.
        const comments = await CommentModel.find({ postId: post._id })
            .select("_id")
            .lean();

        const commentIds: Types.ObjectId[] = comments.map(
            comment => comment._id
        );

        if (commentIds.length === 0) return;

        // Find all nested replies.
        let parentIds = [...commentIds];

        while (parentIds.length > 0) {
            const replies = await CommentModel.find({
                parentId: { $in: parentIds }
            })
                .select("_id")
                .lean();

            parentIds = replies.map(reply => reply._id);
            commentIds.push(...parentIds);
        }

        // Delete all comments and replies.
        await CommentModel.deleteMany({
            _id: { $in: commentIds }
        });

        // Delete their associated notifications.
        await NotificationModel.deleteMany({
            target_id: { $in: commentIds }
        });
    }
);

const PostModel =
    (mongoose.models.Post as mongoose.Model<IPost>) ||
    mongoose.model<IPost>("Post", PostSchema);

export default PostModel;

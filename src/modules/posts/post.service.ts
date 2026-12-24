
import mongoose, { Types } from "mongoose";
import { type IPost } from "../../DB/models/post.model.js";
import postRepository from "../../DB/repositories/post.repository.js";
import userRepository from "../../DB/repositories/user.repository.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { successResponse } from "../../common/utils/success.response.js";
import firebaseNotificationService from "../../common/service/notification.firebase.service.js";
import notificationService from "../notification/notification.service.js";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";
import {
    type Request,
    type Response,
    type NextFunction
} from "express";

class PostService {

    private readonly _postRepository = postRepository;
    private readonly _userRepository = userRepository;

    constructor() {}

    // ================= Create Post =================

    createPost = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { tags, ...postData } = req.body;

        let fcmTokens: string[] = [];
        let mentions: Types.ObjectId[] = [];
        let taggedUserIds: string[] = [];

        if (tags?.length) {

            mentions = tags.map(
                (id: string) => new Types.ObjectId(id)
            );

            const taggedUsers = await this._userRepository.findUsersByIds(mentions);
            taggedUserIds = taggedUsers.map(
                (user) => user._id.toString()
            );

            fcmTokens = taggedUsers
                .map((user) => user.fcmToken)
                .filter((token): token is string => Boolean(token));
        }

        const post = await this._postRepository.createPost({
            ...postData,
            tags: mentions,
            createdBy: new Types.ObjectId(req.user.id)
        });

        if (!post) {
            throw new AppError("Failed to create post", 500);
        }
        for (const recipientId of taggedUserIds) {
        await notificationService.createNotification({
                recipient_id: recipientId,
                sender_id: req.user.id,
                type: NotificationTypeEnum.tag,
                target_id: post._id.toString()
            });
        }

        if (fcmTokens.length) {
            await firebaseNotificationService.sendNotifications({
                tokens: fcmTokens,
                data: {
                    title: "New Tag",
                    body: "You have a new tag on a post"
                }
            });
        }

        return {
            statusCode: 201,
            message: "Post created successfully",
            data: { post }
        };
    });

    // ================= Get All Posts =================

    getAllPosts = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const posts = await this._postRepository.findPosts({
            createdBy: new Types.ObjectId(req.user.id)
        });

        return {
            statusCode: 200,
            message: "Posts retrieved successfully",
            data: { posts }
        };
    });

    // ================= Get Single Post =================

    getSinglePost = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { id } = req.params;

        const post = await this._postRepository.findPostById(id as string);

        if (!post) {
            throw new AppError("Post not found", 404);
        }

        return {
            statusCode: 200,
            message: "Post retrieved successfully",
            data: { post }
        };
    });

    // ================= Update Post =================

    updatePost = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { id } = req.params;

        const post = await this._postRepository.updatePost(
            id as string,
            req.user.id,
            req.body
        );

        if (!post) {
            throw new AppError("Post not found or you are not the owner", 404);
        }

        return {
            statusCode: 200,
            message: "Post updated successfully",
            data: { post }
        };
    });

    // ================= likePost =================

    
        likePost = successResponse(async (req: Request) => {

            const user = req.user;

            if (!user) {
                throw new AppError("Unauthorized", 401);
            }

            const postId = req.params.id;

            if (!postId || Array.isArray(postId) || !mongoose.Types.ObjectId.isValid(postId)) {
                throw new AppError("Invalid post ID", 400);
            }

            const post = await this._postRepository.findOne({
                filter: { _id: postId }
            });

            if (!post) {
                throw new AppError("Post not found", 404);
            }

            const isLike = post.likes?.some(
                (id) => id.toString() === user.id
            );

            const updateQuery = isLike
                ? { $pull: { likes: new Types.ObjectId(user.id) } }
                : { $addToSet: { likes: new Types.ObjectId(user.id) } };

            const data = await this._postRepository.findOneAndUpdate({
                filter: { _id: postId },
                update: updateQuery
            });

            if (!data) {
                throw new AppError("Failed to update post likes", 500);
            }

            if (!isLike && post.createdBy.toString() !== user.id) {
                await notificationService.createNotification({
                    recipient_id: post.createdBy.toString(),
                    sender_id: user.id,
                    type: NotificationTypeEnum.like,
                    target_id: post._id.toString()
                });
            }

            return {
                message: isLike ? "Post unliked successfully" : "Post liked successfully",
                data,
                statusCode: 200
            };
        });


    // ================= Delete Post =================

    deletePost = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { id } = req.params;

        const result = await this._postRepository.deletePost(
            id as string,
            req.user.id
        );

        if (!result.deletedCount) {
            throw new AppError("Post not found or you are not the owner", 404);
        }

        return {
            statusCode: 200,
            message: "Post deleted successfully"
        };
    });

}

export default new PostService();

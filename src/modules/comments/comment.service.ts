
import type { Request } from "express";
import { Types } from "mongoose";
import commentRepository from "../../DB/repositories/comment.repository.js";
import postRepository from "../../DB/repositories/post.repository.js";
import { AllowEnum } from "../../common/enum/post.enum.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import { successResponse } from "../../common/utils/success.response.js";
import notificationService from "../notification/notification.service.js";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";

class CommentService {

    private readonly _commentRepository = commentRepository;
    private readonly _postRepository = postRepository;

    constructor() {}

    // ================= Get Nested Replies Recursively =================

    private getRepliesTree = async (parentId: string): Promise<any[]> => {

            const replies = await this._commentRepository.findReplies(parentId);

            return await Promise.all(
                replies.map(async (reply) => ({
                    ...reply.toObject(),
                    replies: await this.getRepliesTree(reply._id.toString())
                }))
            );
        };

    // ================= Create Comment / Reply =================

    createComment = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { postId } = req.params;
        const { content, parentId } = req.body;

        if (!postId || Array.isArray(postId) || !Types.ObjectId.isValid(postId)) {
            throw new AppError("Invalid post ID", 400);
        }

        const post = await this._postRepository.findPostById(postId);

        if (!post) {
            throw new AppError("Post not found", 404);
        }

        if (post.allowComment !== AllowEnum.allow) {
            throw new AppError("Comments are not allowed on this post", 403);
        }

        let recipientId: string;
        let notificationType: NotificationTypeEnum;

        // ---------- Check if this is a reply ----------

        if (parentId) {

            if (!Types.ObjectId.isValid(parentId)) {
                throw new AppError("Invalid parent comment ID", 400);
            }

            const parentComment =
                await this._commentRepository.findCommentById(parentId);

            if (!parentComment) {
                throw new AppError("Parent comment not found", 404);
            }

            if (parentComment.postId.toString() !== postId) {
                throw new AppError(
                    "Parent comment does not belong to this post",
                    400
                );
            }

            recipientId = parentComment.createdBy.toString();
            notificationType = NotificationTypeEnum.reply;

        } else {

            recipientId = post.createdBy.toString();
            notificationType = NotificationTypeEnum.comment;
        }

        // ---------- Create Comment / Reply ----------

        const comment = await this._commentRepository.createComment({
            content,
            createdBy: new Types.ObjectId(req.user.id),
            postId: new Types.ObjectId(postId),
            parentId: parentId
                ? new Types.ObjectId(parentId)
                : null
        });

        if (!comment) {
            throw new AppError("Failed to create comment", 500);
        }

        // ---------- Create Notification ----------

        if (recipientId !== req.user.id) {

            await notificationService.createNotification({
                recipient_id: recipientId,
                sender_id: req.user.id,
                type: notificationType,
                target_id: comment._id.toString()
            });
        }

        return {
            statusCode: 201,
            message: parentId
                ? "Reply created successfully"
                : "Comment created successfully",
            data: { comment }
        };
    });

    // ================= Get Post Comments =================

    getPostComments = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { postId } = req.params;

        const post = await this._postRepository.findPostById(
            postId as string
        );

        if (!post) {
            throw new AppError("Post not found", 404);
        }

        const mainComments =
            await this._commentRepository.findMainComments(
                postId as string
            );

        const comments = await Promise.all(
            mainComments.map(async (comment) => ({
                ...comment.toObject(),
                replies: await this.getRepliesTree(
                    comment._id.toString()
                )
            }))
        );

        return {
            statusCode: 200,
            message: "Comments retrieved successfully",
            data: { comments }
        };
    });

    // ================= Get Single Comment =================

    getSingleComment = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { id } = req.params;

        const comment = await this._commentRepository.findCommentById(
            id as string
        );

        if (!comment) {
            throw new AppError("Comment not found", 404);
        }

        const replies = await this.getRepliesTree(
            comment._id.toString()
        );

        return {
            statusCode: 200,
            message: "Comment retrieved successfully",
            data: {
                comment: {
                    ...comment.toObject(),
                    replies
                }
            }
        };
    });

    // ================= Update Comment =================

    updateComment = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { id } = req.params;

        const comment = await this._commentRepository.updateComment(
            id as string,
            req.user.id,
            req.body.content
        );

        if (!comment) {
            throw new AppError(
                "Comment not found or you are not the owner",
                404
            );
        }

        return {
            statusCode: 200,
            message: "Comment updated successfully",
            data: { comment }
        };
    });

    // ================= Delete Comment =================

    deleteComment = successResponse(async (req: Request) => {

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const { id } = req.params;

        const comment = await this._commentRepository.findCommentById(
            id as string
        );

        if (!comment) {
            throw new AppError("Comment not found", 404);
        }

        const post = await this._postRepository.findPostById(
            comment.postId.toString()
        );

        if (!post) {
            throw new AppError("Post not found", 404);
        }

        const isCommentOwner =
            comment.createdBy.toString() === req.user.id;

        const isPostOwner =
            post.createdBy.toString() === req.user.id;

        if (!isCommentOwner && !isPostOwner) {
            throw new AppError(
                "You are not allowed to delete this comment",
                403
            );
        }

        if (isCommentOwner) {
            await this._commentRepository.deleteComment(id as string, req.user.id);
        } else if (isPostOwner) {
            await this._commentRepository.deleteComment(id as string);
        }

        return {
            statusCode: 200,
            message: "Comment deleted successfully"
        };
    });
}

export default new CommentService();

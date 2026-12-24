
import mongoose from "mongoose";
import CommentModel, { type IComment } from "../models/comment.model.js";
import DBRepository from "./db.repository.js";

class CommentRepository {

    private readonly _model = CommentModel;
    private readonly _dbRepository = DBRepository;

    // ================= Create Comment =================

    createComment = async (data: Partial<IComment>) => {
        return await this._dbRepository.create({
            model: this._model,
            data
        });
    };

    // ================= Get Main Comments =================

    findMainComments = async (postId: string) => {
        return await this._dbRepository.find({
            model: this._model,
            filter: {
                postId: new mongoose.Types.ObjectId(postId),
                parentId: null
            },
            options: {
                sort: { createdAt: 1 },
                populate: [
                    {
                        path: "createdBy",
                        select: "fName lName profileImage"
                    }
                ]
            }
        });
    };

    // ================= Get Replies =================

    findReplies = async (parentId: string) => {
        return await this._dbRepository.find({
            model: this._model,
            filter: {
                parentId: new mongoose.Types.ObjectId(parentId)
            },
            options: {
                sort: { createdAt: 1 },
                populate: [
                    {
                        path: "createdBy",
                        select: "fName lName profileImage"
                    }
                ]
            }
        });
    };

    // ================= Get Post Comments =================

    findPostComments = async (postId: string) => {
        return await this._dbRepository.find({
            model: this._model,
            filter: { postId: new mongoose.Types.ObjectId(postId) },
            options: {
                populate: [
                    {
                        path: "createdBy",
                        select: "fName lName profileImage"
                    }
                ]
            }
        });
    };

    // ================= Get Single Comment =================

    findCommentById = async (id: string) => {
        return await this._dbRepository.findById({
            model: this._model,
            id
        });
    };

    // ================= Update Comment =================

    updateComment = async (
        id: string,
        userId: string,
        content: string
    ) => {
        return await this._dbRepository.findOneAndUpdate({
            model: this._model,
            filter: {
                _id: id,
                createdBy: userId
            },
            update: { content }
        });
    };

    // ================= Delete Comment =================

        deleteComment = async (id: string, userId?: string) => {
        return await this._dbRepository.deleteOne({
            model: this._model,
            filter: userId
                ? { _id: id, createdBy: userId }
                : { _id: id }
        });
    };
}

export default new CommentRepository();

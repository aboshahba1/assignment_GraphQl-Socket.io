
import PostModel, { type IPost } from "../models/post.model.js";
import DBRepository from "./db.repository.js";
import mongoose from "mongoose";

class PostRepository {

    private readonly _model = PostModel;
    private readonly _dbRepository = DBRepository;

    // ================= Create Post =================

    createPost = async (data: Partial<IPost>) => {
        return await this._dbRepository.create({
            model: this._model,
            data
        });
    };

    // ================= Get All Posts =================

    findPosts = async (filter: mongoose.QueryFilter<IPost>) => {
        return await this._dbRepository.find({
            model: this._model,
            filter
        });
    };

    // ================= Get Single Post =================

    findPostById = async (id: string) => {
        return await this._dbRepository.findById({
            model: this._model,
            id
        });
    };

    // ================= Find One =================

    findOne = async (filter: mongoose.QueryFilter<IPost>) => {
        return await this._dbRepository.findOne({
            model: this._model,
            filter
        });
    };

    // ================= Update Post =================

    updatePost = async (id: string, userId: string, data: Partial<IPost>) => {
        return await this._dbRepository.findOneAndUpdate({
            model: this._model,
            filter: {
                _id: id,
                createdBy: userId
            },
            update: data
        });
    };

    // ================= Find One And Update =================

    findOneAndUpdate = async ({
        filter,
        update
    }: {
        filter: mongoose.QueryFilter<IPost>;
        update: mongoose.UpdateQuery<IPost>;
    }) => {
        return await this._dbRepository.findOneAndUpdate({
            model: this._model,
            filter,
            update
        });
    };

    // ================= Delete Post =================

    deletePost = async (id: string, userId: string) => {
        return await this._dbRepository.deleteOne({
            model: this._model,
            filter: {
                _id: id,
                createdBy: userId
            }
        });
    };
}

export default new PostRepository();

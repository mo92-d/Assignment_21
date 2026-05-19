"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postResolver = exports.PostResolver = void 0;
const post_service_1 = require("../post.service");
const middleware_1 = require("../../../middleware");
const general_validation_1 = require("../../../common/validation/general.validation");
const post_validation_1 = require("../post.validation");
class PostResolver {
    postService;
    constructor() {
        this.postService = post_service_1.postService;
    }
    postList = async (parent, args, { user }) => {
        await (0, middleware_1.GqlValidation)(general_validation_1.paginateValidationSchema.query, args);
        const data = await this.postService.postList(args, user);
        return { message: "Done", data };
    };
    reactOnePost = async (parent, { postId, react }, { user }) => {
        await (0, middleware_1.GqlValidation)(post_validation_1.reactOnePostGql, { postId, react });
        const data = await this.postService.reactPost({ postId }, { react }, user);
        return { message: "Done", data };
    };
}
exports.PostResolver = PostResolver;
exports.postResolver = new PostResolver();

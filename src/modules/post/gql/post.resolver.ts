import { postService, PostService } from "../post.service"
import { IAuthUser } from "../../../common/types/express.types"
import { GqlValidation } from "../../../middleware"
import { PaginateDto, paginateValidationSchema } from "../../../common/validation/general.validation"
import { reactOnePostGql } from "../post.validation"
import { ReactOnePostArgsDto } from "../post.Dto"

export class PostResolver {
    private postService: PostService
    constructor() {
        this.postService = postService
    }

    postList = async (parent: unknown, args: PaginateDto, { user}: IAuthUser) => {
        await GqlValidation<PaginateDto>(paginateValidationSchema.query, args)
        const data = await this.postService.postList(args, user)
        return { message: "Done", data }
    }

       reactOnePost = async (parent: unknown, {postId,react}: ReactOnePostArgsDto, { user}: IAuthUser) => {
        await GqlValidation<ReactOnePostArgsDto>(reactOnePostGql, {postId,react})
        const data = await this.postService.reactPost({postId},{react}, user)
        return { message: "Done", data }
    }
}

export const postResolver = new PostResolver()
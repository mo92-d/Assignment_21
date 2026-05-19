import { IAuthUser } from "../../../common/types/express.types"
import { PaginateDto, paginateValidationSchema } from "../../../common/validation/general.validation"
import { GqlValidation } from "../../../middleware"
import { ReactCommentParamsDto, ReactOneCommentArgsDto } from "../comment.Dto"
import { commentService, CommentService } from "../comment.service"
import { reactComment } from "../comment.validation"


export class CommentResolver {
    private commentService: CommentService
    constructor() {
        this.commentService = commentService
    }

    commentList = async (parent: unknown, args: PaginateDto, { user }: IAuthUser)=> {
        await GqlValidation<PaginateDto>(paginateValidationSchema.query, args)
        return { message: "Done", data: { docs: [], currentPage: 1, pages: 1, size: 0 } }
    }

    reactOnComment = async (parent: unknown, { commentId, react }: ReactOneCommentArgsDto, { user }: IAuthUser) => {
        await GqlValidation<ReactCommentParamsDto>(reactComment.params, { commentId })
        const data = await this.commentService.reactComment({ commentId }, { react }, user)
        return { message: "Done", data }
    }
}

export const commentResolver = new CommentResolver()
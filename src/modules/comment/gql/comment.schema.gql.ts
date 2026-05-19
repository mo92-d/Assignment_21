import * as CommentGQLTypes from './comment.types.gql'
import * as CommentGQLArgs from './comment.args.gql'
import { commentResolver, CommentResolver } from './comment.resolver'

export class CommentGQLSchema {
    private commentResolver: CommentResolver
    constructor() {
        this.commentResolver = commentResolver
    }

    registerQuery() {
        return {
            commentList: {
                type: CommentGQLTypes.commentList,
                args: CommentGQLArgs.commentList,
                resolve: this.commentResolver.commentList
            }
        }
    }

    registerMutation() {
        return {
            reactOnComment: {
                type: CommentGQLTypes.reactOnComment,
                args: CommentGQLArgs.reactOnComment,
                resolve: this.commentResolver.reactOnComment
            }
        }
    }
}

export const commentGQLSchema = new CommentGQLSchema()
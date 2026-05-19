import { GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql"
import { OneUserType } from "../../user/gql/user.types.gql"
import { ReactGqlEnumType } from "../../post/gql/post.args.gql"

export const CommentLikeType = new GraphQLObjectType({
    name: "CommentLikeType",
    fields: {
        react: { type: ReactGqlEnumType },
        createdBy: { type: new GraphQLNonNull(OneUserType) }
    }
})

export const OneCommentType = new GraphQLObjectType({
    name: "OneCommentTypeResponse",
    fields: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
        postId: { type: new GraphQLNonNull(GraphQLString) },
        commentId: { type: GraphQLString },
        content: { type: GraphQLString },
        attachments: { type: new GraphQLList(GraphQLString) },

        likes: { type: new GraphQLList(CommentLikeType) },
        tags: { type: new GraphQLList(OneUserType) },

        createdBy: { type: new GraphQLNonNull(OneUserType) },
        updatedBy: { type: OneUserType },

        createdAt: { type: new GraphQLNonNull(GraphQLString) },
        deletedAt: { type: GraphQLString },
        restoredAt: { type: GraphQLString },
        updatedAt: { type: GraphQLString },
    }
})

export const commentList = new GraphQLNonNull(new GraphQLObjectType({
    name: "commentListResponse",
    fields: {
        message: { type: new GraphQLNonNull(GraphQLString) },
        data: {
            type: new GraphQLObjectType({
                name: "CommentPaginationResponse",
                fields: {
                    docs: { type: new GraphQLList(OneCommentType) },
                    currentPage: { type: GraphQLInt },
                    pages: { type: GraphQLInt },
                    size: { type: GraphQLInt },
                }
            })
        }
    }
}))

export const reactOnComment = new GraphQLObjectType({
    name: "reactOnCommentResponse",
    fields: {
        message: { type: new GraphQLNonNull(GraphQLString) },
        data: { type: OneCommentType }
    }
})
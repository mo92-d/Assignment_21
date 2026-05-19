import { GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { OneUserType } from "../../user/gql/user.types.gql";
import { AvailabilityEnum } from "../../../common/enums";
export const AvailabilityGqlEnumType = new GraphQLEnumType({
    name: "AvailabilityGqlEnumType",
    values: {
        Public: { value: AvailabilityEnum.PUBLIC },
        Friends: { value: AvailabilityEnum.FRIENDS },
        Only_Me: { value: AvailabilityEnum.ONLY_ME }
    }
})
export const OnePostType = new GraphQLObjectType({
    name: "OnePostTypeResponse",
    fields: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
        folderId: { type: new GraphQLNonNull(GraphQLString) },
        content: { type: GraphQLString },
        attachments: { type: new GraphQLList(GraphQLString) },

        likes: { type: new GraphQLList(OneUserType) },
        tags: { type: new GraphQLList(OneUserType) },

        createdBy: { type: new GraphQLNonNull(OneUserType) },
        updatedBy: { type: OneUserType },


        createdAt: { type: new GraphQLNonNull(GraphQLString) },
        updatedAt: { type: GraphQLString },
        restoredAt: { type: GraphQLString },
        deletedAt: { type: GraphQLString },
        availability: { type: AvailabilityGqlEnumType },
    }
})

export const postList = new GraphQLObjectType({
    name: "PostListResponse",
    fields: {
        message: { type: new GraphQLNonNull(GraphQLString) },
        data: {
            type: new GraphQLObjectType({
                name: "PostPaginationResponse",
                fields: {
                    docs: { type: new GraphQLList(OnePostType) },
                    currentPage: { type: GraphQLInt },
                    pages: { type: GraphQLInt },
                    size: { type: GraphQLInt },
                }
            })
        }
    }
})

export const reactOnePost =new GraphQLObjectType({
    name:"ReactOnePostResponse",
    fields:{
        message:{type:new GraphQLNonNull(GraphQLString)},
        data:{type:OnePostType}
    }
})
import { GraphQLEnumType, GraphQLInt, GraphQLNonNull, GraphQLString } from "graphql";
export const ReactGqlEnumType = new GraphQLEnumType({
      name: "ReactEnum",
      values: {
            DisLike: { value: 0 },
            Like: { value: 1 },
      }
})
export const commentList = {
    page: { type: GraphQLInt },
    size: { type: GraphQLInt },
    search: { type: GraphQLString },
}

export const reactOnComment = {
    commentId: { type: new GraphQLNonNull(GraphQLString) },
    react: { type: ReactGqlEnumType }
}
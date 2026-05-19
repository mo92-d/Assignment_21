import { GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLNonNull, GraphQLString } from "graphql";

export const ReactGqlEnumType = new GraphQLEnumType({
      name: "ReactEnum",
      values: {
            DisLike: { value: 0 },
            Like: { value: 1 },
      }
})

export const postList = {
      search: { type: GraphQLString },
      pages: { type: GraphQLInt },
      size: { type: GraphQLInt },
}

export const reactOnePost = {
      postId: { type: new GraphQLNonNull(GraphQLID) },
      react: { type:ReactGqlEnumType},
}
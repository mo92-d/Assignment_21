"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reactOnePost = exports.postList = exports.ReactGqlEnumType = void 0;
const graphql_1 = require("graphql");
exports.ReactGqlEnumType = new graphql_1.GraphQLEnumType({
    name: "ReactEnum",
    values: {
        DisLike: { value: 0 },
        Like: { value: 1 },
    }
});
exports.postList = {
    search: { type: graphql_1.GraphQLString },
    pages: { type: graphql_1.GraphQLInt },
    size: { type: graphql_1.GraphQLInt },
};
exports.reactOnePost = {
    postId: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID) },
    react: { type: exports.ReactGqlEnumType },
};

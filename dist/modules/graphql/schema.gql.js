"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schema = void 0;
const graphql_1 = require("graphql");
const user_1 = require("../user");
const post_1 = require("../post");
const query = new graphql_1.GraphQLObjectType({
    name: "RootSchemaQuery",
    description: "optional text to enhance understand api",
    fields: {
        ...user_1.userGqlSchema.registerQuery(),
        ...post_1.postGqlSchema.registerQuery()
    }
});
const mutation = new graphql_1.GraphQLObjectType({
    name: "RootSchemaMutation",
    description: "optional text to enhance understand api",
    fields: {
        ...user_1.userGqlSchema.registerMutation(),
        ...post_1.postGqlSchema.registerMutation()
    }
});
exports.schema = new graphql_1.GraphQLSchema({ query, mutation });

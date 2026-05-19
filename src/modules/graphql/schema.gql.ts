import { GraphQLObjectType, GraphQLSchema} from "graphql"
import { userGqlSchema } from "../user";
import { postGqlSchema } from "../post";



const query = new GraphQLObjectType({
    name: "RootSchemaQuery",
    description: "optional text to enhance understand api",
    fields: {
        ...userGqlSchema.registerQuery(),
        ...postGqlSchema.registerQuery()
    }
});
const mutation = new GraphQLObjectType({
    name: "RootSchemaMutation",
    description: "optional text to enhance understand api",
    fields: {
      ...userGqlSchema.registerMutation(),
      ...postGqlSchema.registerMutation()
    }
});


export const schema = new GraphQLSchema({query,mutation})
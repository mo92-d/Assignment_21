import {GraphQLString } from "graphql"
import * as UserGqlTypes from "./user.types.gql"
import * as UserGqlArgs from "./user.args.gql"
import { userResolver, UserResolver } from "./user.resolver"

export class UserGqlSchema {
    private userResolver:UserResolver
    constructor() { 
        this.userResolver=userResolver
    }

    registerQuery() {
        return {
            profile: {
                type:UserGqlTypes.profile ,
                args: UserGqlArgs.profile,
                description: "test profile point",
                resolve:this.userResolver.profile
            },
            welcome2: {
                type: GraphQLString,
                description: "test welcome point",
                resolve: () => {
                    return "Hello world 2"
                }
            }
        }
    }
    registerMutation() {
        return {
            like: {
                type: GraphQLString,
                description: "test welcome point",
                resolve: () => {
                    return "Hello"
                }
            },

        }
    }
}

export const userGqlSchema = new UserGqlSchema()

import * as PostListArgs from './post.args.gql'
import { postResolver, PostResolver } from './post.resolver'
import * as PostGQLTypes from './post.types.gql'

export class PostGqlSchema {
    private postResolver: PostResolver
    constructor() {
        this.postResolver = postResolver
    }
    registerQuery() {
        return {
            postList: {
                type: PostGQLTypes.postList,
                args: PostListArgs.postList,
                resolve:this.postResolver.postList,
            }

        }
    }
    registerMutation(){
        return {
            reactOnePost:{
                type:PostGQLTypes.reactOnePost,
                args:PostListArgs.reactOnePost,
                resolve:this.postResolver.reactOnePost,
            }
        }
    }
}

export const postGqlSchema = new PostGqlSchema()
import userService, { UserService } from "../user.service"
import { IUser } from "../../../common/interfaces"
import { IAuthUser } from "../../../common/types/express.types"
import { GqlAuthorization, GqlValidation } from "../../../middleware"
import { endpoint } from "../user.authorization"
import { profileGql } from "../user.validation"

export class UserResolver {
    private userService: UserService
    constructor() {
        this.userService = userService
    }

    profile = async (parent: unknown, args: {search?:string}, { user }: IAuthUser): Promise<{ message: string, data: IUser }> => {
        await GqlAuthorization(endpoint.profile,user)
        await GqlValidation<{search?:string}>(profileGql,args)
        const data = await this.userService.profile(user)
        return { message: "Hello", data }
    }
}
export const userResolver = new UserResolver()
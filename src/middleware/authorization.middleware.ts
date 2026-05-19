import { type Request, type Response, type NextFunction } from "express"
import { RoleEnum } from "../common/enums"
import { ForbiddenException, MapGraphQlError } from "../common/exceptions"
import { HydratedDocument } from "mongoose"
import { IUser } from "../common/interfaces"
import { GraphQLError } from "graphql"

export const authorization = (accessRoles: RoleEnum[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        if (!accessRoles.includes(req.user!.role)) {
            throw new ForbiddenException('Not authorized account')
        }
        next()
    }
}

export const GqlAuthorization = async(accessRoles: RoleEnum[], user: HydratedDocument<IUser>):Promise<boolean> => {
    if (!accessRoles.includes(user.role)) {
        throw MapGraphQlError(new ForbiddenException("Not authorized account"))
    }
    return true
}
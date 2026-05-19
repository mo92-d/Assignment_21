import { type NextFunction, type Request, type Response } from "express";
import { UnAuthorizedException } from "../common/exceptions";
import { TokenService } from "../common/service";
import { TokenTypeEnum } from "../common/enums";


export const authentication = (tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const tokenService = new TokenService()
        const [key, credential] = req.headers?.authorization?.split(" ") || [];
        if (!key || !credential) {
            throw new UnAuthorizedException('Missing authorization')

        }
        switch (key) {
            case "Basic":
                break;
            case "Bearer":
                const { user, decoded } = await tokenService.decodeToken({ token: credential, tokenType })
                req.user = user
                req.decoded = decoded
                break;
            default:
                break;
        }

        next()
    }
}


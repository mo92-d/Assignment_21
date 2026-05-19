"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authentication = void 0;
const exceptions_1 = require("../common/exceptions");
const service_1 = require("../common/service");
const enums_1 = require("../common/enums");
const authentication = (tokenType = enums_1.TokenTypeEnum.ACCESS) => {
    return async (req, res, next) => {
        const tokenService = new service_1.TokenService();
        const [key, credential] = req.headers?.authorization?.split(" ") || [];
        if (!key || !credential) {
            throw new exceptions_1.UnAuthorizedException('Missing authorization');
        }
        switch (key) {
            case "Basic":
                break;
            case "Bearer":
                const { user, decoded } = await tokenService.decodeToken({ token: credential, tokenType });
                req.user = user;
                req.decoded = decoded;
                break;
            default:
                break;
        }
        next();
    };
};
exports.authentication = authentication;

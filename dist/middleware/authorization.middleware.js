"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GqlAuthorization = exports.authorization = void 0;
const exceptions_1 = require("../common/exceptions");
const authorization = (accessRoles) => {
    return async (req, res, next) => {
        if (!accessRoles.includes(req.user.role)) {
            throw new exceptions_1.ForbiddenException('Not authorized account');
        }
        next();
    };
};
exports.authorization = authorization;
const GqlAuthorization = async (accessRoles, user) => {
    if (!accessRoles.includes(user.role)) {
        throw (0, exceptions_1.MapGraphQlError)(new exceptions_1.ForbiddenException("Not authorized account"));
    }
    return true;
};
exports.GqlAuthorization = GqlAuthorization;

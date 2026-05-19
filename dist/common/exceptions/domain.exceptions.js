"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ForbiddenException = exports.UnAuthorizedException = exports.NotFoundException = exports.ConflictException = exports.BadRequestException = exports.MapGraphQlError = void 0;
const application_exceptions_1 = require("./application.exceptions");
const MapGraphQlError = (error) => {
    error.message || "internalServerError",
        {
            extensions: {
                statusCode: error.statusCode || 500,
                cause: error.cause
            }
        };
};
exports.MapGraphQlError = MapGraphQlError;
class BadRequestException extends application_exceptions_1.ApplicationException {
    constructor(message = "BadRequest", cause) {
        super(message, 400, cause);
    }
}
exports.BadRequestException = BadRequestException;
class ConflictException extends application_exceptions_1.ApplicationException {
    constructor(message = "Conflict", cause) {
        super(message, 409, cause);
    }
}
exports.ConflictException = ConflictException;
class NotFoundException extends application_exceptions_1.ApplicationException {
    constructor(message = "NotFound", cause) {
        super(message, 404, cause);
    }
}
exports.NotFoundException = NotFoundException;
class UnAuthorizedException extends application_exceptions_1.ApplicationException {
    constructor(message = "UnAuthorized", cause) {
        super(message, 401, cause);
    }
}
exports.UnAuthorizedException = UnAuthorizedException;
class ForbiddenException extends application_exceptions_1.ApplicationException {
    constructor(message = "Forbidden", cause) {
        super(message, 403, cause);
    }
}
exports.ForbiddenException = ForbiddenException;

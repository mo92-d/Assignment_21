"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signup = exports.login = exports.resetForgetPasswordCode = exports.verifyForgetPasswordCode = exports.verifyEmail = exports.confirmEmail = exports.reSendConfirmEmail = void 0;
const zod_1 = require("zod");
const general_validation_1 = require("../../common/validation/general.validation");
exports.reSendConfirmEmail = {
    body: zod_1.z.strictObject({
        email: general_validation_1.generalValidationFields.email
    })
};
exports.confirmEmail = {
    body: exports.reSendConfirmEmail.body.safeExtend({
        otp: general_validation_1.generalValidationFields.otp
    })
};
exports.verifyEmail = {
    body: exports.reSendConfirmEmail.body.safeExtend({})
};
exports.verifyForgetPasswordCode = {
    body: exports.confirmEmail.body.safeExtend({})
};
exports.resetForgetPasswordCode = {
    body: exports.verifyForgetPasswordCode.body.safeExtend({
        password: general_validation_1.generalValidationFields.password,
        confirmPassword: general_validation_1.generalValidationFields.confirmPassword
    }).refine((data) => {
        return data.password === data.confirmPassword;
    }, { error: "password mismatch with confirmPassword" }),
};
exports.login = {
    body: exports.reSendConfirmEmail.body.safeExtend({
        password: general_validation_1.generalValidationFields.password,
        FCM: zod_1.z.string().optional()
    })
};
exports.signup = {
    body: exports.login.body.safeExtend({
        username: general_validation_1.generalValidationFields.username,
        phone: general_validation_1.generalValidationFields.phone.optional(),
        confirmPassword: general_validation_1.generalValidationFields.confirmPassword,
    }).refine((data) => {
        return data.password === data.confirmPassword;
    }, { error: "password mismatch with confirmPassword" }),
};

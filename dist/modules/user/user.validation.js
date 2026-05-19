"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.softDelete = exports.updatePassword = exports.profileGql = void 0;
const zod_1 = __importDefault(require("zod"));
const general_validation_1 = require("../../common/validation/general.validation");
exports.profileGql = zod_1.default.strictObject({
    search: zod_1.default.string().min(2).optional()
});
exports.updatePassword = {
    body: zod_1.default.strictObject({
        oldPassword: general_validation_1.generalValidationFields.password,
        password: general_validation_1.generalValidationFields.password,
        confirmPassword: general_validation_1.generalValidationFields.confirmPassword
    }).superRefine((data, ctx) => {
        if (data.password === data.oldPassword) {
            ctx.addIssue({
                message: "New password must be different from old password",
                path: ["Password"],
                code: "custom",
            });
        }
        if (data.password !== data.confirmPassword) {
            ctx.addIssue({
                message: "Passwords do not match",
                path: ["confirmPassword"],
                code: "custom",
            });
        }
    }),
};
exports.softDelete = {};

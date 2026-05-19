"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paginateValidationSchema = exports.generalValidationFields = void 0;
const mongoose_1 = require("mongoose");
const zod_1 = require("zod");
exports.generalValidationFields = {
    id: zod_1.z.string().refine(value => { return mongoose_1.Types.ObjectId.isValid(value); }, "Invalid ObjectId"),
    email: zod_1.z.email(),
    password: zod_1.z.string()
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*\W).{8,16}$/, { error: "weak password" }),
    phone: zod_1.z.string({ error: "Phone is required" })
        .regex(/^(01|00201|\+201)[0-25]\d{8}$/),
    username: zod_1.z.string({ error: "username is mandatory" })
        .min(2, { error: "min is 2 char" })
        .max(25, { error: "max is 25 char" }),
    confirmPassword: zod_1.z.string(),
    otp: zod_1.z.string({ error: "otp is required" }).regex(/^\d{6}$/),
    file: function (mimeType) {
        return zod_1.z.strictObject({
            fieldname: zod_1.z.string(),
            originalname: zod_1.z.string(),
            encoding: zod_1.z.string(),
            mimetype: zod_1.z.enum(mimeType),
            buffer: zod_1.z.any().optional(),
            path: zod_1.z.string().optional(),
            size: zod_1.z.number(),
        }).superRefine((args, ctx) => {
            if (!args.path && !args.buffer) {
                ctx.addIssue({
                    code: "custom",
                    path: ["buffer"],
                    message: "Buffer is required"
                });
            }
        });
    }
};
exports.paginateValidationSchema = {
    query: zod_1.z.strictObject({
        page: zod_1.z.coerce.number().optional(),
        size: zod_1.z.coerce.number().optional(),
        search: zod_1.z.string().optional()
    })
};

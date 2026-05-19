import { Types } from 'mongoose'
import { z } from 'zod'

export const generalValidationFields = {
    id:z.string().refine(value=>{return Types.ObjectId.isValid(value)},"Invalid ObjectId"),
    email: z.email(),
    password: z.string()
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*\W).{8,16}$/, { error: "weak password" }),
    phone: z.string({ error: "Phone is required" })
        .regex(/^(01|00201|\+201)[0-25]\d{8}$/),
    username: z.string({ error: "username is mandatory" })
        .min(2, { error: "min is 2 char" })
        .max(25, { error: "max is 25 char" }),
    confirmPassword: z.string(),
    otp: z.string({ error: "otp is required" }).regex(/^\d{6}$/),

    file: function (mimeType: string[]) {
        return z.strictObject({
            fieldname: z.string(),
            originalname: z.string(),
            encoding: z.string(),
            mimetype: z.enum(mimeType),
            buffer: z.any().optional(),
            path: z.string().optional(),
            size: z.number(),
        }).superRefine((args, ctx) => {
            if (!args.path && !args.buffer) {
                ctx.addIssue({
                    code: "custom",
                    path: ["buffer"],
                    message: "Buffer is required"
                })
            }
        })
    }

}

export const paginateValidationSchema = {
    query: z.strictObject({
        page: z.coerce.number().optional(),
        size: z.coerce.number().optional(),
        search: z.string().optional()
    })
}

export type PaginateDto = z.infer<typeof paginateValidationSchema.query>
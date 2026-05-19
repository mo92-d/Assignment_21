import z from "zod";
import { generalValidationFields } from "../../common/validation/general.validation";

export const profileGql = z.strictObject({
    search:z.string().min(2).optional()
})

export const updatePassword = {
    body: z.strictObject({
        oldPassword: generalValidationFields.password,
        password: generalValidationFields.password,
        confirmPassword: generalValidationFields.confirmPassword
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

}
export const softDelete ={
    
}
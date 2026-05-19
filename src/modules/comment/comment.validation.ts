import { z } from 'zod'
import { generalValidationFields } from '../../common/validation/general.validation'
import { fileFieldValidation } from '../../common/utils/multer'




export const createComment = {
    params: z.strictObject({
        postId: generalValidationFields.id
    }),
    body: z.strictObject({
        content: z.string().optional(),
        files: z.array(generalValidationFields.file(fileFieldValidation.image)).optional(),
        tags: z.array(generalValidationFields.id).optional(),
    }).superRefine((args, ctx) => {
        if (!args.files?.length && !args.content) {
            ctx.addIssue({
                code: "custom",
                path: ["content"],
                message: "content is required"
            })
        }
        if (args.tags?.length) {
            const uniqueTags = [...new Set(args.tags)];
            if (uniqueTags.length != args.tags.length) {
                ctx.addIssue({
                    code: "custom",
                    path: ["tags"],
                    message: "Duplicated tag"
                })
            }
        }
    })

}


export const replyOnComment = {
    params: z.strictObject({
        postId: generalValidationFields.id,
        commentId: generalValidationFields.id,
    }),
    body: createComment.body

}

export const updateComment = {
    params: z.strictObject({
        postId: generalValidationFields.id,
        commentId: generalValidationFields.id,
    }),
    body: z.strictObject({
        content: z.string().optional(),
        removeFiles: z.array(z.string()).optional(),
        removeTags: z.array(z.string()).optional(),
        files: z.array(generalValidationFields.file(fileFieldValidation.image)).optional(),
        tags: z.array(generalValidationFields.id).optional(),
    }).superRefine((args, ctx) => {
        if (!Object.values(args)?.length) {
            ctx.addIssue({
                code: "custom",
                message: "insert data to update"
            })
        }
        if (args.tags?.length) {
            const uniqueTags = [...new Set(args.tags)];
            if (uniqueTags.length != args.tags.length) {
                ctx.addIssue({
                    code: "custom",
                    path: ["tags"],
                    message: "Duplicated tag"
                })
            }

        }
    })
}

export const reactComment = {
    params: z.strictObject({
        commentId: generalValidationFields.id
    }),
    query: z.strictObject({
        react: z.coerce.number().optional()
    })
};

export const reactOneCommentGql = z.strictObject({
    commentId: generalValidationFields.id,
    react: z.coerce.number()

});
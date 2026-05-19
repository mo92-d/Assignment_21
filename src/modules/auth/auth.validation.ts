import { z } from 'zod'
import { generalValidationFields } from '../../common/validation/general.validation'

export const reSendConfirmEmail = {
    body: z.strictObject({
        email: generalValidationFields.email
    })
}


export const confirmEmail = {
    body: reSendConfirmEmail.body.safeExtend({
        otp: generalValidationFields.otp
    })
}
export const verifyEmail = {
    body: reSendConfirmEmail.body.safeExtend({
    })
}
export const verifyForgetPasswordCode = {
    body: confirmEmail.body.safeExtend({
    })
}
export const resetForgetPasswordCode = {
    body: verifyForgetPasswordCode.body.safeExtend({
        password: generalValidationFields.password,
        confirmPassword: generalValidationFields.confirmPassword
    }).refine((data) => {
        return data.password === data.confirmPassword
    }, { error: "password mismatch with confirmPassword" }),

}
export const login = {
    body: reSendConfirmEmail.body.safeExtend({
        password: generalValidationFields.password,
        FCM:z.string().optional()
    })
}

export const signup = {
    body: login.body.safeExtend({
        username: generalValidationFields.username,
        phone: generalValidationFields.phone.optional(),
        confirmPassword: generalValidationFields.confirmPassword,

    }).refine((data) => {
        return data.password === data.confirmPassword
    }, { error: "password mismatch with confirmPassword" }),

}



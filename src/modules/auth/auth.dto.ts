import { z } from 'zod'
import { confirmEmail, login, reSendConfirmEmail, signup } from './auth.validation'


export type LoginDto = z.infer<typeof login.body>
export type SignupDto = z.infer<typeof signup.body>
export type ConfirmEmailDto = z.infer<typeof confirmEmail.body>
export type ReSendConfirmEmailDto = z.infer<typeof reSendConfirmEmail.body>
// export type ResetForgetPasswordCodeDto = z.infer<typeof resetForgetPasswordCode.body>


// export interface LoginDto{
//     email:string;
//     password:string;
// }

// export interface SignupDto extends LoginDto{
//     username:string;
// }


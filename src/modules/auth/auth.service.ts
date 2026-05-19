import { OAuth2Client, TokenPayload } from "google-auth-library"
import { EmailEnum, ProviderEnum } from "../../common/enums"
import { BadRequestException, ConflictException, NotFoundException } from "../../common/exceptions"
import { IUser } from "../../common/interfaces"
import { notificationService, NotificationService, redisService, RedisService, TokenService } from "../../common/service"
import { emailEmitter, emailTemplate, sendEmail } from "../../common/utils/email"
import { generateOtp } from "../../common/utils/otp"
import { compareHash, generateEncryption, generateHash } from "../../common/utils/security"
import { UserRepository } from "../../DB/repository"
import { ConfirmEmailDto, LoginDto, ReSendConfirmEmailDto, SignupDto } from "./auth.dto"
import { ILoginResponse } from "./auth.entity"
import { CLIENT_IDS } from "../../config/config"


export class AuthenticationService {
    private readonly userRepository: UserRepository
    private readonly redis: RedisService
    private readonly tokenService: TokenService
    private readonly notification: NotificationService
    constructor() {
        this.userRepository = new UserRepository()
        this.tokenService = new TokenService()
        this.redis = redisService
        this.notification = notificationService
    }
    private async sendEmailOtp({ email, subject, title }: { email: string, subject: EmailEnum, title: string }) {
        const blockKey = this.redis.blockOtpKey({ email, subject })
        const remainingBlockTime = await this.redis.ttl(blockKey);
        if (remainingBlockTime > 0) {
            throw new BadRequestException(`you have reached max request trail count please try again later after ${remainingBlockTime} seconds`)
        }
        const oldCodeTTl = await this.redis.ttl(this.redis.otpKey({ email, subject }))
        if (oldCodeTTl > 0) {
            throw new BadRequestException(`Sorry we cannot send new otp until first one expires please try again after ${oldCodeTTl}`)

        }
        const maxTrailCountKey = this.redis.maxAttemptOtpKey({ email, subject });
        const checkMaxOtpRequest = Number(await this.redis.get(maxTrailCountKey) || 0)
        if (checkMaxOtpRequest >= 3) {
            await this.redis.set({
                key: blockKey,
                value: 0,
                ttl: 300
            })
            throw new BadRequestException(`you have reached max request trail count please try again later after 300 seconds`)
        }
        const code = generateOtp();
        await this.redis.set({
            key: this.redis.otpKey({ email, subject }),
            value: await generateHash({ plaintext: `${code}` }),
            ttl: 120
        })


        await sendEmail({
            to: email,
            subject,
            html: emailTemplate({ code, title })
        })
        checkMaxOtpRequest > 0 ? await this.redis.increment(maxTrailCountKey) : await this.redis.set({ key: maxTrailCountKey, value: 1, ttl: 300 })

        return;
    }
    public async login({ email, password, FCM }: LoginDto, issuer: string): Promise<ILoginResponse> {
        const user = await this.userRepository.findOne(
            {
                filter: { email, provider: ProviderEnum.SYSTEM, confirmEmail: { $exists: true } },
            }
        );
        if (!user) {
            throw new NotFoundException('invalid login credentials or invalid login approach')
        }
        let match = await compareHash({ plaintext: password, cipherText: user.password })
        if (!match) {

            throw new NotFoundException('invalid login credentials')
        }
        if (FCM) {
            await this.redis.addFCM(user._id, FCM);
            const tokens = await this.redis.getFCMs(user._id)
            if (tokens?.length) {
                await this.notification.sendNotifications({ tokens, data: { title: "Login", body: `New Login at ${new Date()}` } })
            }
        }
        return await this.tokenService.createLoginCredentials(user, issuer)
    }
    public async signup({ email, username, password, phone }: SignupDto): Promise<IUser> {

        const checkUserExist = await this.userRepository.findOne({
            filter: { email },
            projection: "email",
            options: { lean: true },
        })
        if (checkUserExist) {
            throw new ConflictException("Email Exist")
        }
        const user = await this.userRepository.createOne({
            data: {
                email,
                username,
                password,
                phone,
                provider: ProviderEnum.SYSTEM
            }
        })
        emailEmitter.emit("sendEmail", async () => {
            await this.sendEmailOtp({ email, subject: EmailEnum.CONFIRM_EMAIL, title: "Verify Email" });
        })
        return user.toJSON()
    }

    public async confirmEmail({ email, otp }: ConfirmEmailDto): Promise<void> {

        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: EmailEnum.CONFIRM_EMAIL }))
        if (!hashOtp) {
            throw new NotFoundException('Expired Otp')
        }

        const account = await this.userRepository.findOne({
            filter: { email, confirmEmail: { $exists: false }, provider: ProviderEnum.SYSTEM }
        });

        if (!account) {
            throw new NotFoundException('Fail to matching account')
        }

        if (!await compareHash({ plaintext: otp, cipherText: hashOtp })) {
            throw new ConflictException('Invalid otp')
        }
        account.confirmEmail = new Date()
        await account.save()
        await this.redis.deleteKey(await this.redis.keys(this.redis.otpKey({ email })))
        return;
    }

    public async reSendConfirmEmail({ email }: ReSendConfirmEmailDto): Promise<void> {
        const account = await this.userRepository.findOne({
            filter: { email, confirmEmail: { $exists: false }, provider: ProviderEnum.SYSTEM }
        });
        if (!account) {
            throw new NotFoundException('Fail to find matching account')
        }
        await this.sendEmailOtp({ email, subject: EmailEnum.CONFIRM_EMAIL, title: "Verify Email" });
        return;
    }

    async requestForgetPasswordCode({ email }: { email: string }): Promise<void> {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: true },
                provider: ProviderEnum.SYSTEM
            }
        });
        if (!account) {
            throw new NotFoundException('Invalid account')
        }
        await this.sendEmailOtp({ email, subject: EmailEnum.FORGET_PASSWORD, title: "Verify Email" });

        return;
    }
    async verifyForgetPasswordCode({ email, otp }: ConfirmEmailDto): Promise<void> {
        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: EmailEnum.FORGET_PASSWORD }));
        if (!hashOtp) {
            throw new NotFoundException('Expired Otp')
        }
        if (!await compareHash({ plaintext: otp, cipherText: hashOtp })) {
            throw new ConflictException("Invalid otp")
        }
        return;
    }
    async resetForgetPasswordCode({ email, otp, password }: { email: string, otp: string, password: string }): Promise<void> {
        await this.verifyForgetPasswordCode({ email, otp })
        const account = await this.userRepository.findOneAndUpdate({
            filter: {
                email,
                confirmEmail: { $exists: true },
                provider: ProviderEnum.SYSTEM
            },
            update: {
                password: await generateHash({ plaintext: password }),
                changeCredentialsTime: new Date()
            }
        })
        if (!account) {
            throw new NotFoundException("Invalid account")
        }
        const otpKeys = await this.redis.keys(this.redis.otpKey({ email, subject: EmailEnum.FORGET_PASSWORD }))
        const tokenKeys = await this.redis.keys(this.redis.baseRevokeTokenKey(account._id))
        await this.redis.deleteKey([...otpKeys, ...tokenKeys])
        return;
    }

    private async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
        const client = new OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken,
            audience: CLIENT_IDS,
        });
        const payload = ticket.getPayload();
        if (!payload?.email_verified) {
            throw new BadRequestException('Fail to verify this account with google')
        }
        return payload;
    }

    async loginWithGmail(idToken: string, issuer: string): Promise<ILoginResponse> {

        const payload = await this.verifyGoogleAccount(idToken);
        const user = await this.userRepository.findOne({ filter: { email: payload.email as string, provider: ProviderEnum.GOOGLE } });
        if (!user) {
            throw new NotFoundException('invalid login credentials or invalid login approach')

        }

        return await this.tokenService.createLoginCredentials(user, issuer)
    }

    async signupWithGmail(idToken: string, issuer: string) {

        const payload = await this.verifyGoogleAccount(idToken);
        const checkUserExist = await this.userRepository.findOne({ filter: { email: payload.email as string } });
        if (checkUserExist) {
            if (checkUserExist?.provider == ProviderEnum.SYSTEM) {
                throw new ConflictException('account already exist with different provider')
            }
            const account = await this.loginWithGmail(idToken, issuer)
            return { account, status: 200 }
        }
        const user = await this.userRepository.createOne(
            {
                data: {
                    firstName: payload.given_name as string,
                    lastName: payload.family_name as string,
                    email: payload.email as string,
                    profilePicture: payload.picture as string,
                    confirmEmail: new Date(),
                    provider: ProviderEnum.GOOGLE,
                }
            })
        return { status: 201, credentials: await this.tokenService.createLoginCredentials(user, issuer) }
    }

}

export default new AuthenticationService()
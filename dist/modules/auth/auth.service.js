"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthenticationService = void 0;
const google_auth_library_1 = require("google-auth-library");
const enums_1 = require("../../common/enums");
const exceptions_1 = require("../../common/exceptions");
const service_1 = require("../../common/service");
const email_1 = require("../../common/utils/email");
const otp_1 = require("../../common/utils/otp");
const security_1 = require("../../common/utils/security");
const repository_1 = require("../../DB/repository");
const config_1 = require("../../config/config");
class AuthenticationService {
    userRepository;
    redis;
    tokenService;
    notification;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.tokenService = new service_1.TokenService();
        this.redis = service_1.redisService;
        this.notification = service_1.notificationService;
    }
    async sendEmailOtp({ email, subject, title }) {
        const blockKey = this.redis.blockOtpKey({ email, subject });
        const remainingBlockTime = await this.redis.ttl(blockKey);
        if (remainingBlockTime > 0) {
            throw new exceptions_1.BadRequestException(`you have reached max request trail count please try again later after ${remainingBlockTime} seconds`);
        }
        const oldCodeTTl = await this.redis.ttl(this.redis.otpKey({ email, subject }));
        if (oldCodeTTl > 0) {
            throw new exceptions_1.BadRequestException(`Sorry we cannot send new otp until first one expires please try again after ${oldCodeTTl}`);
        }
        const maxTrailCountKey = this.redis.maxAttemptOtpKey({ email, subject });
        const checkMaxOtpRequest = Number(await this.redis.get(maxTrailCountKey) || 0);
        if (checkMaxOtpRequest >= 3) {
            await this.redis.set({
                key: blockKey,
                value: 0,
                ttl: 300
            });
            throw new exceptions_1.BadRequestException(`you have reached max request trail count please try again later after 300 seconds`);
        }
        const code = (0, otp_1.generateOtp)();
        await this.redis.set({
            key: this.redis.otpKey({ email, subject }),
            value: await (0, security_1.generateHash)({ plaintext: `${code}` }),
            ttl: 120
        });
        await (0, email_1.sendEmail)({
            to: email,
            subject,
            html: (0, email_1.emailTemplate)({ code, title })
        });
        checkMaxOtpRequest > 0 ? await this.redis.increment(maxTrailCountKey) : await this.redis.set({ key: maxTrailCountKey, value: 1, ttl: 300 });
        return;
    }
    async login({ email, password, FCM }, issuer) {
        const user = await this.userRepository.findOne({
            filter: { email, provider: enums_1.ProviderEnum.SYSTEM, confirmEmail: { $exists: true } },
        });
        if (!user) {
            throw new exceptions_1.NotFoundException('invalid login credentials or invalid login approach');
        }
        let match = await (0, security_1.compareHash)({ plaintext: password, cipherText: user.password });
        if (!match) {
            throw new exceptions_1.NotFoundException('invalid login credentials');
        }
        if (FCM) {
            await this.redis.addFCM(user._id, FCM);
            const tokens = await this.redis.getFCMs(user._id);
            if (tokens?.length) {
                await this.notification.sendNotifications({ tokens, data: { title: "Login", body: `New Login at ${new Date()}` } });
            }
        }
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
    async signup({ email, username, password, phone }) {
        const checkUserExist = await this.userRepository.findOne({
            filter: { email },
            projection: "email",
            options: { lean: true },
        });
        if (checkUserExist) {
            throw new exceptions_1.ConflictException("Email Exist");
        }
        const user = await this.userRepository.createOne({
            data: {
                email,
                username,
                password,
                phone,
                provider: enums_1.ProviderEnum.SYSTEM
            }
        });
        email_1.emailEmitter.emit("sendEmail", async () => {
            await this.sendEmailOtp({ email, subject: enums_1.EmailEnum.CONFIRM_EMAIL, title: "Verify Email" });
        });
        return user.toJSON();
    }
    async confirmEmail({ email, otp }) {
        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: enums_1.EmailEnum.CONFIRM_EMAIL }));
        if (!hashOtp) {
            throw new exceptions_1.NotFoundException('Expired Otp');
        }
        const account = await this.userRepository.findOne({
            filter: { email, confirmEmail: { $exists: false }, provider: enums_1.ProviderEnum.SYSTEM }
        });
        if (!account) {
            throw new exceptions_1.NotFoundException('Fail to matching account');
        }
        if (!await (0, security_1.compareHash)({ plaintext: otp, cipherText: hashOtp })) {
            throw new exceptions_1.ConflictException('Invalid otp');
        }
        account.confirmEmail = new Date();
        await account.save();
        await this.redis.deleteKey(await this.redis.keys(this.redis.otpKey({ email })));
        return;
    }
    async reSendConfirmEmail({ email }) {
        const account = await this.userRepository.findOne({
            filter: { email, confirmEmail: { $exists: false }, provider: enums_1.ProviderEnum.SYSTEM }
        });
        if (!account) {
            throw new exceptions_1.NotFoundException('Fail to find matching account');
        }
        await this.sendEmailOtp({ email, subject: enums_1.EmailEnum.CONFIRM_EMAIL, title: "Verify Email" });
        return;
    }
    async requestForgetPasswordCode({ email }) {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: true },
                provider: enums_1.ProviderEnum.SYSTEM
            }
        });
        if (!account) {
            throw new exceptions_1.NotFoundException('Invalid account');
        }
        await this.sendEmailOtp({ email, subject: enums_1.EmailEnum.FORGET_PASSWORD, title: "Verify Email" });
        return;
    }
    async verifyForgetPasswordCode({ email, otp }) {
        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: enums_1.EmailEnum.FORGET_PASSWORD }));
        if (!hashOtp) {
            throw new exceptions_1.NotFoundException('Expired Otp');
        }
        if (!await (0, security_1.compareHash)({ plaintext: otp, cipherText: hashOtp })) {
            throw new exceptions_1.ConflictException("Invalid otp");
        }
        return;
    }
    async resetForgetPasswordCode({ email, otp, password }) {
        await this.verifyForgetPasswordCode({ email, otp });
        const account = await this.userRepository.findOneAndUpdate({
            filter: {
                email,
                confirmEmail: { $exists: true },
                provider: enums_1.ProviderEnum.SYSTEM
            },
            update: {
                password: await (0, security_1.generateHash)({ plaintext: password }),
                changeCredentialsTime: new Date()
            }
        });
        if (!account) {
            throw new exceptions_1.NotFoundException("Invalid account");
        }
        const otpKeys = await this.redis.keys(this.redis.otpKey({ email, subject: enums_1.EmailEnum.FORGET_PASSWORD }));
        const tokenKeys = await this.redis.keys(this.redis.baseRevokeTokenKey(account._id));
        await this.redis.deleteKey([...otpKeys, ...tokenKeys]);
        return;
    }
    async verifyGoogleAccount(idToken) {
        const client = new google_auth_library_1.OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken,
            audience: config_1.CLIENT_IDS,
        });
        const payload = ticket.getPayload();
        if (!payload?.email_verified) {
            throw new exceptions_1.BadRequestException('Fail to verify this account with google');
        }
        return payload;
    }
    async loginWithGmail(idToken, issuer) {
        const payload = await this.verifyGoogleAccount(idToken);
        const user = await this.userRepository.findOne({ filter: { email: payload.email, provider: enums_1.ProviderEnum.GOOGLE } });
        if (!user) {
            throw new exceptions_1.NotFoundException('invalid login credentials or invalid login approach');
        }
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
    async signupWithGmail(idToken, issuer) {
        const payload = await this.verifyGoogleAccount(idToken);
        const checkUserExist = await this.userRepository.findOne({ filter: { email: payload.email } });
        if (checkUserExist) {
            if (checkUserExist?.provider == enums_1.ProviderEnum.SYSTEM) {
                throw new exceptions_1.ConflictException('account already exist with different provider');
            }
            const account = await this.loginWithGmail(idToken, issuer);
            return { account, status: 200 };
        }
        const user = await this.userRepository.createOne({
            data: {
                firstName: payload.given_name,
                lastName: payload.family_name,
                email: payload.email,
                profilePicture: payload.picture,
                confirmEmail: new Date(),
                provider: enums_1.ProviderEnum.GOOGLE,
            }
        });
        return { status: 201, credentials: await this.tokenService.createLoginCredentials(user, issuer) };
    }
}
exports.AuthenticationService = AuthenticationService;
exports.default = new AuthenticationService();

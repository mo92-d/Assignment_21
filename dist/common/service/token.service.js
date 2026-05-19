"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TokenService = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../../config/config");
const node_crypto_1 = require("node:crypto");
const exceptions_1 = require("../exceptions");
const _1 = require(".");
const repository_1 = require("../../DB/repository");
const enums_1 = require("../enums");
class TokenService {
    redis;
    userRepository;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.redis = _1.redisService;
    }
    sing = async ({ payload, secret = config_1.USER_ACCESS_TOKEN_SIGNATURE, options }) => {
        return jsonwebtoken_1.default.sign(payload, secret, options);
    };
    verify = async ({ token, secret = config_1.USER_ACCESS_TOKEN_SIGNATURE, }) => {
        return jsonwebtoken_1.default.verify(token, secret);
    };
    detectSignatureLevel = async (role) => {
        let signatures;
        switch (role) {
            case enums_1.RoleEnum.ADMIN:
                signatures = {
                    accessSignature: config_1.SYSTEM_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature: config_1.SYSTEM_REFRESH_TOKEN_SIGNATURE
                };
                break;
            default:
                signatures = {
                    accessSignature: config_1.USER_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature: config_1.USER_REFRESH_TOKEN_SIGNATURE
                };
                break;
        }
        return signatures;
    };
    getSignature = async (tokenType = enums_1.TokenTypeEnum.ACCESS, signatureLevel) => {
        const signatures = await this.detectSignatureLevel(signatureLevel);
        let signature;
        switch (tokenType) {
            case enums_1.TokenTypeEnum.REFRESH:
                signature = signatures.refreshSignature;
                break;
            default:
                signature = signatures.accessSignature;
                break;
        }
        return signature;
    };
    decodeToken = async ({ token, tokenType = enums_1.TokenTypeEnum.ACCESS }) => {
        const decoded = jsonwebtoken_1.default.decode(token);
        if (!decoded?.aud?.length) {
            throw new exceptions_1.BadRequestException('Fail to decoded this token aud is required');
        }
        const [tokenApproach, signatureLevel] = decoded.aud;
        if (tokenApproach == undefined || signatureLevel == undefined) {
            throw new exceptions_1.BadRequestException('missing to audience');
        }
        if (tokenType != tokenApproach) {
            throw new exceptions_1.BadRequestException(`Invalid token approach only ${tokenType} allowed for this endpoint`);
        }
        if (decoded.jti && await this.redis.get(this.redis.revokeTokenKey({ userId: decoded.sub, jti: decoded.jti }))) {
            throw new exceptions_1.UnAuthorizedException("Invalid login session");
        }
        const secret = await this.getSignature(tokenApproach, signatureLevel);
        const verifiedData = await this.verify({ token, secret });
        if (!verifiedData?.sub) {
            throw new exceptions_1.BadRequestException('invalid token payload');
        }
        const user = await this.userRepository.findOne({ filter: { _id: verifiedData.sub } });
        if (!user) {
            throw new exceptions_1.NotFoundException('Not Register account');
        }
        if (user.changeCredentialsTime && user.changeCredentialsTime.getTime() >= ((decoded.iat || 0) * 1000)) {
            throw new exceptions_1.UnAuthorizedException("Invalid login session");
        }
        return { user, decoded };
    };
    createLoginCredentials = async (user, issuer) => {
        const { accessSignature, refreshSignature } = await this.detectSignatureLevel(user.role);
        const jwtid = (0, node_crypto_1.randomUUID)();
        const access_token = await this.sing({
            payload: { sub: user._id },
            secret: accessSignature,
            options: {
                issuer,
                audience: [enums_1.TokenTypeEnum.ACCESS, user.role],
                expiresIn: config_1.ACCESS_TOKEN_EXPIRES_IN,
                jwtid,
            }
        });
        const refresh_token = await this.sing({
            payload: { sub: user._id },
            secret: refreshSignature,
            options: {
                issuer,
                audience: [enums_1.TokenTypeEnum.REFRESH, user.role],
                expiresIn: config_1.REFRESH_TOKEN_EXPIRES_IN,
                jwtid,
            }
        });
        return { access_token, refresh_token };
    };
    createRevokeToken = async ({ userId, jti, ttl }) => {
        await this.redis.set({
            key: this.redis.revokeTokenKey({ userId, jti }),
            value: jti,
            ttl
        });
        return;
    };
}
exports.TokenService = TokenService;

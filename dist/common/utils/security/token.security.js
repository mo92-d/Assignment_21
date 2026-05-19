"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRevokeToken = exports.decodeToken = exports.createLoginCredentials = exports.getSignatureLevel = exports.getTokenSignature = exports.verifyToken = exports.generateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../../../config/config");
const enum_1 = require("../../enum");
const node_crypto_1 = require("node:crypto");
const exceptions_1 = require("../../exceptions");
const service_1 = require("../../service");
const repository_1 = require("../../../DB/repository");
const redis = new service_1.RedisService();
const userRepository = new repository_1.UserRepository();
const generateToken = async ({ payload, secret = config_1.USER_ACCESS_TOKEN_SIGNATURE, options }) => {
    return jsonwebtoken_1.default.sign(payload, secret, options);
};
exports.generateToken = generateToken;
const verifyToken = async ({ token, secret = config_1.USER_ACCESS_TOKEN_SIGNATURE, }) => {
    return jsonwebtoken_1.default.verify(token, secret);
};
exports.verifyToken = verifyToken;
const getTokenSignature = async (role) => {
    let accessSignature;
    let refreshSignature;
    let audience = enum_1.AudienceEnum.USER;
    switch (role) {
        case enum_1.RoleEnum.ADMIN:
            accessSignature = config_1.SYSTEM_ACCESS_TOKEN_SIGNATURE;
            refreshSignature = config_1.SYSTEM_REFRESH_TOKEN_SIGNATURE;
            audience = enum_1.AudienceEnum.SYSTEM;
            break;
        default:
            accessSignature = config_1.USER_ACCESS_TOKEN_SIGNATURE;
            refreshSignature = config_1.USER_REFRESH_TOKEN_SIGNATURE;
            audience = enum_1.AudienceEnum.USER;
            break;
    }
    return { accessSignature, refreshSignature, audience };
};
exports.getTokenSignature = getTokenSignature;
const getSignatureLevel = async (audienceType) => {
    let signatureLevel;
    switch (audienceType) {
        case enum_1.AudienceEnum.SYSTEM:
            signatureLevel = enum_1.RoleEnum.ADMIN;
            break;
        default:
            signatureLevel = enum_1.RoleEnum.USER;
            break;
    }
    return signatureLevel;
};
exports.getSignatureLevel = getSignatureLevel;
const createLoginCredentials = async (user, issuer) => {
    const { accessSignature, refreshSignature, audience } = await (0, exports.getTokenSignature)(user.role);
    const jwtid = (0, node_crypto_1.randomUUID)();
    const access_token = await (0, exports.generateToken)({
        payload: { sub: user._id },
        secret: accessSignature,
        options: {
            issuer,
            audience: [enum_1.TokenTypeEnum.ACCESS, audience],
            expiresIn: config_1.ACCESS_TOKEN_EXPIRES_IN,
            jwtid,
        }
    });
    const refresh_token = await (0, exports.generateToken)({
        payload: { sub: user._id },
        secret: refreshSignature,
        options: {
            issuer,
            audience: [enum_1.TokenTypeEnum.REFRESH, audience],
            expiresIn: config_1.REFRESH_TOKEN_EXPIRES_IN,
            jwtid,
        }
    });
    return { access_token, refresh_token };
};
exports.createLoginCredentials = createLoginCredentials;
const decodeToken = async ({ token, tokenType = enum_1.TokenTypeEnum.ACCESS }) => {
    const decode = jsonwebtoken_1.default.decode(token);
    if (!decode?.aud?.length) {
        throw new exceptions_1.BadRequestException('Fail to decoded this token aud is required');
    }
    const [decodeTokenType, audienceType] = decode.aud;
    if (decodeTokenType == undefined || audienceType == undefined) {
        throw new exceptions_1.BadRequestException('missing to audience');
    }
    if (tokenType != decodeTokenType) {
        throw new exceptions_1.BadRequestException(`Invalid token type token of type ${decodeTokenType} 
            cannot access this api while we expected token of type ${tokenType}`);
    }
    if (decode.jti && await redis.get(redis.revokeTokenKey({ userId: decode.sub, jti: decode.jti }))) {
        throw new exceptions_1.UnAuthorizedException("Invalid login session");
    }
    const signatureLevel = await (0, exports.getSignatureLevel)(audienceType);
    const { accessSignature, refreshSignature } = await (0, exports.getTokenSignature)(signatureLevel);
    const verifiedData = await (0, exports.verifyToken)({
        token,
        secret: tokenType == enum_1.TokenTypeEnum.REFRESH ? refreshSignature : accessSignature
    });
    if (!verifiedData?.sub) {
        throw new exceptions_1.BadRequestException('invalid token payload');
    }
    const user = await userRepository.findOne({ filter: { _id: verifiedData.sub } });
    if (!user) {
        throw new exceptions_1.NotFoundException('Not Register account');
    }
    if (user.changeCredentialsTime && user.changeCredentialsTime.getTime() >= ((decode.iat || 0) * 1000)) {
        throw new exceptions_1.UnAuthorizedException("Invalid login session");
    }
    return { user, decode };
};
exports.decodeToken = decodeToken;
const createRevokeToken = async ({ userId, jti, ttl }) => {
    await redis.set({
        key: redis.revokeTokenKey({ userId, jti }),
        value: jti,
        ttl
    });
    return;
};
exports.createRevokeToken = createRevokeToken;

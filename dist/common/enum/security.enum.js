"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logoutEnum = exports.TokenTypeEnum = exports.AudienceEnum = exports.HashEnum = void 0;
var HashEnum;
(function (HashEnum) {
    HashEnum[HashEnum["BCRYPT"] = 0] = "BCRYPT";
    HashEnum[HashEnum["ARGON"] = 1] = "ARGON";
})(HashEnum || (exports.HashEnum = HashEnum = {}));
var AudienceEnum;
(function (AudienceEnum) {
    AudienceEnum[AudienceEnum["SYSTEM"] = 0] = "SYSTEM";
    AudienceEnum[AudienceEnum["USER"] = 1] = "USER";
})(AudienceEnum || (exports.AudienceEnum = AudienceEnum = {}));
var TokenTypeEnum;
(function (TokenTypeEnum) {
    TokenTypeEnum[TokenTypeEnum["ACCESS"] = 0] = "ACCESS";
    TokenTypeEnum[TokenTypeEnum["REFRESH"] = 1] = "REFRESH";
})(TokenTypeEnum || (exports.TokenTypeEnum = TokenTypeEnum = {}));
var logoutEnum;
(function (logoutEnum) {
    logoutEnum[logoutEnum["ALL"] = 0] = "ALL";
    logoutEnum[logoutEnum["ONLY"] = 1] = "ONLY";
})(logoutEnum || (exports.logoutEnum = logoutEnum = {}));

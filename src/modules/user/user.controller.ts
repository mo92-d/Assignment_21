import { type NextFunction, type Response, type Request, Router } from "express";
import { successResponse } from "../../common/response";
import userService from "./user.service";
import { authentication, authorization, validation } from "../../middleware";
import { endpoint } from "./user.authorization";
import * as validators from "./user.validation";
import { HydratedDocument } from "mongoose";
import { IUser } from "../../common/interfaces";
import { storageApproachEnum, TokenTypeEnum, UploadApproachEnum } from "../../common/enums";
import { cloudFileUpload, fileFieldValidation } from "../../common/utils/multer";

const router = Router()

// router.patch(
//     "/profile-Image",
//     authentication(),
//     cloudFileUpload({
//         validation: fileFieldValidation.image,
//         storageApproach: storageApproachEnum.DISK,
//     }).single("attachment"),
//     async (req: Request, res: Response, next: NextFunction) => {
//         const data = await userService.profileImage(req.file as Express.Multer.File, req.user)
//         return successResponse({ res, data });
//     })

router.patch(
    "/profile-Image",
    authentication(),
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.profileImage(req.body, req.user)
        return successResponse({ res, data });
    })

router.patch(
    "/profile-cover-images",
    authentication(),
    cloudFileUpload({
        validation: fileFieldValidation.image,
        storageApproach: storageApproachEnum.DISK,
    }).array("attachments", 2),
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.profileCoverImages(req.files as Express.Multer.File[], req.user)
        return successResponse({ res, data });
    })
router.get(
    "/",
    authentication(),
    authorization(endpoint.profile),
    async (req: Request, res: Response, next: NextFunction) => {
        const account = await userService.profile(req.user)
        return successResponse({ res, data: { account } });
    })
router.patch(
    '/password',
    authentication(),
    validation(validators.updatePassword),
    async (req: Request, res: Response, next: NextFunction) => {
        const credentials = await userService.updatePassword(req.body, req.user as HydratedDocument<IUser>, `${req.protocol}://${req.host}`);
        return successResponse({ res, data: { ...credentials } })
    })
router.patch(
    '/soft-delete',
    authentication(),
    async (req: Request, res: Response, next: NextFunction) => {
        const deleted = await userService.softDelete(req.user as HydratedDocument<IUser>);
        return successResponse({ res, data: { deleted } })
    })
router.delete(
    '/hard-delete',
    authentication(),
    async (req: Request, res: Response, next: NextFunction) => {
        await userService.hardDelete(req.user as HydratedDocument<IUser>);
        return successResponse({ res })
    })
router.post("/logout",
    authentication(),
    async (req: Request, res: Response, next: NextFunction) => {
        const status = await userService.logout(req.body, req.user, req.decoded as { jti: string, iat: number, sub: string })
        return successResponse({ res, status });
    })
router.post(
    "/rotate",
    authentication(TokenTypeEnum.REFRESH),
    async (req, res, next) => {
        const credentials = await userService.rotateToken(req.user, req.decoded as { jti: string, iat: number, sub: string }, `${req.protocol}://${req.host}`)
        return successResponse({ res, status: 201, data: { ...credentials } });
    })

    router.delete(
    "/",
    authentication(),
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.deleteProfile(req.user)
        return successResponse({ res, data });
    })

export default router
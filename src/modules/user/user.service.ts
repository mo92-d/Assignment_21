import { HydratedDocument } from "mongoose"
import { redisService, RedisService, s3Service, S3Service, TokenService } from "../../common/service"
import { IUser } from "../../common/interfaces"
import { compareHash, generateHash } from "../../common/utils/security"
import { ConflictException, NotFoundException } from "../../common/exceptions"
import { LogoutEnum, storageApproachEnum, UploadApproachEnum } from "../../common/enums"
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../config/config"
import { ILoginResponse } from "../auth/auth.entity"
import { UserRepository } from "../../DB/repository"
import { populate } from "dotenv"



export class UserService {
  private readonly userRepository: UserRepository
  private readonly redis: RedisService
  private readonly tokenService: TokenService
  private readonly s3: S3Service
  constructor() {
    this.userRepository = new UserRepository()
    this.tokenService = new TokenService()
    this.redis = redisService
    this.s3 = s3Service
  }
  async profileCoverImages(files: Express.Multer.File[], user: HydratedDocument<IUser>) {
    const oldPics = user.profileCoverPictures
    const urls = await this.s3.uploadAssets({
      files,
      path: `Users/${user.id.toString()}/Profile/Cover`,
      storageApproach: storageApproachEnum.DISK,
      uploadApproach: UploadApproachEnum.LARGE

    })
    user.profileCoverPictures = urls
    await user.save()
    if (oldPics?.length) {
      await this.s3.deleteAssets({
        Keys: oldPics.map(ele => { return { Key: ele } })
      })
    }
    return user.toJSON()
  }


  async profileImage({ ContentType, Originalname }: { ContentType: string, Originalname: string }, user: HydratedDocument<IUser>): Promise<{ user: IUser, url: string }> {
    const oldPic = user.profilePicture
    const { url, Key } = await this.s3.createPreSignedUploadLink({
      path: `Users/${user.id.toString()}/Profile`,
      ContentType,
      Originalname
    })
    // user.profilePicture = Key as string
    // await user.save()
    // if (oldPic) {
    //   await this.s3.deleteAsset({ Key: oldPic })
    // }
    return { user, url }
  }

  //   async profileImage(file: Express.Multer.File, user: HydratedDocument<IUser>) {
  //   user.profilePicture = await this.s3.uploadAsset({
  //     file,
  //     path: `Users/${user.id.toString()}/Profile`,
  //     storageApproach: storageApproachEnum.DISK,
  //   })

  //   // user.profilePicture = Key as string
  //   await user.save()
  //   return user.toJSON()
  // }

  async profile(user: HydratedDocument<IUser>): Promise<IUser> {
    // const user = await this.userRepository.findOne({ options: { populate: [{ path: "friends" }] } }) as HydratedDocument<IUser>
    return user.toJSON()
  }

  async updatePassword({ oldPassword, password }: { oldPassword: string, password: string }, user: HydratedDocument<IUser>, issuer: string): Promise<ILoginResponse> {
    if (!await compareHash({ plaintext: oldPassword, cipherText: user.password })) {
      throw new ConflictException('Invalid ola password');
    }
    for (const hash of user.oldPasswords) {
      if (await compareHash({ plaintext: password, cipherText: hash as string })) {
        throw new ConflictException('Sorry this password is weak you have already used it before!! ');
      }
    }
    user.oldPasswords.push(user.password)

    user.password = await generateHash({ plaintext: password });
    user.changeCredentialsTime = new Date();
    await user.save()

    await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(user._id)));

    return this.tokenService.createLoginCredentials(user, issuer)

  }


  async softDelete(user: HydratedDocument<IUser>): Promise<HydratedDocument<IUser> | null> {
    const deleted = await this.userRepository.findOneAndUpdate({
      filter: {
        _id: user._id
      },
      update: {
        deletedAt: new Date()
      },

    })
    return deleted;

  }
  async hardDelete(user: HydratedDocument<IUser>): Promise<void> {

    await this.userRepository.deleteOne({
      filter: {
        _id: user._id,
      }
    })
  }

  async logout({ flag }: { flag: LogoutEnum }, user: HydratedDocument<IUser>, { jti, iat, sub }: { jti: string, iat: number, sub: string }): Promise<number> {
    let status = 200;
    switch (flag) {
      case LogoutEnum.ALL:
        user.changeCredentialsTime = new Date()
        await user.save();
        await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(sub)))
        break;

      default:
        await this.tokenService.createRevokeToken({
          userId: sub,
          jti,
          ttl: iat + REFRESH_TOKEN_EXPIRES_IN
        })
        status = 201
        break;
    }

    return status
  }

  async rotateToken(user: HydratedDocument<IUser>, { sub, jti, iat }: { jti: string, iat: number, sub: string }, issuer: string): Promise<ILoginResponse> {
    if ((iat + ACCESS_TOKEN_EXPIRES_IN) * 1000 >= Date.now() + (30000)) {
      throw new ConflictException('Current access token still valid')
    }
    await this.tokenService.createRevokeToken({
      userId: sub,
      jti,
      ttl: iat + REFRESH_TOKEN_EXPIRES_IN
    })
    return await this.tokenService.createLoginCredentials(user, issuer)
  }

  async deleteProfile(user: HydratedDocument<IUser>) {

    const account = await this.userRepository.deleteOne({ filter: { _id: user._id, force: true } })
    if (!account.deletedCount) {
      throw new NotFoundException("Invalid account")
    }
    await this.s3.deleteFolderByPrefix({ prefix: `Users/${user._id.toString()}` })

    return account

  }
}





export default new UserService()

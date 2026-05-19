import { HydratedDocument, PopulateOptions, Types } from "mongoose";
import { CreateCommentBodyDto, CreateCommentParamsDto, CreateReplyOnCommentParamsDto, ReactCommentParamsDto, ReactCommentQueryDto, UpdateCommentBodyDto, UpdateCommentParamsDto } from "./comment.Dto";
import { IComment, IPost, IUser } from "../../common/interfaces";
import { CommentRepository, PostRepository, UserRepository } from "../../DB/repository";
import { notificationService, NotificationService, redisService, RedisService, s3Service, S3Service } from "../../common/service";
import { BadRequestException, NotFoundException } from "../../common/exceptions";
import { toObjectId } from "../../common/utils/objectId";
import { getAvailability } from "../../common/utils/post";


export class CommentService {

    private populate: PopulateOptions[] = [
        { path: "likes" },
        { path: "createdBy" },
        { path: "tags" },
        { path: "updatedBy" },
        { path: "comments", populate: [{ path: "reply", populate: [{ path: "reply" }] }] }
    ]
    private readonly userRepository: UserRepository
    private readonly postRepository: PostRepository
    private readonly commentRepository: CommentRepository
    private readonly redis: RedisService
    private readonly s3: S3Service
    private readonly notification: NotificationService
    constructor() {
        this.userRepository = new UserRepository()
        this.commentRepository = new CommentRepository()
        this.postRepository = new PostRepository()
        this.s3 = s3Service
        this.redis = redisService
        this.notification = notificationService
    }

    async createComment({ postId }: CreateCommentParamsDto, { content, files = [], tags }: CreateCommentBodyDto, user: HydratedDocument<IUser>): Promise<IComment> {

        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                $or: getAvailability(user)
            }
        })

        if (!post) {
            throw new NotFoundException("Fail to find matching post");
        }


        const mentions: Types.ObjectId[] = []
        const FCM_Tokens: string[] = []
        if (tags?.length) {
            const mentionedAccounts = await this.userRepository.find({
                filter: {
                    _id: { $in: tags }
                }
            })
            if (mentionedAccounts.length != tags.length) {
                throw new NotFoundException("Fail to find some or all mentioned accounts")
            }
            for (const tag of tags) {
                mentions.push(toObjectId(tag));
                (await this.redis.getFCMs(tag) || []).map(token => FCM_Tokens.push(token))
            }
        }
        const folderId = post.folderId
        let attachments: string[] = []
        if (files?.length) {
            attachments = await this.s3.uploadAssets({
                files: files as Express.Multer.File[],
                path: `Post/${folderId}`,
            })
        }
        const comment = await this.commentRepository.createOne({
            data: {
                createdBy: user._id,
                content: content as string,
                attachments,
                postId: post._id,
                tags: mentions,
            }
        })
        if (!comment) {
            if (attachments.length) {
                await this.s3.deleteAssets({
                    Keys: attachments.map(ele => { return { Key: ele } })
                })
            }
            throw new BadRequestException("Fail")
        }
        if (FCM_Tokens.length) {
            await this.notification.sendNotifications({
                tokens: FCM_Tokens,
                data: {
                    title: "Post mention",
                    body: JSON.stringify({
                        message: `${user.username} mentioned you in his comment`,
                        postId: post._id,
                        commentId: comment._id
                    })
                }
            })
        }
        return comment.toJSON()
    }

    async replyOnComment({ postId, commentId }: CreateReplyOnCommentParamsDto, { content, files = [], tags }: CreateCommentBodyDto, user: HydratedDocument<IUser>): Promise<IComment> {

        const comment = await this.commentRepository.findOne({
            filter: {
                _id: commentId,
                postId: postId,
            },
            options: {
                populate: [{
                    path: "postId",
                    match: {
                        $or: getAvailability(user)
                    }
                }]
            }
        })

        if (!comment?.postId) {
            throw new NotFoundException("Fail to find matching comment");
        }


        const mentions: Types.ObjectId[] = []
        const FCM_Tokens: string[] = []
        if (tags?.length) {
            const mentionedAccounts = await this.userRepository.find({
                filter: {
                    _id: { $in: tags }
                }
            })
            if (mentionedAccounts.length != tags.length) {
                throw new NotFoundException("Fail to find some or all mentioned accounts")
            }
            for (const tag of tags) {
                mentions.push(toObjectId(tag));
                (await this.redis.getFCMs(tag) || []).map(token => FCM_Tokens.push(token))
            }
        }
        const post = comment.postId as unknown as HydratedDocument<IPost>
        const folderId = post.folderId
        let attachments: string[] = []
        if (files?.length) {
            attachments = await this.s3.uploadAssets({
                files: files as Express.Multer.File[],
                path: `Post/${folderId}`,
            })
        }
        const reply = await this.commentRepository.createOne({
            data: {
                createdBy: user._id,
                content: content as string,
                attachments,
                postId: post._id,
                commentId: comment._id,
                tags: mentions,
            }
        })
        if (!reply) {
            if (attachments.length) {
                await this.s3.deleteAssets({
                    Keys: attachments.map(ele => { return { Key: ele } })
                })
            }
            throw new BadRequestException("Fail")
        }
        if (FCM_Tokens.length) {
            await this.notification.sendNotifications({
                tokens: FCM_Tokens,
                data: {
                    title: "Post mention",
                    body: JSON.stringify({
                        message: `${user.username} mentioned you in his comment`,
                        postId: post._id,
                        commentId: comment._id,
                        replyId: reply._id,
                    })
                }
            })
        }
        return reply.toJSON()
    }

    async reactComment({ commentId }: ReactCommentParamsDto, { react }: ReactCommentQueryDto, user: HydratedDocument<IUser>): Promise<IComment> {

        const comment = await this.commentRepository.findOneAndUpdate({
            filter: { _id: commentId },
            update: {
                ...(Number(react) > 0 ? { $addToSet: { likes: user._id } } : { $pull: { likes: user._id } })
            },
            populate: this.populate

        });
        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        return comment.toJSON();
    }
    async updateComment(
        { commentId, postId }: UpdateCommentParamsDto,
        {
            content,
            files = [],
            tags = [],
            removeFiles = [],
            removeTags = []
        }: UpdateCommentBodyDto,
        user: HydratedDocument<IUser>
    ): Promise<IComment> {

        const comment = await this.commentRepository.findOne({
            filter: {
                _id: commentId,
                postId: postId,

            },
            options: {
                populate: [{
                    path: "postId",
                    match: {
                        $or: getAvailability(user)
                    }
                }]
            }
        })

        if (!comment) {
            throw new NotFoundException(
                "Fail to find matching comment"
            );
        }

        if (
            !comment.content &&
            !content &&
            !files.length &&
            comment.attachments?.length === removeFiles.length
        ) {
            throw new BadRequestException(
                "We cannot leave empty comment"
            );
        }

        const mentions: Types.ObjectId[] = [];
        const FCM_Tokens: string[] = [];

        if (tags.length) {

            const mentionedAccounts =
                await this.userRepository.find({
                    filter: {
                        _id: { $in: tags }
                    }
                });

            if (
                mentionedAccounts.length !== tags.length
            ) {
                throw new NotFoundException(
                    "Fail to find some or all mentioned accounts"
                );
            }

            for (const tag of tags) {

                mentions.push(toObjectId(tag));

                (
                    await this.redis.getFCMs(tag) || []
                ).map(token => FCM_Tokens.push(token));
            }
        }

        let attachments: string[] = [];
        const post = comment.postId as unknown as HydratedDocument<IPost>
        const folderId = post.folderId

        if (files.length) {

            attachments =
                await this.s3.uploadAssets({
                    files: files as Express.Multer.File[],
                    path: `Post/${folderId}`,
                });
        }

        // update
        const updatedComment =
            await this.commentRepository.findOneAndUpdate({

                filter: {
                    _id: commentId,
                    createdBy: user._id
                },

                update: [
                    {
                        $set: {

                            content:
                                content ?? comment.content,

                            updatedBy: user._id,

                            attachments: {
                                $setUnion: [
                                    {
                                        $setDifference: [
                                            "$attachments",
                                            removeFiles
                                        ]
                                    },
                                    attachments
                                ]
                            },

                            tags: {
                                $setUnion: [
                                    {
                                        $setDifference: [
                                            "$tags",
                                            removeTags.map(ele => { return toObjectId(ele) })
                                        ]
                                    },
                                    mentions
                                ]
                            }
                        }
                    }
                ],

                options: {
                    new: true
                },

                populate: this.populate
            });

        if (!updatedComment) {

            if (attachments.length) {

                await this.s3.deleteAssets({
                    Keys: attachments.map(ele => { return { Key: ele } })
                })
            }

            throw new BadRequestException(
                "Fail to update comment"
            );
        }

        if (removeFiles.length) {

            await this.s3.deleteAssets({
                Keys: removeFiles.map(ele => { return { Key: ele } })
            })
        }

        if (FCM_Tokens.length) {

            await this.notification.sendNotifications({

                tokens: FCM_Tokens,

                data: {
                    title: "Comment mention",

                    body: JSON.stringify({
                        message:
                            `${user.username} mentioned you in his comment`,
                        commentId: comment._id
                    })
                }
            });
        }

        return updatedComment.toJSON();
    }
}
export const commentService = new CommentService()
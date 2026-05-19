import { Types } from "mongoose";
import { IUser } from "./user.interface";
import { AvailabilityEnum } from "../enums";

export interface IPost {
    folderId: string;
    content?: string;
    attachments?: string[];

    likes?: Types.ObjectId[] | IUser[];
    tags?: Types.ObjectId[] | IUser[];

    createdBy: Types.ObjectId | IUser;
    updatedBy?: Types.ObjectId | IUser;

    availability: AvailabilityEnum;

    createdAt: Date
    updatedAt?: Date
    restoredAt?: Date
    deletedAt?: Date
}
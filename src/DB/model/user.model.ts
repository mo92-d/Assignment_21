import { HydratedDocument, model, models, Schema, Types } from "mongoose";
import { IUser } from "../../common/interfaces";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enums";
import { generateEncryption, generateHash } from "../../common/utils/security";


const userSchema = new Schema<IUser>({
    firstName: { type: String, require: true },
    lastName: { type: String, require: true },
    email: { type: String, require: true, unique: true },
    password: {
        type: String, require: function (this) {
            return this.provider == ProviderEnum.SYSTEM
        }
    },
    slug: { type: String, required: true },
    oldPasswords: [String],

    phone: { type: String },
    profilePicture: { type: String },
    profileCoverPictures: { type: [String] },
    friends: [{ type: Types.ObjectId, ref: "User" }],

    gender: { type: Number, enum: GenderEnum, default: GenderEnum.MALE },
    role: { type: Number, enum: RoleEnum, default: RoleEnum.USER },
    provider: { type: Number, enum: ProviderEnum, default: ProviderEnum.GOOGLE },

    changeCredentialsTime: { type: Date },
    DOB: { type: Date },
    confirmEmail: { type: Date },
    deletedAt: { type: Date },
    restoredAt: { type: Date },
   
}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    collection: "SOCIAL_APP_USER"
})

userSchema.virtual("username").set(function (value: string) {
    const [firstName, lastName] = value.split(" ") || []
    this.firstName = firstName as string
    this.lastName = lastName as string
    this.slug = value.replaceAll(/\s+/g, "-")
}).get(function () {
    return `${this.firstName} ${this.lastName}`
})


userSchema.pre(["findOne", "find"], function () {

    const query = this.getQuery();
    if (query.paranoid === false) {
        this.setQuery({ ...query })
    }
    else {
        this.setQuery({ ...query, deletedAt: { $exists: false } })
    }
})


userSchema.pre(["deleteOne", "findOneAndDelete"], function () {
    const query = this.getQuery();
    if (query.force === true) {
        this.setQuery({ ...query })
    }
    else {
        this.setQuery({ deletedAt: { $exists: true }, ...query })
    }
})


userSchema.pre(["updateOne", "findOneAndUpdate"], function () {
    const update = this.getUpdate() as any
    if (update.deletedAt) {
        this.setUpdate({ ...update, $unset: { restoredAt: 1 } })
    }
    if (update.restoredAt) {
        this.setUpdate({ ...update, $unset: { deletedAt: 1 } })
        this.setQuery({ ...this.getQuery(), deletedAt: { $exists: true } })
    }
    const query = this.getQuery();
    if (query.paranoid === false) {
        this.setQuery({ ...query })
    }
    else {
        this.setQuery({ deletedAt: { $exists: false }, ...query })
    }
})




userSchema.pre("save", async function (this: HydratedDocument<IUser> & { wasNew: boolean }) {
    this.wasNew = this.isNew

    if (this.isModified("password")) {
        this.password = await generateHash({ plaintext: this.password })
    }
    if (this.phone && this.isModified("phone")) {
        this.phone = await generateEncryption(this.phone)
    }

})



export const UserModel = models.User || model<IUser>("User", userSchema)
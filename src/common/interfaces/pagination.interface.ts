import { HydratedDocument } from "mongoose"

export interface IPaginate<TRawDoc> {

    docs: HydratedDocument<TRawDoc>[],
    currentPage?: string | number | undefined
    pages?: number | string | undefined
    size?: number | string | undefined

}
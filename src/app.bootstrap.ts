import express from 'express'
import { authRouter, postRouter, schema, userRouter } from './modules';
import { authentication, globalErrorHandler } from './middleware';
import { PORT } from './config/config';
import connectDB from './DB/connection.db';
import cors from 'cors'
import { notificationService, redisService, s3Service } from './common/service';
import { pipeline } from 'node:stream';
import { promisify } from 'node:util';
import { successResponse } from './common/response';
const s3WriteStream = promisify(pipeline);
import { createHandler } from 'graphql-http/lib/use/express';
export const bootstrap = async (): Promise<void> => {
    const app: express.Express = express();

    app.use(express.json(), cors())

   

    app.all("/graphql",authentication(),createHandler({schema:schema,context:(req)=>({user:req.raw.user,decoded:req.raw.decoded})}))
      app.post('/send-notification', async(req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
        await notificationService.sendNotification({
        token:req.body.token,
        data:{
        title:"First Notification",
        body:"Hello World"
        }
        })
        return res.status(200).json({ message: "Landing page" })
    })


    app.get('/', (req: express.Request, res: express.Response, next: express.NextFunction): express.Response => {
        return res.status(200).json({ message: "Landing page" })
    })

    // application routing
    app.use('/auth', authRouter)
    app.use('/user', userRouter)
    app.use('/post', postRouter)

    app.use('/uploads/*path', async (req: express.Request, res: express.Response, next: express.NextFunction) => {
        const { download, fileName } = req.query as { download: string, fileName: string }
        const { path } = req.params as { path: string[] }
        const Key = path.join("/")
        const { Body, ContentType } = await s3Service.getAsset({ Key })
        res.setHeader(
            "Content-Type",
            ContentType || "application/octet-stream"
        )
        res.set("Cross-Origin-Resource-Policy", "cross-origin")
        if (download === "true") {
            res.setHeader("Content-Disposition", `attachment ; filename="${fileName||Key.split("/").pop()}"`)
        }
        return await s3WriteStream(Body as NodeJS.ReadableStream, res)
    })
    
    app.use('/pre-signed/*path', async (req: express.Request, res: express.Response, next: express.NextFunction) => {
        const { download, fileName } = req.query as { download: string, fileName: string }
        const { path } = req.params as { path: string[] }
        const Key = path.join("/")
        const url = await s3Service.createPreSignedFetchLink({Key, download, fileName})
        return successResponse({res,data:{url}})
       
    })


    app.get('/*dummy', (req: express.Request, res: express.Response, next: express.NextFunction): express.Response => {
        return res.status(404).json({ message: "Invalid application routing" })
    })
    // application-error
    app.use(globalErrorHandler)

    await connectDB()
    await redisService.connect()

    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT} ✌`);

    })
    console.log("Application bootstrapped successfully");
}

export default bootstrap
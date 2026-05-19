"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bootstrap = void 0;
const express_1 = __importDefault(require("express"));
const modules_1 = require("./modules");
const middleware_1 = require("./middleware");
const config_1 = require("./config/config");
const connection_db_1 = __importDefault(require("./DB/connection.db"));
const cors_1 = __importDefault(require("cors"));
const service_1 = require("./common/service");
const node_stream_1 = require("node:stream");
const node_util_1 = require("node:util");
const response_1 = require("./common/response");
const s3WriteStream = (0, node_util_1.promisify)(node_stream_1.pipeline);
const express_2 = require("graphql-http/lib/use/express");
const bootstrap = async () => {
    const app = (0, express_1.default)();
    app.use(express_1.default.json(), (0, cors_1.default)());
    app.all("/graphql", (0, middleware_1.authentication)(), (0, express_2.createHandler)({ schema: modules_1.schema, context: (req) => ({ user: req.raw.user, decoded: req.raw.decoded }) }));
    app.post('/send-notification', async (req, res, next) => {
        await service_1.notificationService.sendNotification({
            token: req.body.token,
            data: {
                title: "First Notification",
                body: "Hello World"
            }
        });
        return res.status(200).json({ message: "Landing page" });
    });
    app.get('/', (req, res, next) => {
        return res.status(200).json({ message: "Landing page" });
    });
    app.use('/auth', modules_1.authRouter);
    app.use('/user', modules_1.userRouter);
    app.use('/post', modules_1.postRouter);
    app.use('/uploads/*path', async (req, res, next) => {
        const { download, fileName } = req.query;
        const { path } = req.params;
        const Key = path.join("/");
        const { Body, ContentType } = await service_1.s3Service.getAsset({ Key });
        res.setHeader("Content-Type", ContentType || "application/octet-stream");
        res.set("Cross-Origin-Resource-Policy", "cross-origin");
        if (download === "true") {
            res.setHeader("Content-Disposition", `attachment ; filename="${fileName || Key.split("/").pop()}"`);
        }
        return await s3WriteStream(Body, res);
    });
    app.use('/pre-signed/*path', async (req, res, next) => {
        const { download, fileName } = req.query;
        const { path } = req.params;
        const Key = path.join("/");
        const url = await service_1.s3Service.createPreSignedFetchLink({ Key, download, fileName });
        return (0, response_1.successResponse)({ res, data: { url } });
    });
    app.get('/*dummy', (req, res, next) => {
        return res.status(404).json({ message: "Invalid application routing" });
    });
    app.use(middleware_1.globalErrorHandler);
    await (0, connection_db_1.default)();
    await service_1.redisService.connect();
    app.listen(config_1.PORT, () => {
        console.log(`Server is running on port ${config_1.PORT} ✌`);
    });
    console.log("Application bootstrapped successfully");
};
exports.bootstrap = bootstrap;
exports.default = exports.bootstrap;

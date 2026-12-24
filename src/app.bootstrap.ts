import express, { type NextFunction, type Request,type Response} from 'express';
import cors from "cors"
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { PORT } from './config/config.service.js';
import { AppError, GlobalErrorHadnling } from './common/utils/globalErrorHandling.js';
import authRouter from './modules/auth/auth.controller.js';
import userRouter from './modules/user/user.controller.js';
import ConnectionDB from './DB/connectionDB.js';
import redisService from "./DB/connection.redis.js";
import { pipeline } from "node:stream/promises";
import { S3Service } from './common/service/s3.service.js';
import {  ALLOW_ORIGINS } from './config/config.service.js';
import postRouter from './modules/posts/post.controller.js';
import commentRouter from './modules/comments/comment.controller.js';
import notificationService from './common/service/notification.firebase.service.js';
import notificationRouter from "./modules/notification/notification.controller.js";
import { createHandler } from "graphql-http/lib/use/express";
import {graphql_schema} from "./modules/graphql/graphql.fields.js"
import { Server } from "socket.io";
import { authentication, decoded_and_fetch_user } from "./common/middleware/authentication.js";


const app = express();
const port = PORT;
const limiter= rateLimit({
    windowMs:60 * 5 * 1000,
    limit:20,
    message:{
        success:false,
        message: "u reached limit of requests at this time pleas try again later "
    },
    standardHeaders:true,
    legacyHeaders: false,
    statusCode:429,
})
const bootstrap = async()=>{
    
    app.use(
  express.json(),
  cors({
    origin: ALLOW_ORIGINS.length ? ALLOW_ORIGINS : "*",
  }),
  helmet(),
  limiter
);

    
    await ConnectionDB()
    await redisService.connect();

    app.get("/",(req:Request,res:Response,next:NextFunction)=>{
    res.status(200).json({message:"hello to my app"})
    })

    app.post("/send-notification", async(req: Request, res: Response) => {
        console.log(req.body);
        await notificationService.sendNotification({
          token:req.body.token,
          data:{
            title:" hi hi ",
            body:"hi hello"

          }
        })
        res.status(200).json({
            message: "Request received successfully",
            data: req.body
        });
    });

    app.use("/auth",authRouter)
    app.use("/user", userRouter);
    app.use("/post", postRouter);
    app.use("/comment", commentRouter);
    app.use("/notification", notificationRouter);
    app.use("/graphql",createHandler({schema: graphql_schema }))
    // app.use("/graphql",authentication,createHandler({schema: graphql_schema,context:(req)=>{return{req}} }))
// get more than 1 file at same time
  app.get("/upload", async (req: Request, res: Response, next: NextFunction) => {
        const {folderName} = req.query as { folderName:string}
        const {Contents} = await new S3Service().getFiles(folderName);
        const data = Contents?.map((file)=>{
          return { key: file.Key}
        })
        res.status(200).json({ data });
    }
  );

    // Generate pre-signed upload URL
  app.get("/upload/pre-signed/*path", async (req: Request, res: Response, next: NextFunction) => {
        const { path } = req.params as { path: string[] };
        const Key = path.join("/");
        const { download } = req.query as {download: string};
        const url = await new S3Service().getPreSignedUrl({
          Key,
          download,
        });
        res.status(200).json({ url });
    }
  );
 
 // delete file
  app.delete("/upload/delete-File", async (req: Request, res: Response, next: NextFunction) => {
        const {key} = req.query as { key:string}
        const data = await new S3Service().deleteFile(key);
        res.status(200).json({ data });
    }
  );
   // delete files
  app.delete("/upload/delete-Files", async (req: Request, res: Response, next: NextFunction) => {
        const {keys} = req.body as { keys:string[]}
        const data = await new S3Service().deleteFiles(keys);
        res.status(200).json({ data });
    }
  );
 // Download files from S3
  app.get("/upload/*path",async (req: Request, res: Response, next: NextFunction) => {
        const { path } = req.params as { path: string[] };
        const Key = path.join("/");
        const { download } = req.query 
        const result = await new S3Service().getFile(Key);
        if (!result.Body) {
          throw new AppError("File not found", 404);
        }
        const stream = result.Body as NodeJS.ReadableStream;
        res.setHeader("Content-Type", result.ContentType || "application/octet-stream");
        res.setHeader(
          "cross-origin-resource-policy",
          "cross-origin"
        );
        if (download === "true") {
          const fileName = Key.split("/").pop() || "download";
          res.setHeader( "Content-Disposition",`attachment; filename="${fileName}"`);
        }
        await pipeline(stream, res);
      
    }
  );

    app.use("{/*demo}",(req:Request,res:Response,next:NextFunction)=>{
       throw new AppError(`url:${req.originalUrl} with method: ${req.method} not found `, 404)
    })


   
    app.use(GlobalErrorHadnling);

    const httpServer =app.listen(port, () => console.log(`server is running on port ${port}!`));

    const io = new Server(httpServer, {
        cors: {
            origin: ALLOW_ORIGINS.length ? ALLOW_ORIGINS : "*"
        }
    });

    io.use(async (socket, next) => {
        try {
            const authorization =socket.handshake.auth.authorization ||socket.handshake.headers.authorization;
            const result = await decoded_and_fetch_user(authorization);
            socket.data.user = result.data;
            next();
        } catch (error: any) {
            console.log(error.message); 
            next(error);
        }
    });
    io.on("connection", (socket) => {
        console.log(socket.id);
        console.log({ user: socket.data.user });

        socket.on("hi", (data) => {
            console.log(data);
            socket.emit("hiBack", "hi from be");
        });

    });
   

}
export default bootstrap
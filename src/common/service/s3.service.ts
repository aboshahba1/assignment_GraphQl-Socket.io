
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ObjectCannedACL,
  ListObjectsCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

import {
  AWS_REGION,
  AWS_ACCESS_KEY,
  AWS_SECRET_ACCESS_KEY,
  AWS_BUCKET_NAME,
} from "../../config/config.service.js";
import { StoreEnum } from "../enum/multer.enum.js";
import { createReadStream } from "node:fs";
import { Upload } from "@aws-sdk/lib-storage";

export class S3Service {
  private client: S3Client;

  constructor() {
    this.client = new S3Client({
      region: AWS_REGION,
      credentials: {
        accessKeyId: AWS_ACCESS_KEY,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  async uploadFile({
    ACL = ObjectCannedACL.private,
    path = "General",
    file,
    store_type = StoreEnum.memory
  }: {
    ACL?: ObjectCannedACL,
    path?: string,
    file: Express.Multer.File,
    store_type?: StoreEnum
  }) {

    const command = new PutObjectCommand({
      Bucket: AWS_BUCKET_NAME,
      ACL,
      Key: `social_media_app/${path}/${randomUUID()}__${file.originalname}`,
      Body: store_type === StoreEnum.memory ? file.buffer : createReadStream(file.path),
      ContentType: file.mimetype
    })

    await this.client.send(command)

    return command.input.Key
  }
  async uploadLargeFile({
    ACL = ObjectCannedACL.private,
    path = "General",
    file,
    store_type = StoreEnum.disk
  }: {
    ACL?: ObjectCannedACL,
    path?: string,
    file: Express.Multer.File,
    store_type?: StoreEnum
  }) {

    const command = new Upload({
      client: this.client,
      params:{
        Bucket: AWS_BUCKET_NAME,
        ACL,
        Key: `social_media_app/${path}/${randomUUID()}__${file.originalname}`,
        Body: store_type === StoreEnum.memory ? file.buffer : createReadStream(file.path),
        ContentType: file.mimetype
      }
    })

    const result = await command.done()
    return result.Key
    
  }
  async uploadFiles({
    ACL = ObjectCannedACL.private,
    path = "General",
    files,
    store_type = StoreEnum.disk,
    isLarge =false
  }: {
    ACL?: ObjectCannedACL,
    path?: string,
    files: Express.Multer.File[],
    store_type?: StoreEnum,
    isLarge?:boolean
  }) {

    let keys
    if(isLarge){
      keys= await Promise.all(files.map((file)=>{
      return this.uploadLargeFile({file,path,store_type,ACL}) 
     }))
    }else{
      keys= await Promise.all(files.map((file)=>{
      return this.uploadFile({file,path,store_type,ACL}) 
     }))
    }   
    return keys
  
    
  }
  
  async getFile(Key: string) {
    const command = new GetObjectCommand({
      Key,
      Bucket: AWS_BUCKET_NAME,
    });

    return await this.client.send(command);
  }
  async getFiles(folderName: string) {
    const command = new ListObjectsCommand({
      Prefix: `social_media_app/${folderName}`,
      Bucket: AWS_BUCKET_NAME,
    });

    return await this.client.send(command);
  }

  async createPreSignedUrl({
    path,
    ContentType,
    fileName,
    expiresIn = 60,
  }: {
    path: string;
    ContentType: string;
    fileName: string;
    expiresIn?: number;
  }) {
    const Key = `social_media_app/${path}/${randomUUID()}__${fileName}`;
    const command = new PutObjectCommand({
      Bucket: AWS_BUCKET_NAME,
      Key,
      ContentType,
    });

    const url = await getSignedUrl(this.client, command, { expiresIn });
    return { url, Key };
  }

  async getPreSignedUrl({
    Key,
    expiresIn = 60,
    download,
  }: {
    Key: string;
    expiresIn?: number;
    download?: string;
  }) {
    const command = new GetObjectCommand({
      Key,
      Bucket: AWS_BUCKET_NAME,
      ResponseContentDisposition:
        download === "true"
          ? `attachment; filename="${Key.split("/").pop()}"`
          : undefined,
    });

    return await getSignedUrl(this.client, command, { expiresIn });
  }
  async deleteFile(Key: string) {
    const command = new DeleteObjectCommand({
      Key,
      Bucket: AWS_BUCKET_NAME,
    });

    return await this.client.send(command);
  }
   
  async deleteFiles(Keys: string[]) {
  const mappedKeys = Keys.map((K) => {
    return { Key: K };
  });

  const command = new DeleteObjectsCommand({
    Bucket: AWS_BUCKET_NAME,
    Delete: {
      Objects: mappedKeys
    }
  });

  return await this.client.send(command);
}
  async deleteFolder(folderName: string) {
    
    const {Contents} = await this.getFiles(folderName)
    const mappedData = Contents?.map((k)=>{
      return k.Key
    })
    return await this.deleteFiles(mappedData as string []);
  }

}

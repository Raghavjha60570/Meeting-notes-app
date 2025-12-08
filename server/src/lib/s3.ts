import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import env from '../config/env';
import logger from './logger';

const s3Config: any = {
  region: env.AWS_REGION,
};

if (env.S3_ENDPOINT) {
  s3Config.endpoint = env.S3_ENDPOINT;
  s3Config.forcePathStyle = env.S3_FORCE_PATH_STYLE === 'true';
}

if (env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY) {
  s3Config.credentials = {
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  };
}

const s3Client = new S3Client(s3Config);

export interface UploadFileParams {
  bucket: string;
  key: string;
  body: Buffer | Uint8Array | string;
  contentType?: string;
}

export const uploadFile = async (params: UploadFileParams): Promise<string> => {
  try {
    const command = new PutObjectCommand({
      Bucket: params.bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    });

    await s3Client.send(command);
    logger.info('File uploaded to S3', { bucket: params.bucket, key: params.key });
    return params.key;
  } catch (error: any) {
    logger.error('S3 upload error', { error: error.message, key: params.key });
    throw error;
  }
};

export const getFile = async (bucket: string, key: string): Promise<Buffer> => {
  try {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const response = await s3Client.send(command);
    const chunks: Uint8Array[] = [];

    if (response.Body) {
      for await (const chunk of response.Body as any) {
        chunks.push(chunk);
      }
    }

    return Buffer.concat(chunks);
  } catch (error: any) {
    logger.error('S3 get file error', { error: error.message, key });
    throw error;
  }
};

export default s3Client;


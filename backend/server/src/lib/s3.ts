import { S3Client, PutObjectCommand, GetObjectCommand, CreateBucketCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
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

// Ensure bucket exists (for MinIO/local development)
const ensureBucketExists = async (bucket: string): Promise<void> => {
  try {
    // Check if bucket exists
    await s3Client.send(new HeadBucketCommand({ Bucket: bucket }));
    logger.debug('S3 bucket exists', { bucket });
  } catch (error: any) {
    // If bucket doesn't exist, create it (especially for MinIO)
    if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
      try {
        await s3Client.send(new CreateBucketCommand({ Bucket: bucket }));
        logger.info('S3 bucket created', { bucket });
      } catch (createError: any) {
        logger.warn('Failed to create S3 bucket (may already exist)', {
          bucket,
          error: createError.message,
        });
      }
    } else {
      logger.warn('Error checking S3 bucket', { bucket, error: error.message });
    }
  }
};

// Initialize bucket on module load if bucket name is provided
if (env.AWS_S3_BUCKET) {
  ensureBucketExists(env.AWS_S3_BUCKET).catch((err) => {
    logger.error('Failed to initialize S3 bucket', { error: err.message });
  });
}

export interface UploadFileParams {
  bucket: string;
  key: string;
  body: Buffer | Uint8Array | string;
  contentType?: string;
}

export const uploadFile = async (params: UploadFileParams): Promise<string> => {
  try {
    // Ensure bucket exists before uploading
    await ensureBucketExists(params.bucket);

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


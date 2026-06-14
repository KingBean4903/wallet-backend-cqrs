import { Injectable } from '@nestjs/common';
import Redis, { Redis as RedisType } from 'ioredis';

@Injectable()
export class RedisService {
  
  private client: RedisType;

  constructor() {
      this.client = new Redis({
        host: process.env.REDIS_HOST as string,
        port: Number(process.env.REDIS_PORT),
        password: process.env.REDIS_PASSWORD as string,
        username: process.env.REDIS_USER as string
      })
  }

  async get<T>(key: string): Promise<T | null> {
      const data = await this.client.get(key);
      return data ? JSON.parse(data): null;
  }

  async set(key: string, value: unknown, ttlSeconds: number) {
      const data = JSON.stringify(value);
      if (ttlSeconds) {
          await this.client.set(key, data, 'EX', ttlSeconds);
      } else {
          await this.client.set(key, data);
      }
  }

  async exists(key: string) {
        
    return await this.client.exists(key);
  }

  async del(key: string) {
      await this.client.del(key);
  }

}

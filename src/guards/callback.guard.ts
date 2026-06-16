import {
      Injectable,
      CanActivate, 
      ExecutionContext,
      UnauthorizedException,
} from '@nestjs/common';

import * as crypto from 'crypto';

@Injectable()
export class CallbackGuard implements CanActivate {
  
  canActivate(context: ExecutionContext): boolean {
      
      const request = context.switchToHttp().getRequest();
      
      // Extract signature header and stored secret
      const signature = request.headers['x-provider-signature'];
      const secret = process.env.CALLBACK_SECRET as string;

      if (!signature || !request.rawBody) {
            throw new UnauthorizedException('Missing payload or signature');
      }

      const computedSignature = crypto
            .createHmac('sha256', secret)
            .update(request.rawBody)
            .digest('hex');

      const isValid = crypto.timingSafeEqual(
            Buffer.from(computedSignature, 'utf-8'),
            Buffer.from(signature, 'utf-8')
      )

      if (!isValid) {
          throw new UnauthorizedException('Invalid callback signature');
      }

      return true;

  }

}


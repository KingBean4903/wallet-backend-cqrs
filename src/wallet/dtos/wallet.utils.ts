import { MpesaCallbackCommand } from '../commands/callback.command'
import { TransactionType } from '@prisma/client'
type ResultCode = 0 | 1032;

export type MPESA_KEYS= 
  "Password" | "BusinessShortCode" | "Timestamp" |
  "Amount" | "PartyA" | "PartyB" | "TransactionType" | "PhoneNumber"
| "TransactionDesc" | "AccountReference" | "CallBackURL";

export const TRANSACTION_TYPE = "CustomerPayBillOnline";

interface Item  {
  Name: string; 
  Value: string | number;
}

export interface ICallbackMetadata { 
  Amount: number;
  MpesaReceiptNumber: string;
  TransactionDate: number;
  PhoneNumber: number;
}

export interface MCallbackMetadata extends ICallbackMetadata {
  checkoutRequestId: string;
  merchantRequestId: string;
  processDate: string;
}

type CallbackMetadata = {
    Item: Item[]
};

// MPesa callback payload
export interface STKCallback {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResultCode: ResultCode;
  ResultDesc: string;
  CallbackMetadata?: CallbackMetadata;
}

export type AuthResponse = {
    access_token: string;
    expires_in: number;
}

export type DepositResult = {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode:  string;
  ResponseDescription: string;
  CustomerMessage: string;
}

export type Transaction = {
  id: string;
  type: TransactionType;
  state: string;
  amount: BigInt;
  currency: string;
  sourceWalletId: string;
  destinationWalletId: string;
  providerRef: string;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date;
  entries: any[]
}

type keys = "Amount" | "PhoneNumber" | "TransactionDate" | "MpesaReceiptNumber"

export class WalletUtils {

    static extractCallbackMetadata(metadata: MpesaCallbackCommand): 
    ICallbackMetadata  {
        
        let mObj: ICallbackMetadata = {
                Amount: 0,
                PhoneNumber: 0,
                TransactionDate: 0,
                MpesaReceiptNumber: ''
        };

        const callback = metadata?.callbackMetadata ?? undefined;
        
        if (callback !== undefined) {
          for (let x of callback.Item) {
              mObj[x.Name] = x.Value;
          }

          console.log(mObj)
          return mObj;
        }

        throw new Error(`Empty callback`)
      }

  static formatProcessDate(date: number): Date {

      const strDate = date.toString();

      let arrDate = strDate.split(",");
      let year = strDate.slice(0,4)
      let month = strDate.slice(4,6);
      let dd = strDate.slice(6,8)
      let hh = strDate.slice(8,10)
      let mm = strDate.slice(10, 12);
      let ss = strDate.slice(2);

      let dateStr = `${year}-${month}-${dd}T${hh}:${mm}:${ss}Z`;
      const dateObj = new Date(dateStr);
      return dateObj;
  }

  static encodePasskey(timestamp: string) { 
        
        const short_code = process.env.MPESA_SHORTCODE; 
        const pass_key = process.env.MPESA_PASSKEY;

        console.log(`${short_code}`)
        const pass_string = `${short_code}${pass_key}${timestamp}`;
        console.log(pass_string)
        const encoded = Buffer.from(pass_string).toString('base64');
        console.log(encoded)
        return encoded;
    }

 static formatTz() {
      
      const today = new Date();
      const month = `${today.getMonth() + 1}`;
      const day   = `${today.getUTCDate()}`;
      const hours = `${today.getUTCHours() + 3}`;
      const MM    = `${today.getUTCMinutes()}`;
      const SS    = `${today.getUTCSeconds()}`;

const timestamp = `${today.getFullYear()}
                        ${month.length > 1 ? month : `0${month}`}
                        ${day.length > 1 ? day : `0${day}`}
                        ${hours.length > 1 ? hours: `0${hours}`}
                        ${MM.length > 1 ? MM : `0${MM}`}
                        ${SS.length > 1 ? SS : `0${SS}`}` as string;

      const timestampz: string = timestamp.replace(/\s/g, "");

      console.log(timestampz)

      return timestampz;
  }

 static encodeCredentials() {
      const key = process.env.MPESA_CONSUMER_KEY as string;
      const secret = process.env.MPESA_CONSUMER_SECRET as string;

      const key_string =`${key}:${secret}`;
      const encoded = Buffer.from(key_string).toString('base64')

      return encoded;
  }

  
      
}

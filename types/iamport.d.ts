// 아임포트 JavaScript SDK 타입 선언
interface IamportRequestPayParams {
  pg?: string;
  pay_method?: string;
  merchant_uid: string;
  name: string;
  amount: number;
  buyer_email?: string;
  buyer_name?: string;
  buyer_tel?: string;
}

interface IamportResponse {
  success: boolean;
  imp_uid: string | null;
  merchant_uid: string;
  error_msg?: string;
}

interface Iamport {
  init: (merchantCode: string) => void;
  request_pay: (
    params: IamportRequestPayParams,
    callback: (response: IamportResponse) => void
  ) => void;
}

interface Window {
  IMP?: Iamport;
}

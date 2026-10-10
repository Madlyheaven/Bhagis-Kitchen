import {
  createCustomerAccessToken,
  verifyCustomerAccessToken,
} from "../customer-access-token";

export async function createRewardWalletToken(rawPhone: string, secret: string): Promise<string> {
  return createCustomerAccessToken(rawPhone, secret);
}

export async function verifyRewardWalletToken(
  token: string,
  rawPhone: string,
  secret: string,
): Promise<boolean> {
  return verifyCustomerAccessToken(token, rawPhone, secret);
}

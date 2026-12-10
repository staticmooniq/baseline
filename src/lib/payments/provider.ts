export interface PaymentInitiationInput {
  userId: string;
  requestId: string;
  currency: "INR" | "USD";
}

export interface PaymentInitiationResult {
  status: "under_development" | "redirect" | "succeeded";
  message: string;
}

export interface PaymentProvider {
  readonly name: string;
  initiatePortfolioBuildPayment(input: PaymentInitiationInput): Promise<PaymentInitiationResult>;
}

/**
 * Zero-cost stub implementation while real payments are under development.
 */
export class StubPaymentProvider implements PaymentProvider {
  readonly name = "stub";

  async initiatePortfolioBuildPayment(
    _input: PaymentInitiationInput
  ): Promise<PaymentInitiationResult> {
    return {
      status: "under_development",
      message: "Payments are under development. We're working on it and this will be live soon.",
    };
  }
}

export function getPaymentProvider(): PaymentProvider {
  return new StubPaymentProvider();
}

import type { components, paths } from "./generated/openapi.js";

export type { components, paths };

type Schemas = components["schemas"];

export type Money = Schemas["Money"];
export type Rate = Schemas["Rate"];
export type Destination = Schemas["Destination"];
export type CallStatus = Schemas["CallStatus"];
export type EndReason = Schemas["EndReason"];
export type QualitySummary = Schemas["QualitySummary"];
export type Call = Schemas["Call"];
export type CreateCallParams = Schemas["CreateCallRequest"];
export type CreateCallResponse = Schemas["CreateCallResponse"];
export type Balance = Schemas["Balance"];
export type NumberPrice = Schemas["NumberPrice"];
export type PricingVersion = Schemas["PricingVersion"];
export type PricePoint = Schemas["PricePoint"];
export type PriceListItem = Schemas["PriceListItem"];
export type PriceList = Schemas["PriceList"];
export type PriceChange = Schemas["PriceChange"];
export type PriceChanges = Schemas["PriceChanges"];
export type VerificationMethodName = Schemas["VerificationMethodName"];
export type VerificationMethod = Schemas["VerificationMethod"];
export type CreateVerificationParams = Schemas["CreateVerificationRequest"];
export type ResendVerificationParams = Schemas["ResendVerificationRequest"];
export type CheckVerificationParams = Schemas["CheckVerificationRequest"];
export type VerificationSent = Schemas["VerificationSent"];
export type VerificationChecked = Schemas["VerificationChecked"];
export type VerificationAttempt = Schemas["VerificationAttempt"];
export type Verification = Schemas["Verification"];
export type VerifiedNumber = Schemas["VerifiedNumber"];
export type VerificationPricePoint = Schemas["VerificationPricePoint"];
export type VerificationPriceListItem = Schemas["VerificationPriceListItem"];
export type VerificationPriceList = Schemas["VerificationPriceList"];
export type VerificationPriceChange = Schemas["VerificationPriceChange"];
export type VerificationPriceChanges = Schemas["VerificationPriceChanges"];
export type ErrorBody = Schemas["ErrorBody"];

export type ListCallsParams = NonNullable<paths["/v1/calls"]["get"]["parameters"]["query"]>;

export type CallList = paths["/v1/calls"]["get"]["responses"][200]["content"]["application/json"];

export type ListVerifiedNumbersParams = NonNullable<
  paths["/v1/verified-numbers"]["get"]["parameters"]["query"]
>;

export type VerifiedNumberList =
  paths["/v1/verified-numbers"]["get"]["responses"][200]["content"]["application/json"];

export type VerificationMethods =
  paths["/v1/verifications/methods"]["get"]["responses"][200]["content"]["application/json"];

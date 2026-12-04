import { legal } from "./legal";

export const analytics = {
  counterId: Number(process.env.NEXT_PUBLIC_YM_ID),
  // An unidentified operator cannot obtain informed analytics consent.
  operatorIdentified: !legal.operator.startsWith("["),
  processingReady: !legal.operator.startsWith("[") && process.env.NEXT_PUBLIC_ANALYTICS_NOTICE_SUBMITTED === "true",
  consentVersion: "2026-12-04-basic-v1:" + legal.operator,
  choiceKey: "ascend-analytics-choice-v1",
  choiceLifetime: 180 * 24 * 60 * 60 * 1000,
};

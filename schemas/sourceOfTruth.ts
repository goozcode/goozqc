import { z } from "zod";

const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const IsoDateTime = z.string().datetime({ offset: true });
const UuidString = z.string().uuid();
const UrlString = z.string().url();

const TravelExtension = z.object({
  applicable: z.boolean(),
  extensionDaysBefore: z.number().int().min(0),
  extensionDaysAfter: z.number().int().min(0),
});

const RegistrationFee = z.object({
  label: z.string().min(1),
  amount: z.number().nonnegative(),
  currency: z.string().length(3),
});

const RegistrationType = z.object({
  name: z.string().min(1),
  description: z.string(),
  fees: z.array(RegistrationFee).optional(),
});

export const SourceOfTruth = z.object({
  schemaVersion: z.literal("1.0.0"),
  eventId: UuidString,
  eventName: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  dates: z.object({
    start: IsoDate,
    end: IsoDate,
    timeZone: z.string().min(1),
  }),
  location: z.object({
    venue: z.string().min(1),
    address: z.string(),
    city: z.string(),
    state: z.string(),
    country: z.string(),
    mapUrl: UrlString.optional(),
  }),
  urls: z.object({
    welcome: UrlString,
    register: UrlString,
    decline: UrlString.optional(),
    vanity: UrlString.optional(),
  }),
  invitationToken: z.string().optional(),
  clientAffiliation: z.enum(["AES", "ACTM", "MIC", "TAS", "MERRILL", "none"]),
  bac: z.object({
    applicable: z.boolean(),
    pattern: z.string(),
    expectedValue: z.string().optional(),
  }),
  contact: z.object({
    mailboxName: z.string().min(1),
    mailtoLink: z.string().regex(/^mailto:.+/),
    hoursOfOperation: z.string(),
    timeZone: z.string(),
  }),
  travelPolicy: z.object({
    hotel: TravelExtension,
    air: TravelExtension,
    ground: z.object({ applicable: z.boolean() }),
  }),
  registrationTypes: z.array(RegistrationType),
  requiredVerbiage: z.array(z.string().min(1)),
  keyVerbiage: z.record(z.string(), z.array(z.string())),
  financials: z.object({
    baseFee: z.number().nonnegative(),
    currency: z.string().length(3),
    optionalAddOns: z.array(z.object({
      label: z.string(),
      amount: z.number().nonnegative(),
    })),
  }).optional(),
  notes: z.string().optional(),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
});

export type SourceOfTruth = z.infer<typeof SourceOfTruth>;

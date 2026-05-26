import { z } from "zod";

export const lineReferenceSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
  })
  .passthrough();

export const stopPointSchema: z.ZodType<any> = z.lazy(() =>
  z
    .object({
      id: z.string().optional(),
      commonName: z.string().optional(),
      indicator: z.string().optional(),
      stopLetter: z.string().optional(),
      towards: z.string().optional(),
      stopType: z.string().optional(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      distance: z.number().optional(),
      zone: z.string().optional(),
      modes: z.array(z.string()).optional(),
      lines: z.array(lineReferenceSchema).optional(),
      children: z.array(stopPointSchema).optional(),
    })
    .passthrough(),
);

export const searchMatchSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    zone: z.string().optional(),
    lat: z.number().optional(),
    lon: z.number().optional(),
    modes: z.array(z.string()).optional(),
    lines: z.array(lineReferenceSchema).optional(),
    indicator: z.string().optional(),
    stopLetter: z.string().optional(),
    towards: z.string().optional(),
  })
  .passthrough();

export const searchResponseSchema = z
  .object({
    matches: z.array(searchMatchSchema).default([]),
  })
  .passthrough();

export const stopPointsResponseSchema = z
  .object({
    stopPoints: z.array(stopPointSchema).default([]),
  })
  .passthrough();

export const arrivalPredictionSchema = z
  .object({
    id: z.string().optional(),
    lineId: z.string().optional(),
    lineName: z.string().optional(),
    destinationName: z.string().optional(),
    timeToStation: z.number().optional(),
    expectedArrival: z.string().optional(),
    platformName: z.string().optional(),
    towards: z.string().optional(),
    stationName: z.string().optional(),
    modeName: z.string().optional(),
  })
  .passthrough();

export const arrivalsResponseSchema = z.array(arrivalPredictionSchema);

export const lineStatusSchema = z
  .object({
    statusSeverityDescription: z.string().optional(),
    reason: z.string().optional(),
  })
  .passthrough();

export const lineStatusResponseSchema = z.array(
  z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      modeName: z.string().optional(),
      lineStatuses: z.array(lineStatusSchema).optional(),
    })
    .passthrough(),
);

export const routeSectionSchema = z
  .object({
    lineId: z.string().optional(),
    lineName: z.string().optional(),
    direction: z.string().optional(),
    destinationName: z.string().optional(),
  })
  .passthrough();

export const stopRouteResponseSchema = z.array(routeSectionSchema);

export const lineRouteSequenceSchema = z
  .object({
    lineId: z.string().optional(),
    lineName: z.string().optional(),
    direction: z.string().optional(),
    lineStrings: z.array(z.string()).default([]),
  })
  .passthrough();

const pointSchema = z
  .object({
    id: z.string().optional(),
    commonName: z.string().optional(),
    lat: z.number().optional(),
    lon: z.number().optional(),
    indicator: z.string().optional(),
    stopLetter: z.string().optional(),
  })
  .passthrough();

const journeyPathSchema = z
  .object({
    lineString: z.string().optional(),
    stopPoints: z.array(pointSchema).optional(),
  })
  .passthrough();

const journeyDisruptionSchema = z
  .object({
    description: z.string().optional(),
    categoryDescription: z.string().optional(),
  })
  .passthrough();

const journeyLegSchema = z
  .object({
    id: z.string().optional(),
    departureTime: z.string().optional(),
    arrivalTime: z.string().optional(),
    duration: z.number().optional(),
    instruction: z
      .object({
        summary: z.string().optional(),
        detailed: z.string().optional(),
      })
      .passthrough()
      .optional(),
    mode: z
      .object({
        id: z.string().optional(),
        name: z.string().optional(),
      })
      .passthrough()
      .optional(),
    departurePoint: pointSchema.optional(),
    arrivalPoint: pointSchema.optional(),
    path: journeyPathSchema.optional(),
    routeOptions: z.array(z.object({ name: z.string().optional() }).passthrough()).optional(),
    lineOptions: z
      .array(
        z
          .object({
            id: z.string().optional(),
            name: z.string().optional(),
          })
          .passthrough(),
      )
      .optional(),
    disruptions: z.array(journeyDisruptionSchema).optional(),
    isDisrupted: z.boolean().optional(),
  })
  .passthrough();

export const journeyResponseSchema = z
  .object({
    journeys: z
      .array(
        z
          .object({
            startDateTime: z.string().optional(),
            arrivalDateTime: z.string().optional(),
            duration: z.number().optional(),
            legs: z.array(journeyLegSchema).default([]),
            fare: z
              .object({
                totalCost: z.number().optional(),
              })
              .passthrough()
              .optional(),
          })
          .passthrough(),
      )
      .default([]),
  })
  .passthrough();

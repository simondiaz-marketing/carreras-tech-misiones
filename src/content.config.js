import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import {
  admissionStatusIds,
  areaIds,
  formationTypeIds,
  institutionTypeIds,
  levelIds,
  managementIds,
  modalityIds,
  offerStatusIds,
  sourceScopeIds,
  sourceTypeIds,
  verificationStatusIds,
} from './lib/constants.js';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usar formato YYYY-MM-DD');

const sourceSchema = z.object({
  url: z.url(),
  label: z.string().min(1),
  type: z.enum(sourceTypeIds),
  scope: z.enum(sourceScopeIds),
});

const unitSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  website: z.url().nullable(),
});

const institutionSchema = z.object({
  name: z.string().min(1),
  shortName: z.string().min(1),
  type: z.enum(institutionTypeIds),
  management: z.enum(managementIds),
  website: z.url().nullable(),
  locations: z.array(z.string().min(1)).min(1),
  units: z.array(unitSchema).default([]),
  sources: z.array(sourceSchema).min(1),
  verifiedAt: isoDate,
  notes: z.string().nullable(),
});

const intermediateTitleSchema = z.object({
  name: z.string().min(1),
  durationMonths: z.number().int().positive().nullable(),
});

const offeringSchema = z.object({
  id: z.string().min(1),
  location: z.string().min(1),
  campus: z.string().nullable(),
  modality: z.enum(modalityIds),
  offerStatus: z.enum(offerStatusIds),
  admissionStatus: z.enum(admissionStatusIds),
  admissionYear: z.number().int().min(2020).max(2100).nullable(),
  admissionOpensAt: isoDate.nullable().optional(),
  admissionClosesAt: isoDate.nullable().optional(),
  durationMonths: z.number().int().positive().nullable(),
  sources: z.array(sourceSchema).default([]),
  verifiedAt: isoDate,
  statusNote: z.string().nullable(),
  notes: z.string().nullable(),
});

const careerSchema = z.object({
  institution: z.string().min(1),
  unit: z.string().nullable(),
  name: z.string().min(1),
  title: z.string().min(1),
  level: z.enum(levelIds),
  formationType: z.enum(formationTypeIds),
  area: z.enum(areaIds),
  tags: z.array(z.string()).default([]),
  durationMonths: z.number().int().positive().nullable(),
  intermediateTitles: z.array(intermediateTitleSchema).default([]),
  admissionRequirements: z.string().nullable(),
  curriculumUrl: z.url().nullable(),
  sources: z.array(sourceSchema).min(1),
  verifiedAt: isoDate,
  verificationStatus: z.enum(verificationStatusIds),
  notes: z.string().nullable(),
  offerings: z.array(offeringSchema).min(1),
});

const locationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  department: z.string().min(1),
  province: z.literal('Misiones'),
});

const careers = defineCollection({
  loader: glob({ base: './src/data/careers', pattern: '**/*.json' }),
  schema: careerSchema,
});

const institutions = defineCollection({
  loader: glob({ base: './src/data/institutions', pattern: '**/*.json' }),
  schema: institutionSchema,
});

const locations = defineCollection({
  loader: file('./src/data/locations.json'),
  schema: locationSchema,
});

export const collections = { careers, institutions, locations };

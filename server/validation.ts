import { z } from 'zod';
import type { AuthoredScenarioRecord, SourceVerificationResult } from '../src/types/umlDomain.ts';

export const epochIdSchema = z.enum([
  'antiquity',
  'medieval',
  'age_of_discovery',
  'twentieth_century',
]);

export const sessionInitSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  groupLabel: z.string().trim().min(1).max(80).optional(),
});

export const registerEmailSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128),
  name: z.string().trim().min(2).max(80),
  role: z.enum(['player', 'curator']).default('player'),
  className: z.string().trim().min(2).max(80).optional(),
  inviteCode: z.string().trim().min(4).max(16).optional(),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: 'Необходимо согласиться с политикой конфиденциальности.',
  }),
});

export const loginEmailSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

export const studentEnterClassSchema = z.object({
  inviteCode: z.string().trim().min(4).max(16),
  name: z.string().trim().min(2).max(80),
  pin: z.string().trim().min(4).max(16),
  consentAccepted: z.boolean().default(false),
});

export const requestResetSchema = z.object({
  email: z.string().trim().email().max(120),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email().max(120),
  resetCode: z.string().trim().min(4).max(32),
  newPassword: z.string().min(6).max(128),
});

export const deleteAccountSchema = z.object({
  passwordOrPin: z.string().trim().max(128).optional(),
});

export const createClassSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const joinClassSchema = z.object({
  inviteCode: z.string().trim().min(4).max(16),
});

export const syncProfileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  groupLabel: z.string().trim().min(1).max(80),
});

export const elevateRoleSchema = z.object({
  targetRole: z.enum(['curator', 'historian', 'admin']),
  passcode: z.string().min(4).max(128),
});

export const claimPasscodeSchema = z.object({
  targetRole: z.enum(['curator', 'historian', 'admin']).default('curator'),
  passcode: z.string().min(4).max(128),
});

export const bootstrapAdminIdSchema = z.object({
  name: z.string().trim().min(2).max(80),
  password: z.string().min(4).max(128),
  idCode: z.string().trim().max(24).optional(),
});

export const idLoginSchema = z.object({
  code: z.string().trim().min(1).max(32),
  password: z.string().min(1).max(128),
  name: z.string().trim().max(80).optional(),
  roleHint: z.enum(['player', 'curator', 'historian', 'admin']).optional(),
  consentAccepted: z.boolean().optional(),
});

export const issueArchiveIdsSchema = z.object({
  role: z.enum(['player', 'curator', 'historian', 'admin']).default('player'),
  count: z.number().int().min(1).max(20).default(1),
  classId: z.string().trim().max(64).nullable().optional(),
  password: z.string().trim().min(4).max(64).optional(),
  boundName: z.string().trim().max(80).optional(),
});

export const reissueArchiveIdSchema = z.object({
  password: z.string().trim().min(4).max(64).optional(),
  resetBinding: z.boolean().default(true),
});

export const evaluateSceneSchema = z.object({
  questId: z.string().trim().min(1).max(80),
  nodeId: z.string().trim().min(1).max(80),
  choiceId: z.string().trim().min(1).max(80),
});

export const verifyMapSchema = z.object({
  nodeId: z.string().trim().min(1).max(80),
});

export const verifyFactsSchema = z.object({
  factLinks: z.record(z.string().trim().min(1).max(80), z.string().trim().min(1).max(80)),
});

export const sealTimelineSchema = z.object({
  timelineOrder: z.array(z.string().trim().min(1).max(80)).min(2).max(12),
});

export const hintRequestSchema = z.object({
  stage: z.enum(['map', 'facts', 'timeline']),
  selectedMapNode: z.string().trim().max(80).nullable().optional(),
  verifiedFactIds: z.array(z.string().trim().max(80)).max(12).optional(),
  timelineOrder: z.array(z.string().trim().max(80)).max(12).optional(),
});

export const feedbackCreateSchema = z.object({
  questId: z.string().trim().max(80).nullable().optional(),
  reportType: z.enum(['fact_error', 'bug', 'feedback']).default('fact_error'),
  message: z.string().trim().min(6).max(2000),
});

export const feedbackResolveSchema = z.object({
  status: z.enum(['open', 'resolved']),
  adminNote: z.string().trim().max(500).optional(),
});

export const authoredScenarioInputSchema = z.object({
  title: z.string().trim().min(3).max(140),
  epochId: epochIdSchema.default('antiquity'),
  epochLabel: z.string().trim().min(2).max(60).optional(),
  dateSpan: z.string().trim().min(3).max(80),
  coordinates: z.string().trim().min(3).max(80),
  region: z.string().trim().min(2).max(100).optional(),
  summary: z.string().trim().max(1000).optional(),
  historicalMyth: z.string().trim().max(1000).optional(),
  sourceProvenance: z.string().trim().min(10).max(400),
  nodes: z
    .array(
      z.object({
        nodeId: z.string().trim().max(80).optional(),
        questId: z.string().trim().max(80).optional(),
        stepIndex: z.number().int().min(1).max(20).optional(),
        locationLabel: z.string().trim().min(2).max(120),
        dateLabel: z.string().trim().min(2).max(80),
        eventText: z.string().trim().min(8).max(2000),
        promptQuestion: z.string().trim().min(3).max(300),
        choices: z
          .array(
            z.object({
              choiceId: z.string().trim().min(1).max(60),
              label: z.string().trim().min(3).max(300),
              hintNote: z.string().trim().max(300).default(''),
              isOptimal: z.boolean(),
              xpReward: z.number().int().min(0).max(50),
              reputationDelta: z.number().int().min(-10).max(15),
              nextNodeId: z.string().nullable().default(null),
              outcomeNarrative: z.string().trim().min(3).max(800),
            })
          )
          .min(2)
          .max(5),
        factCard: z.object({
          eventDate: z.string().trim().min(2).max(140),
          realOutcome: z.string().trim().min(4).max(1000),
          mapUrl: z.string().trim().min(1).max(200).default('/archive-media/ptolemy_map_1482.jpg'),
          imageUrl: z.string().trim().min(1).max(200).default('/archive-media/oxy_papyrus.jpg'),
          sourceProvenance: z.string().trim().min(4).max(400),
        }),
      })
    )
    .min(1)
    .max(10),
});

export const moderateScenarioSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  moderatorNote: z.string().trim().max(400).optional(),
});

export const telemetryEventSchema = z.object({
  type: z.enum(['artifact_opened', 'quest_sealed', 'quest_started']),
  questId: z.string().trim().max(80).optional(),
});

export function checkScenarioCompleteness(
  payload: Partial<AuthoredScenarioRecord>
): SourceVerificationResult {
  const provenance = (payload.sourceProvenance || '').trim();
  const dateSpan = (payload.dateSpan || '').trim();
  const coordinates = (payload.coordinates || '').trim();
  const nodes = Array.isArray(payload.nodes) ? payload.nodes : [];

  const hasProvenance = provenance.length >= 10 && /[a-zA-Zа-яА-ЯёЁ]/.test(provenance);
  const hasDating = /\d/.test(dateSpan) && dateSpan.length >= 3;
  const hasCoordinates = /\d/.test(coordinates) && coordinates.length >= 4;
  const hasChoices =
    nodes.length > 0 &&
    nodes.every(
      (node) =>
        Array.isArray(node.choices) &&
        node.choices.length >= 2 &&
        node.choices.filter((c) => Boolean(c.isOptimal)).length === 1 &&
        Boolean(
          node.factCard?.sourceProvenance && node.factCard.sourceProvenance.trim().length >= 4
        )
    );

  const verified = hasProvenance && hasDating && hasCoordinates && hasChoices;

  return {
    verified,
    checks: {
      hasProvenance,
      hasDating,
      hasChoices,
      hasCoordinates,
    },
    message: verified
      ? 'Проверка полноты пройдена: указаны архивный фонд, датировка, числовые координаты и ровно один верный вариант для каждого узла. Сценарий направлен на модерацию.'
      : 'Требуется указать первоисточник (от 10 символов), датировку с датой, числовые координаты, источник в карточке факта и минимум 2 варианта ответа (ровно 1 верный) для каждого узла.',
  };
}

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, type ChronoAppBundle } from '../../server/app.ts';
import { createContentStore } from '../../server/contentStore.ts';
import { QUEST_CASES } from '../../src/data/quests.ts';

interface HttpResult<T = Record<string, unknown>> {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: T;
}

async function requestJson<T = Record<string, unknown>>(
  baseUrl: string,
  reqPath: string,
  options: {
    method?: string;
    token?: string;
    cookie?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
): Promise<HttpResult<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'ChronoQuest',
    ...(options.headers ?? {}),
  };
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (options.cookie) {
    headers['Cookie'] = options.cookie;
  }

  const res = await fetch(`${baseUrl}${reqPath}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: T;
  try {
    parsed = JSON.parse(text) as T;
  } catch {
    parsed = { raw: text } as unknown as T;
  }

  const outHeaders: http.IncomingHttpHeaders = {};
  res.headers.forEach((value, key) => {
    outHeaders[key] = value;
  });

  return { status: res.status, headers: outHeaders, body: parsed };
}

describe('ChronoQuest MVP Server API & Security Invariants', () => {
  let bundle: ChronoAppBundle;
  let server: http.Server;
  let baseUrl: string;
  let tempBackupDir: string;
  const content = createContentStore();

  beforeEach(async () => {
    delete process.env.STAFF_ACCESS_PASSCODE;
    delete process.env.ADMIN_ACCESS_PASSCODE;
    tempBackupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-test-'));
    bundle = createApp({
      dbPath: ':memory:',
      sessionSecret: 'vitest-ephemeral-secret-32-bytes-ok',
      disableRateLimit: true,
    });
    server = bundle.app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Failed to resolve test server address');
    }
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    bundle.db.close();
    fs.rmSync(tempBackupDir, { recursive: true, force: true });
  });

  it('exposes /api/health and security headers without X-Frame-Options', async () => {
    const res = await requestJson<{ ok: boolean; storage: string; questsLoaded: number }>(
      baseUrl,
      '/api/health'
    );
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.storage).toBe('sqlite');
    expect(res.body.questsLoaded).toBe(QUEST_CASES.length);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeUndefined();
  });

  it('strips all answer keys from public quests JSON and GET /api/quests', async () => {
    const res = await requestJson<{ quests: Array<Record<string, unknown>> }>(
      baseUrl,
      '/api/quests'
    );
    expect(res.status).toBe(200);
    expect(res.body.quests.length).toBe(QUEST_CASES.length);
    const first = res.body.quests[0] as {
      restoredTruth?: unknown;
      mapStage: Record<string, unknown>;
      factStage: Record<string, unknown>;
      timelineStage: { milestones: Array<Record<string, unknown>> };
    };
    expect(first.restoredTruth).toBeUndefined();
    expect(first.mapStage.targetNodeId).toBeUndefined();
    expect(first.mapStage.successFeedback).toBeUndefined();
    expect(first.factStage.solutions).toBeUndefined();
    for (const m of first.timelineStage.milestones) {
      expect(m.order).toBeUndefined();
      expect(m.yearLabel).toBeUndefined();
    }
  });

  it('always creates new guest sessions with player role and ignores forged privilege/XP fields', async () => {
    const res = await requestJson<{
      profile: { id: string; role: string; xp: number; solvedQuestIds: string[] };
      sessionToken: string;
    }>(baseUrl, '/api/auth/session', {
      method: 'POST',
      body: {
        userId: 'forged-admin',
        name: 'Максим',
        role: 'curator',
        xp: 99999,
        solvedQuestIds: [QUEST_CASES[0].id],
      },
    });

    expect(res.status).toBe(200);
    expect(res.body.profile.role).toBe('player');
    expect(res.body.profile.xp).toBe(75);
    expect(res.body.profile.solvedQuestIds).toEqual([]);
    expect(res.body.profile.id).not.toBe('forged-admin');
    expect(res.body.sessionToken).toBeTruthy();
  });

  it('verifies Map, Facts, Timeline & Hints server-side with diminishing retry XP', async () => {
    const sess = await requestJson<{ sessionToken: string }>(baseUrl, '/api/auth/session', {
      method: 'POST',
      body: { name: 'Хронолог' },
    });
    const token = sess.body.sessionToken;
    const fullQuest = content.getAllQuestsFull()[0];

    // Wrong map node first -> 0 XP, 1 attempt, source link returned
    const wrongNode = fullQuest.mapStage.nodes.find(
      (n) => n.id !== fullQuest.mapStage.targetNodeId
    )!;
    const badMap = await requestJson<{
      correct: boolean;
      xpAwarded: number;
      attempts: number;
      sourceUrl: string;
    }>(baseUrl, `/api/quests/${fullQuest.id}/verify-map`, {
      method: 'POST',
      token,
      body: { nodeId: wrongNode.id },
    });
    expect(badMap.status).toBe(200);
    expect(badMap.body.correct).toBe(false);
    expect(badMap.body.xpAwarded).toBe(0);
    expect(badMap.body.attempts).toBe(1);
    expect(badMap.body.sourceUrl).toBeTruthy();

    // Correct map node on 2nd attempt -> 70% of 15 = 11 XP
    const goodMap = await requestJson<{ correct: boolean; xpAwarded: number; attempts: number }>(
      baseUrl,
      `/api/quests/${fullQuest.id}/verify-map`,
      {
        method: 'POST',
        token,
        body: { nodeId: fullQuest.mapStage.targetNodeId },
      }
    );
    expect(goodMap.status).toBe(200);
    expect(goodMap.body.correct).toBe(true);
    expect(goodMap.body.xpAwarded).toBe(11);

    // Margin Hint generated server-side
    const hintRes = await requestJson<{
      hint: { stageLabel: string; headline: string; body: string; actionTip: string };
    }>(baseUrl, `/api/quests/${fullQuest.id}/hint`, {
      method: 'POST',
      token,
      body: { stage: 'facts' },
    });
    expect(hintRes.status).toBe(200);
    expect(hintRes.body.hint.stageLabel).toContain('Лист II');
    expect(hintRes.body.hint.headline).toBeTruthy();
    expect(hintRes.body.hint.body).toBeTruthy();
    expect(hintRes.body.hint.actionTip).toBeTruthy();

    // Stage II: Verify Facts on 1st attempt -> 100% of 25 = 25 XP
    const factLinks = Object.fromEntries(
      fullQuest.factStage.solutions.map((s) => [s.factId, s.causeId])
    );
    const goodFacts = await requestJson<{
      allCorrect: boolean;
      xpAwarded: number;
      insights: Array<{ factId: string; insight: string }>;
    }>(baseUrl, `/api/quests/${fullQuest.id}/verify-facts`, {
      method: 'POST',
      token,
      body: { factLinks },
    });
    expect(goodFacts.status).toBe(200);
    expect(goodFacts.body.allCorrect).toBe(true);
    expect(goodFacts.body.xpAwarded).toBe(25);
    expect(goodFacts.body.insights.length).toBe(3);

    // Stage III: Timeline wrong order -> 422 with explanation + sourceUrl
    const wrongOrder = [...fullQuest.timelineStage.milestones]
      .sort((a, b) => b.order - a.order)
      .map((m) => m.id);
    const rightOrder = [...fullQuest.timelineStage.milestones]
      .sort((a, b) => a.order - b.order)
      .map((m) => m.id);

    const badSeal = await requestJson<{
      verified: boolean;
      explanation: string;
      sourceUrl: string;
    }>(baseUrl, `/api/quests/${fullQuest.id}/seal-timeline`, {
      method: 'POST',
      token,
      body: { timelineOrder: wrongOrder },
    });
    expect(badSeal.status).toBe(422);
    expect(badSeal.body.verified).toBe(false);
    expect(badSeal.body.sourceUrl).toBeTruthy();

    // Right timeline on 2nd attempt -> 70% of 40 = 28 XP
    const goodSeal = await requestJson<{
      verified: boolean;
      xpAwarded: number;
      restoredTruth: string;
      revealedMilestoneYears: Record<string, string>;
      profile: { xp: number; solvedQuestIds: string[] };
    }>(baseUrl, `/api/quests/${fullQuest.id}/seal-timeline`, {
      method: 'POST',
      token,
      body: { timelineOrder: rightOrder },
    });
    expect(goodSeal.status).toBe(200);
    expect(goodSeal.body.verified).toBe(true);
    expect(goodSeal.body.xpAwarded).toBe(28);
    expect(goodSeal.body.restoredTruth).toBe(fullQuest.restoredTruth);
    expect(Object.keys(goodSeal.body.revealedMilestoneYears).length).toBe(
      fullQuest.timelineStage.milestones.length
    );
    expect(goodSeal.body.profile.solvedQuestIds).toContain(fullQuest.id);
    // Initial 75 + 11 + 25 + 28 = 139 XP
    expect(goodSeal.body.profile.xp).toBe(139);
  });

  it('supports email registration, login, password reset, teacher classrooms, student PIN entry, CSV export, and account deletion', async () => {
    // 1. Teacher registers via email
    const teacherReg = await requestJson<{
      profile: { id: string; role: string; classInviteCode: string | null; isRegistered: boolean };
      sessionToken: string;
    }>(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: 'teacher@chronoquest.edu',
        password: 'TeacherPassword123',
        name: 'Мария Петрова',
        role: 'curator',
        className: '10-А История',
        consentAccepted: true,
      },
    });
    expect(teacherReg.status).toBe(201);
    expect(teacherReg.body.profile.role).toBe('curator');
    expect(teacherReg.body.profile.isRegistered).toBe(true);
    const inviteCode = teacherReg.body.profile.classInviteCode!;
    expect(inviteCode).toBeTruthy();
    const teacherToken = teacherReg.body.sessionToken;

    // 2. Teacher gets owned class id
    const myClasses = await requestJson<{
      ownedClasses: Array<{ id: string; inviteCode: string }>;
    }>(baseUrl, '/api/classes/mine', { token: teacherToken });
    expect(myClasses.status).toBe(200);
    expect(myClasses.body.ownedClasses.length).toBe(1);
    const classId = myClasses.body.ownedClasses[0].id;

    // 3. Student enters class without email using inviteCode + name + PIN
    const studentEnter = await requestJson<{
      profile: { id: string; name: string; role: string; classId: string };
      sessionToken: string;
      isNewAccount: boolean;
    }>(baseUrl, '/api/auth/student-enter', {
      method: 'POST',
      body: {
        inviteCode,
        name: 'Иван Кузнецов',
        pin: '4821',
        consentAccepted: true,
      },
    });
    expect(studentEnter.status).toBe(201);
    expect(studentEnter.body.isNewAccount).toBe(true);
    expect(studentEnter.body.profile.classId).toBe(classId);
    const studentToken = studentEnter.body.sessionToken;

    // Student makes an intentional map mistake so teacher sees error hotspot
    const fullQuest = content.getAllQuestsFull()[0];
    const wrongNode = fullQuest.mapStage.nodes.find(
      (n) => n.id !== fullQuest.mapStage.targetNodeId
    )!;
    await requestJson(baseUrl, `/api/quests/${fullQuest.id}/verify-map`, {
      method: 'POST',
      token: studentToken,
      body: { nodeId: wrongNode.id },
    });

    // Re-enter with same PIN on another device -> restores same student account & progress!
    const studentReenter = await requestJson<{
      profile: { id: string };
      progressByQuest: Record<string, { mapAttempts: number }>;
      isNewAccount: boolean;
    }>(baseUrl, '/api/auth/student-enter', {
      method: 'POST',
      body: {
        inviteCode,
        name: 'Иван Кузнецов',
        pin: '4821',
        consentAccepted: true,
      },
    });
    expect(studentReenter.status).toBe(200);
    expect(studentReenter.body.isNewAccount).toBe(false);
    expect(studentReenter.body.profile.id).toBe(studentEnter.body.profile.id);
    expect(studentReenter.body.progressByQuest[fullQuest.id].mapAttempts).toBe(1);

    // Wrong PIN for existing student name in class -> 401
    const badPin = await requestJson(baseUrl, '/api/auth/student-enter', {
      method: 'POST',
      body: {
        inviteCode,
        name: 'Иван Кузнецов',
        pin: '9999',
        consentAccepted: true,
      },
    });
    expect(badPin.status).toBe(401);

    // 4. Teacher views class progress & error hotspots & downloads CSV
    const progressRes = await requestJson<{
      students: Array<{ name: string; totalAttempts: number }>;
      errorHotspots: Array<{ questId: string; stage: string; errorCount: number }>;
    }>(baseUrl, `/api/classes/${classId}/progress`, { token: teacherToken });
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.students.length).toBe(1);
    expect(progressRes.body.students[0].name).toBe('Иван Кузнецов');
    expect(progressRes.body.errorHotspots[0].stage).toBe('map');

    const csvRaw = await fetch(`${baseUrl}/api/classes/${classId}/export.csv`, {
      headers: { Authorization: `Bearer ${teacherToken}` },
    });
    expect(csvRaw.status).toBe(200);
    const csvText = await csvRaw.text();
    expect(csvText).toContain('Иван Кузнецов');

    // 5. Password reset flow for teacher
    const resetReq = await requestJson<{ ok: boolean; resetCodePreview: string }>(
      baseUrl,
      '/api/auth/request-reset',
      {
        method: 'POST',
        body: { email: 'teacher@chronoquest.edu' },
      }
    );
    expect(resetReq.status).toBe(200);
    expect(resetReq.body.resetCodePreview).toBeTruthy();

    const resetConfirm = await requestJson<{ ok: boolean }>(baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: {
        email: 'teacher@chronoquest.edu',
        resetCode: resetReq.body.resetCodePreview,
        newPassword: 'NewStrongPassword99',
      },
    });
    expect(resetConfirm.status).toBe(200);

    const loginNew = await requestJson<{ profile: { id: string } }>(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'teacher@chronoquest.edu', password: 'NewStrongPassword99' },
    });
    expect(loginNew.status).toBe(200);
    expect(loginNew.body.profile.id).toBe(teacherReg.body.profile.id);

    // 6. Student deletes account with PIN verification
    const delRes = await requestJson<{ ok: boolean }>(baseUrl, '/api/auth/account', {
      method: 'DELETE',
      token: studentToken,
      body: { passwordOrPin: '4821' },
    });
    expect(delRes.status).toBe(200);
    expect(delRes.body.ok).toBe(true);
  });

  it('supports feedback reporting, staff/admin elevation, scenario moderation notes, and admin overview', async () => {
    const playerSess = await requestJson<{ sessionToken: string }>(baseUrl, '/api/auth/session', {
      method: 'POST',
      body: { name: 'Исследователь' },
    });
    const adminSess = await requestJson<{ sessionToken: string }>(baseUrl, '/api/auth/session', {
      method: 'POST',
      body: { name: 'Админ' },
    });
    const playerToken = playerSess.body.sessionToken;
    const adminToken = adminSess.body.sessionToken;

    // Submit feedback report
    const rep = await requestJson<{ report: { id: string; status: string } }>(
      baseUrl,
      '/api/feedback',
      {
        method: 'POST',
        token: playerToken,
        body: {
          questId: QUEST_CASES[0].id,
          reportType: 'fact_error',
          message: 'Уточните, пожалуйста, датировку источника.',
        },
      }
    );
    expect(rep.status).toBe(201);
    expect(rep.body.report.status).toBe('open');

    // Non-admin blocked from admin overview
    const deniedAdmin = await requestJson(baseUrl, '/api/admin/overview', { token: playerToken });
    expect(deniedAdmin.status).toBe(403);

    // First-run claim admin passcode
    const claimAdmin = await requestJson<{ profile: { role: string } }>(
      baseUrl,
      '/api/auth/claim-staff-passcode',
      {
        method: 'POST',
        token: adminToken,
        body: { targetRole: 'admin', passcode: 'Admin2026' },
      }
    );
    expect(claimAdmin.status).toBe(200);
    expect(claimAdmin.body.profile.role).toBe('admin');

    // Admin overview sees feedback report
    const overview = await requestJson<{ reports: Array<{ id: string }> }>(
      baseUrl,
      '/api/admin/overview',
      { token: adminToken }
    );
    expect(overview.status).toBe(200);
    expect(overview.body.reports.some((r) => r.id === rep.body.report.id)).toBe(true);

    // Admin resolves feedback report
    const resolved = await requestJson<{ report: { status: string; adminNote: string } }>(
      baseUrl,
      `/api/admin/reports/${rep.body.report.id}/resolve`,
      {
        method: 'POST',
        token: adminToken,
        body: { status: 'resolved', adminNote: 'Датировка проверена по первоисточнику.' },
      }
    );
    expect(resolved.status).toBe(200);
    expect(resolved.body.report.status).toBe('resolved');
  });

  it('supports Archival ID hierarchy, name-binding for students, 30-day inactivity auto-revocation, and teacher reissue', async () => {
    // 1. Fresh DB has no admin yet
    const statusBefore = await requestJson<{
      adminExists: boolean;
      suggestedAdminCode: string;
      inactivityDaysLimit: number;
    }>(baseUrl, '/api/auth/id-status');
    expect(statusBefore.status).toBe(200);
    expect(statusBefore.body.adminExists).toBe(false);
    expect(statusBefore.body.suggestedAdminCode).toBe('ADM-0001');
    expect(statusBefore.body.inactivityDaysLimit).toBe(30);

    // 2. First-run bootstrap of Supreme Admin (ADM-0001)
    const adminBoot = await requestJson<{
      profile: { id: string; role: string; archiveIdCode: string };
      sessionToken: string;
    }>(baseUrl, '/api/auth/bootstrap-admin', {
      method: 'POST',
      body: { name: 'Главный хранитель', password: 'AdminStrongPassword2026' },
    });
    expect(adminBoot.status).toBe(201);
    expect(adminBoot.body.profile.role).toBe('admin');
    expect(adminBoot.body.profile.archiveIdCode).toBe('ADM-0001');
    const adminToken = adminBoot.body.sessionToken;

    // Second bootstrap attempt must fail with 409
    const secondBoot = await requestJson(baseUrl, '/api/auth/bootstrap-admin', {
      method: 'POST',
      body: { name: 'Самозванец', password: 'OtherPassword123' },
    });
    expect(secondBoot.status).toBe(409);

    // 3. Admin issues Teacher (TCH-0101) & Historian (HIS-0201) IDs
    const staffIssue = await requestJson<{
      issued: Array<{
        record: { id: string; code: string; role: string };
        initialPassword: string;
      }>;
    }>(baseUrl, '/api/archive-ids/issue', {
      method: 'POST',
      token: adminToken,
      body: { role: 'curator', count: 1, password: 'TeacherPass99' },
    });
    expect(staffIssue.status).toBe(201);
    const teacherSlip = staffIssue.body.issued[0];
    expect(teacherSlip.record.code).toBe('TCH-0101');
    expect(teacherSlip.record.role).toBe('curator');

    const histIssue = await requestJson<{
      issued: Array<{
        record: { id: string; code: string; role: string };
        initialPassword: string;
      }>;
    }>(baseUrl, '/api/archive-ids/issue', {
      method: 'POST',
      token: adminToken,
      body: { role: 'historian', count: 1, password: 'HistorianPass99' },
    });
    expect(histIssue.status).toBe(201);
    expect(histIssue.body.issued[0].record.code).toBe('HIS-0201');

    // 4. Teacher logs in with TCH-0101 + password + name
    const teacherLogin = await requestJson<{
      profile: { id: string; role: string; archiveIdCode: string; name: string };
      sessionToken: string;
    }>(baseUrl, '/api/auth/id-login', {
      method: 'POST',
      body: {
        code: 'TCH-0101',
        password: 'TeacherPass99',
        name: 'Елена Соколова',
        roleHint: 'curator',
      },
    });
    expect(teacherLogin.status).toBe(201);
    expect(teacherLogin.body.profile.role).toBe('curator');
    expect(teacherLogin.body.profile.archiveIdCode).toBe('TCH-0101');
    const teacherToken = teacherLogin.body.sessionToken;

    // Teacher is blocked (403) from issuing curator/historian/admin IDs
    const forbiddenStaffIssue = await requestJson(baseUrl, '/api/archive-ids/issue', {
      method: 'POST',
      token: teacherToken,
      body: { role: 'admin', count: 1 },
    });
    expect(forbiddenStaffIssue.status).toBe(403);

    // 5. Teacher creates a class and issues a Student ID (UCH-1001)
    const clsRes = await requestJson<{ classroom: { id: string } }>(baseUrl, '/api/classes', {
      method: 'POST',
      token: teacherToken,
      body: { name: '7-Б · История' },
    });
    expect(clsRes.status).toBe(201);

    const studentIssue = await requestJson<{
      issued: Array<{
        record: { id: string; code: string; idNumber: number };
        initialPassword: string;
      }>;
    }>(baseUrl, '/api/archive-ids/issue', {
      method: 'POST',
      token: teacherToken,
      body: {
        role: 'player',
        count: 1,
        classId: clsRes.body.classroom.id,
        password: '482910',
      },
    });
    expect(studentIssue.status).toBe(201);
    const studentSlip = studentIssue.body.issued[0];
    expect(studentSlip.record.code).toBe('UCH-1001');
    expect(studentSlip.record.idNumber).toBe(1001);

    // 6. Student first login binds UCH-1001 permanently to "Артём Смирнов"
    const studentClaim = await requestJson<{
      profile: { id: string; name: string; role: string; archiveIdCode: string };
      sessionToken: string;
      isFirstClaim: boolean;
    }>(baseUrl, '/api/auth/id-login', {
      method: 'POST',
      body: {
        code: 'UCH-1001',
        password: '482910',
        name: 'Артём Смирнов',
        roleHint: 'player',
        consentAccepted: true,
      },
    });
    expect(studentClaim.status).toBe(201);
    expect(studentClaim.body.isFirstClaim).toBe(true);
    expect(studentClaim.body.profile.name).toBe('Артём Смирнов');
    expect(studentClaim.body.profile.archiveIdCode).toBe('UCH-1001');

    // Another student name cannot hijack the already-bound UCH-1001
    const otherStudentAttempt = await requestJson(baseUrl, '/api/auth/id-login', {
      method: 'POST',
      body: {
        code: '1001',
        password: '482910',
        name: 'Денис Волков',
        roleHint: 'player',
      },
    });
    expect(otherStudentAttempt.status).toBe(403);

    // Same student can log in using just numeric shorthand "1001"
    const shorthandLogin = await requestJson<{
      profile: { id: string; name: string };
      isFirstClaim: boolean;
    }>(baseUrl, '/api/auth/id-login', {
      method: 'POST',
      body: {
        code: '1001',
        password: '482910',
        name: 'Артём Смирнов',
        roleHint: 'player',
      },
    });
    expect(shorthandLogin.status).toBe(200);
    expect(shorthandLogin.body.isFirstClaim).toBe(false);
    expect(shorthandLogin.body.profile.id).toBe(studentClaim.body.profile.id);

    // 7. Simulate 31 days of inactivity -> student ID is automatically revoked
    const staleDate = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
    bundle.db.sqlite
      .prepare('UPDATE archive_ids SET last_login_at = ? WHERE id = ?')
      .run(staleDate, studentSlip.record.id);

    const expiredLogin = await requestJson<{ error: string; revokedReason: string }>(
      baseUrl,
      '/api/auth/id-login',
      {
        method: 'POST',
        body: {
          code: 'UCH-1001',
          password: '482910',
          name: 'Артём Смирнов',
          roleHint: 'player',
        },
      }
    );
    expect(expiredLogin.status).toBe(403);
    expect(expiredLogin.body.revokedReason).toBe('inactivity_30d');

    // 8. Teacher reissues the revoked ID with a new password and student can claim it again
    const reissueRes = await requestJson<{
      record: { status: string; code: string };
      newPassword: string;
    }>(baseUrl, `/api/archive-ids/${studentSlip.record.id}/reissue`, {
      method: 'POST',
      token: teacherToken,
      body: { resetBinding: true },
    });
    expect(reissueRes.status).toBe(200);
    expect(reissueRes.body.record.status).toBe('available');
    expect(reissueRes.body.newPassword).toBeTruthy();

    const reclaimedLogin = await requestJson<{
      profile: { name: string; archiveIdCode: string };
      isFirstClaim: boolean;
    }>(baseUrl, '/api/auth/id-login', {
      method: 'POST',
      body: {
        code: 'UCH-1001',
        password: reissueRes.body.newPassword,
        name: 'Артём Смирнов',
        roleHint: 'player',
        consentAccepted: true,
      },
    });
    expect(reclaimedLogin.status).toBe(201);
    expect(reclaimedLogin.body.isFirstClaim).toBe(true);
    expect(reclaimedLogin.body.profile.archiveIdCode).toBe('UCH-1001');
  });

  it('rejects unauthenticated access (401), neutralizes SQL injection payloads, and responds within <1s NFR SLA', async () => {
    // 1. Unauthenticated access to protected routes -> 401
    const noTokenArchive = await requestJson(baseUrl, '/api/archive-ids');
    expect(noTokenArchive.status).toBe(401);

    const noTokenVerify = await requestJson(
      baseUrl,
      `/api/quests/${QUEST_CASES[0].id}/verify-map`,
      {
        method: 'POST',
        body: { nodeId: QUEST_CASES[0].mapStage.nodes[0].id },
      }
    );
    expect(noTokenVerify.status).toBe(401);

    // 2. SQL injection probe in login / id-login -> safely rejected without SQL error or bypass
    const sqliLogin = await requestJson(baseUrl, '/api/auth/id-login', {
      method: 'POST',
      body: {
        code: "' OR 1=1 --",
        password: "' OR '1'='1",
        name: "'; DROP TABLE archive_ids; --",
        roleHint: 'admin',
      },
    });
    expect(sqliLogin.status).toBe(401);

    // Confirm DB table still intact
    const healthAfterSqli = await requestJson<{ ok: boolean }>(baseUrl, '/api/health');
    expect(healthAfterSqli.status).toBe(200);
    expect(healthAfterSqli.body.ok).toBe(true);

    // 3. NFR Latency check (< 1000 ms for core GET endpoints)
    const start = performance.now();
    const questsRes = await requestJson(baseUrl, '/api/quests');
    const elapsedMs = performance.now() - start;
    expect(questsRes.status).toBe(200);
    expect(elapsedMs).toBeLessThan(1000);
  });
});

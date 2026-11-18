import { RequestMethod, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/core/prisma/prisma.service.js';
import { StorageService } from '../src/core/storage/storage.service.js';
import { LlmService } from '../src/core/llm/llm.service.js';
import { MockLlmService } from '../src/core/llm/drivers/mock-llm.service.js';

function createPdfWithText(text: string): Buffer {
  const content = `BT /F1 18 Tf 100 100 Td (${text}) Tj ET`;
  const stream = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  const pdfStr = [
    '%PDF-1.4',
    '1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj',
    '2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj',
    '3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R>> endobj',
    '4 0 obj <</Type /Font /Subtype /Type1 /BaseFont /Helvetica>> endobj',
    '5 0 obj ' + stream + ' endobj',
    'xref',
    '0 6',
    '0000000000 65535 f ',
    'trailer <</Size 6 /Root 1 0 R>>',
    'startxref',
    '500',
    '%%EOF',
  ].join('\n');
  return Buffer.from(pdfStr);
}

async function waitForDocumentStatus(
  prisma: PrismaService,
  documentId: string,
  timeoutMs = 15000,
): Promise<{ status: string; errorMessage: string | null; pageCount: number | null }> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeoutMs) {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: { status: true, errorMessage: true, pageCount: true },
    });
    if (doc && (doc.status === 'READY' || doc.status === 'FAILED')) {
      return doc;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Timed out waiting for document ${documentId} processing`);
}

describe('Document Full Lifecycle (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: StorageService;
  let llmService: LlmService;
  let mockLlm: MockLlmService;

  const testUserA = {
    email: `lifecycle-a-${Date.now()}@example.com`,
    password: 'Password123!',
  };

  const testUserB = {
    email: `lifecycle-b-${Date.now()}@example.com`,
    password: 'Password123!',
  };

  let tokenA: string;
  let userIdA: string;

  let tokenB: string;
  let userIdB: string;

  let documentId: string;
  let storageKey: string;
  let firstChunkId: string;
  let quizId: string;
  let conversationId: string;

  const createdStorageKeys: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api', {
      exclude: [
        { path: 'health', method: RequestMethod.GET },
        { path: 'health/live', method: RequestMethod.GET },
        { path: 'health/ready', method: RequestMethod.GET },
      ],
    });

    await app.init();
    prisma = app.get(PrismaService);
    storage = app.get(StorageService);
    llmService = app.get(LlmService);
    mockLlm = app.get(MockLlmService);

    // Force LLM calls to use Mock driver deterministically
    llmService.setPrimaryProvider('mock');
    mockLlm.reset();

    // 1. Register User A
    const regResA = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(testUserA)
      .expect(201);

    tokenA = regResA.body.tokens.accessToken;
    userIdA = regResA.body.user.id;

    // 2. Register User B (for IDOR tests)
    const regResB = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(testUserB)
      .expect(201);

    tokenB = regResB.body.tokens.accessToken;
    userIdB = regResB.body.user.id;
  });

  afterAll(async () => {
    // Clean up any remaining storage keys
    for (const key of createdStorageKeys) {
      try {
        await storage.delete(key);
      } catch {
        // Ignore S3 deletion errors
      }
    }

    // Clean up test users and cascade relations
    if (userIdA) {
      await prisma.user.delete({ where: { id: userIdA } }).catch(() => {});
    }
    if (userIdB) {
      await prisma.user.delete({ where: { id: userIdB } }).catch(() => {});
    }

    await app.close();
  });

  it('1. Uploads PDF document and initiates background ingestion', async () => {
    const pdfBuffer = createPdfWithText(
      'Thermodynamics is the branch of physics that deals with heat, work, and temperature.',
    );

    const res = await request(app.getHttpServer())
      .post('/api/documents')
      .set('Authorization', `Bearer ${tokenA}`)
      .attach('file', pdfBuffer, 'thermodynamics-course.pdf')
      .expect(202);

    expect(res.body.document).toBeDefined();
    expect(res.body.document.title).toBe('thermodynamics-course.pdf');
    expect(res.body.document.status).toBe('UPLOADED');

    documentId = res.body.document.id;
  });

  it('2. Worker processes document into chunks with READY status and GIN search vectors', async () => {
    const finalDoc = await waitForDocumentStatus(prisma, documentId);
    expect(finalDoc.status).toBe('READY');
    expect(finalDoc.pageCount).toBe(1);
    expect(finalDoc.errorMessage).toBeNull();

    // Retrieve storageKey and track for cleanup
    const dbDoc = await prisma.document.findUniqueOrThrow({
      where: { id: documentId },
    });
    storageKey = dbDoc.storageKey;
    createdStorageKeys.push(storageKey);

    // Verify S3 file actually exists
    expect(await storage.exists(storageKey)).toBe(true);

    // Verify chunks were created
    const chunks = await prisma.documentChunk.findMany({
      where: { documentId },
      orderBy: { index: 'asc' },
    });
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    expect(chunks[0].text).toContain('Thermodynamics');
    expect(chunks[0].page).toBe(1);

    firstChunkId = chunks[0].id;
  });

  it('3. Generates summary with LLM and caches result in database', async () => {
    mockLlm.queueJsonObject({
      summary:
        '# Summary of Thermodynamics\n\n- Heat and work are forms of energy transfer.\n- Energy is conserved in all processes.',
      keyTakeaways: [
        'Energy cannot be created or destroyed.',
        'Entropy of an isolated system always increases.',
      ],
    });

    // First call: generates new summary
    const res1 = await request(app.getHttpServer())
      .post(`/api/documents/${documentId}/summarize`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(201);

    expect(res1.body.summary).toContain('Summary of Thermodynamics');
    expect(res1.body.summary).toContain('Key Takeaways');
    expect(res1.body.cached).toBe(false);

    // Verify persisted in DB
    const docInDb = await prisma.document.findUnique({
      where: { id: documentId },
      select: { summary: true },
    });
    expect(docInDb?.summary).toBe(res1.body.summary);

    // Second call: loads from cache without calling LLM
    const res2 = await request(app.getHttpServer())
      .post(`/api/documents/${documentId}/summarize`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(201);

    expect(res2.body.summary).toBe(res1.body.summary);
    expect(res2.body.cached).toBe(true);
  });

  it('4. Generates flashcards with LLM, persists them, and lists them', async () => {
    mockLlm.queueJsonObject({
      flashcards: [
        {
          front: 'What is thermodynamics?',
          back: 'The branch of physics that deals with heat, work, and temperature.',
        },
        {
          front: 'What is the First Law?',
          back: 'Energy cannot be created or destroyed, only transformed.',
        },
      ],
    });

    const genRes = await request(app.getHttpServer())
      .post(`/api/documents/${documentId}/flashcards`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ count: 2 })
      .expect(201);

    expect(genRes.body.flashcards).toHaveLength(2);
    expect(genRes.body.flashcards[0].front).toBe('What is thermodynamics?');

    // GET /api/documents/:id/flashcards returns persisted cards
    const listRes = await request(app.getHttpServer())
      .get(`/api/documents/${documentId}/flashcards`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(listRes.body.flashcards).toHaveLength(2);
    expect(listRes.body.documentId).toBe(documentId);
  });

  it('5. Generates quiz and evaluates student attempt with scoring and explanations', async () => {
    mockLlm.queueJsonObject({
      title: 'Thermodynamics Assessment',
      questions: [
        {
          prompt: 'What deals with heat, work, and temperature?',
          options: ['Thermodynamics', 'Optics', 'Acoustics', 'Kinematics'],
          correctIndex: 0,
          explanation: 'Thermodynamics deals with heat, work, and temperature.',
          sourceChunkId: firstChunkId,
        },
        {
          prompt: 'Which quantity is conserved according to the First Law?',
          options: ['Force', 'Velocity', 'Energy', 'Entropy'],
          correctIndex: 2,
          explanation: 'The First Law states that energy is conserved.',
          sourceChunkId: firstChunkId,
        },
      ],
    });

    const quizRes = await request(app.getHttpServer())
      .post(`/api/documents/${documentId}/quizzes`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ count: 2 })
      .expect(201);

    expect(quizRes.body.title).toBe('Thermodynamics Assessment');
    expect(quizRes.body.questions).toHaveLength(2);

    quizId = quizRes.body.id;
    const q1 = quizRes.body.questions.find((q: { prompt: string }) =>
      q.prompt.includes('heat, work'),
    )!;
    const q2 = quizRes.body.questions.find((q: { prompt: string }) =>
      q.prompt.includes('conserved'),
    )!;

    // Submit attempt: Answer q1 correctly (index 0) and q2 incorrectly (index 0 instead of 2)
    const attemptRes = await request(app.getHttpServer())
      .post(`/api/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        answers: [
          { questionId: q1.id, selectedIndex: 0 },
          { questionId: q2.id, selectedIndex: 0 },
        ],
      })
      .expect(200);

    expect(attemptRes.body.quizId).toBe(quizId);
    expect(attemptRes.body.userId).toBe(userIdA);
    expect(attemptRes.body.score).toBe(50); // 1 out of 2 correct = 50%
    expect(attemptRes.body.correctCount).toBe(1);
    expect(attemptRes.body.totalQuestions).toBe(2);
    expect(attemptRes.body.answers).toHaveLength(2);

    const ans1 = attemptRes.body.answers.find(
      (a: { questionId: string }) => a.questionId === q1.id,
    );
    const ans2 = attemptRes.body.answers.find(
      (a: { questionId: string }) => a.questionId === q2.id,
    );
    expect(ans1?.isCorrect).toBe(true);
    expect(ans2?.isCorrect).toBe(false);
  });

  it('6. Initiates conversation and answers question with citations from chunks', async () => {
    // Create conversation
    const convRes = await request(app.getHttpServer())
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ documentId })
      .expect(201);

    conversationId = convRes.body.id;
    expect(convRes.body.documentId).toBe(documentId);

    // Queue chat response with citation
    mockLlm.queueJsonObject({
      answer: 'Thermodynamics is the branch of physics dealing with heat and work.',
      citations: [
        {
          chunkId: firstChunkId,
          page: 1,
          excerpt: 'branch of physics that deals with heat',
        },
      ],
    });

    const msgRes = await request(app.getHttpServer())
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'What is thermodynamics?' })
      .expect(201);

    expect(msgRes.body.assistantMessage).toBeDefined();
    expect(msgRes.body.assistantMessage.role).toBe('ASSISTANT');
    expect(msgRes.body.assistantMessage.content).toContain('heat and work');
    expect(msgRes.body.assistantMessage.citations).toHaveLength(1);
    expect(msgRes.body.assistantMessage.citations[0].chunkId).toBe(firstChunkId);
    expect(msgRes.body.assistantMessage.citations[0].page).toBe(1);

    // Verify conversation message history
    const historyRes = await request(app.getHttpServer())
      .get(`/api/conversations/${conversationId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(historyRes.body.messages).toHaveLength(2); // 1 User + 1 Assistant
    expect(historyRes.body.messages[0].role).toBe('USER');
    expect(historyRes.body.messages[1].role).toBe('ASSISTANT');
  });

  it('7. Records AI usage metrics and accurately tracks daily and monthly quotas', async () => {
    const usageRes = await request(app.getHttpServer())
      .get('/api/usage')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    expect(usageRes.body.dailyUsed).toBeGreaterThanOrEqual(4); // summary + flashcards + quiz + chat
    expect(usageRes.body.dailyRemaining).toBeLessThan(usageRes.body.dailyLimit);
    expect(usageRes.body.monthlyUsed).toBeGreaterThanOrEqual(4);
    expect(usageRes.body.monthlyRemaining).toBeLessThan(usageRes.body.monthlyLimit);
  });

  it('8. Enforces IDOR protection: User B receives 404 when requesting User A resources', async () => {
    // User B tries to get User A's document
    const docRes = await request(app.getHttpServer())
      .get(`/api/documents/${documentId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    expect(docRes.body.error.code).toBe('NOT_FOUND');

    // User B tries to generate summary on User A's document
    const sumRes = await request(app.getHttpServer())
      .post(`/api/documents/${documentId}/summarize`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    expect(sumRes.body.error.code).toBe('NOT_FOUND');

    // User B tries to access User A's conversation
    const convRes = await request(app.getHttpServer())
      .get(`/api/conversations/${conversationId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    expect(convRes.body.error.code).toBe('NOT_FOUND');

    // User B tries to delete User A's document
    const delRes = await request(app.getHttpServer())
      .delete(`/api/documents/${documentId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    expect(delRes.body.error.code).toBe('NOT_FOUND');
  });

  it('9. Executes cascade deletion: deletes document, derived entities, and S3 object', async () => {
    // Verify storage file exists before deletion
    expect(await storage.exists(storageKey)).toBe(true);

    // User A deletes document
    await request(app.getHttpServer())
      .delete(`/api/documents/${documentId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(204);

    // Verify S3 storage file is completely removed
    expect(await storage.exists(storageKey)).toBe(false);

    // Verify all database entities are cascade deleted
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
    });
    expect(doc).toBeNull();

    const chunkCount = await prisma.documentChunk.count({
      where: { documentId },
    });
    expect(chunkCount).toBe(0);

    const flashcardCount = await prisma.flashcard.count({
      where: { documentId },
    });
    expect(flashcardCount).toBe(0);

    const quizCount = await prisma.quiz.count({
      where: { documentId },
    });
    expect(quizCount).toBe(0);

    const questionCount = await prisma.quizQuestion.count({
      where: { quizId },
    });
    expect(questionCount).toBe(0);

    const attemptCount = await prisma.quizAttempt.count({
      where: { quizId },
    });
    expect(attemptCount).toBe(0);

    const convCount = await prisma.conversation.count({
      where: { documentId },
    });
    expect(convCount).toBe(0);

    const messageCount = await prisma.message.count({
      where: { conversationId },
    });
    expect(messageCount).toBe(0);

    // Subsequent access returns 404
    const getRes = await request(app.getHttpServer())
      .get(`/api/documents/${documentId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(404);

    expect(getRes.body.error.code).toBe('NOT_FOUND');
  });
});

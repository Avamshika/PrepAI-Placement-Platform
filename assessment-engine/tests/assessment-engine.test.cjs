'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validateQuestion, validateCatalog, questionContentDigest, isDiagnosticEligible } = require('../catalog.cjs');
const { scoreResponse, validateResponse, InvalidResponseError, UnsupportedResponseTypeError } = require('../scoring.cjs');
const { EVIDENCE_STATES, validateEvidencePolicy, classifyEvidence, UnconfiguredEvidencePolicyError } = require('../evidence-policy.cjs');
const { questions, answerKeys } = require('../test-fixtures/synthetic-percentages.cjs');

const root = path.resolve(__dirname, '..', '..');
const taxonomy = JSON.parse(fs.readFileSync(path.join(root, 'main/assessment/taxonomy.json'), 'utf8'));
const evidencePolicy = JSON.parse(fs.readFileSync(path.join(root, 'main/assessment/evidence-policy.json'), 'utf8'));
const clone = (value) => JSON.parse(JSON.stringify(value));
const privateKeyFor = (question) => answerKeys[question.scoring.answerKeyRef];
const trustedPublication = (question, reviewerId = question.review.reviewerId) => ({
  questionId: question.questionId, questionVersion: question.version, reviewerId,
  contentDigest: questionContentDigest(question),
  reviewApproved: true, sourceVerified: true, licenseVerified: true, contentValidated: true
});
// In-memory mock of a separately trusted content registry; no real source,
// license, reviewer, or approval is claimed by this test-only value.
const candidateWithMockAttestation = (question) => {
  const candidate = clone(question);
  candidate.status = 'PUBLISHED';
  candidate.publicationStatus = 'PUBLISHED';
  candidate.review = { status: 'APPROVED', reviewerId: 'mock-reviewer-not-real', reviewDate: '2025-01-01' };
  candidate.source = { kind: 'EXTERNAL', citation: 'MOCK TEST METADATA ONLY', url: null };
  candidate.license = { status: 'VERIFIED', identifier: 'MOCK TEST METADATA ONLY' };
  candidate.workedExampleRefs = ['mock:test-example'];
  candidate.resourceRefs = ['mock:test-resource'];
  return candidate;
};

test('synthetic fixtures validate, are unpublished, and use distinct variant families', () => {
  assert.deepEqual(validateCatalog(questions, taxonomy), []);
  assert.equal(questions.length, 4);
  assert.ok(questions.every((question) => question.source.kind === 'SYNTHETIC_TEST_ONLY'));
  assert.ok(questions.every((question) => question.status === 'DRAFT' && question.publicationStatus === 'UNPUBLISHED'));
  assert.equal(new Set(questions.map((question) => question.variantFamilyId)).size, questions.length);
  assert.deepEqual(new Set(questions.map((question) => question.difficulty)), new Set(['EASY', 'MEDIUM', 'HARD']));
  assert.ok(questions.some((question) => question.topicId === 'apt.quant.percent-change'));
  assert.ok(questions.some((question) => question.topicId === 'apt.quant.reverse-percentage'));
  for (const question of questions) {
    const key = privateKeyFor(question);
    assert.equal(key.questionId, question.questionId);
    assert.equal(key.questionVersion, question.version);
    assert.equal(key.answerKeyRef, question.scoring.answerKeyRef);
    assert.equal(key.validatorVersion, question.scoring.validatorVersion);
  }
});

test('schema validation reports missing required fields and invalid topic references', () => {
  const missing = clone(questions[0]);
  delete missing.explanation;
  assert.ok(validateQuestion(missing, taxonomy).some((error) => /explanation/.test(error)));
  const invalidTopic = clone(questions[0]);
  invalidTopic.topicId = 'apt.quant.not-a-topic';
  assert.ok(validateQuestion(invalidTopic, taxonomy).some((error) => /unknown topic reference/.test(error)));
});

test('catalog validation detects duplicate immutable versions and malformed versions', () => {
  const duplicate = clone(questions[1]);
  duplicate.questionId = questions[0].questionId;
  assert.ok(validateCatalog([questions[0], duplicate], taxonomy).some((error) => /duplicate questionId\/version/.test(error)));
  const revisedVersion = { ...clone(questions[0]), version: '1.1.0' };
  assert.deepEqual(validateCatalog([questions[0], revisedVersion], taxonomy), []);
  const badVersion = clone(questions[0]);
  badVersion.version = 'v1';
  assert.ok(validateQuestion(badVersion, taxonomy).some((error) => /version/.test(error)));
});

test('draft, in-review, retired and invalidated items cannot become diagnostic eligible', () => {
  const published = candidateWithMockAttestation(questions[0]);
  const key = privateKeyFor(published);
  assert.equal(isDiagnosticEligible(published, taxonomy, key, () => trustedPublication(published)), true, 'mock trusted registry accepts the valid published test record');
  for (const status of ['DRAFT', 'IN_REVIEW', 'RETIRED', 'INVALIDATED']) {
    const candidate = clone(published);
    candidate.status = status;
    assert.equal(isDiagnosticEligible(candidate, taxonomy, key, () => trustedPublication(candidate)), false, `${status} cannot enter a new form`);
  }
  assert.equal(isDiagnosticEligible(questions[0], taxonomy, privateKeyFor(questions[0]), () => trustedPublication(questions[0])), false, 'the actual synthetic fixture remains ineligible');
});

test('metadata fields alone do not authenticate provenance or review', () => {
  const item = clone(questions[0]);
  item.status = 'PUBLISHED';
  item.publicationStatus = 'PUBLISHED';
  item.review = { status: 'APPROVED', reviewerId: 'typed-reviewer-id', reviewDate: '2025-01-01' };
  item.source = { kind: 'ORIGINAL_AUTHORED', citation: 'forged test metadata only', url: null };
  item.license = { status: 'VERIFIED', identifier: 'forged-test-license' };
  item.workedExampleRefs = ['test:example'];
  item.resourceRefs = ['test:resource'];
  assert.equal(isDiagnosticEligible(item, taxonomy, privateKeyFor(item)), false);
  assert.equal(isDiagnosticEligible(item, taxonomy, privateKeyFor(item), () => null), false);
  assert.equal(isDiagnosticEligible(item, taxonomy, privateKeyFor(item), () => trustedPublication(item, 'somebody-else')), false);
});

test('missing source, license, trusted review attestation, or answer key is rejected', () => {
  const item = clone(questions[0]);
  item.status = 'PUBLISHED';
  item.publicationStatus = 'PUBLISHED';
  item.review = { status: 'APPROVED', reviewerId: 'reviewer-test-only', reviewDate: '2025-01-01' };
  item.source = { kind: 'ORIGINAL_AUTHORED', citation: 'test-only fake metadata', url: null };
  item.license = { status: 'VERIFIED', identifier: 'test-only fake metadata' };
  item.workedExampleRefs = ['test:example'];
  item.resourceRefs = ['test:resource'];
  const verify = () => trustedPublication(item, item.review.reviewerId);
  assert.equal(isDiagnosticEligible(item, taxonomy, null, verify), false);
  assert.equal(isDiagnosticEligible({ ...item, source: null }, taxonomy, privateKeyFor(questions[0]), verify), false);
  assert.equal(isDiagnosticEligible({ ...item, license: null }, taxonomy, privateKeyFor(questions[0]), verify), false);
  assert.equal(isDiagnosticEligible(item, taxonomy, privateKeyFor(questions[0])), false, 'no trusted attestation provider means no eligibility');
});

test('missing keys and question/validator version mismatches are rejected', () => {
  const item = clone(questions[0]);
  const key = privateKeyFor(item);
  assert.throws(() => scoreResponse(item, null, '100'), /Private answer key/);
  assert.throws(() => scoreResponse(item, { ...key, questionVersion: '0.9.0' }, '100'), /does not match/);
  assert.throws(() => scoreResponse(item, { ...key, answerKeyRef: 'another-key' }, '100'), /does not match/);
  assert.throws(() => scoreResponse(item, { ...key, validatorVersion: '9.9.9' }, '100'), /does not match/);
  assert.equal(isDiagnosticEligible(item, taxonomy, { ...key, questionVersion: '0.9.0' }, () => trustedPublication(item, item.review.reviewerId)), false);
});

test('trusted publication attestation is bound to the exact version content digest', () => {
  const original = clone(questions[0]);
  const attestation = trustedPublication(original);
  const edited = { ...original, prompt: `${original.prompt} altered after review` };
  assert.notEqual(questionContentDigest(original), questionContentDigest(edited));
  assert.equal(isDiagnosticEligible(edited, taxonomy, privateKeyFor(original), () => attestation), false);
});

test('valid synthetic keys score percentage increase, decrease and reverse percentage responses', () => {
  const expected = ['100', '204', '300', '180'];
  questions.forEach((question, index) => {
    assert.equal(scoreResponse(question, privateKeyFor(question), expected[index]), 'CORRECT');
    assert.equal(scoreResponse(question, privateKeyFor(question), '0'), 'INCORRECT');
  });
});

test('numeric decimal comparison is exact and avoids floating-point equality errors', () => {
  const q = questions[0];
  const key = { ...privateKeyFor(q), value: '0.3' };
  assert.equal(scoreResponse(q, key, '0.300'), 'CORRECT');
  assert.equal(scoreResponse(q, key, '.30'), 'CORRECT');
  assert.equal(scoreResponse(q, key, '0.3000000001'), 'INCORRECT');
  assert.equal(scoreResponse(q, { ...key, value: '0.1' }, '0.1000000000000000000000001'), 'INCORRECT');
});

test('negative values, leading zeros, and very large decimals normalize exactly', () => {
  const q = questions[0];
  const key = { ...privateKeyFor(q), value: '-00000123.4500' };
  assert.equal(scoreResponse(q, key, '-123.45'), 'CORRECT');
  assert.equal(scoreResponse(q, { ...key, value: '0000007.500' }, '7.5'), 'CORRECT');
  const veryLarge = '9'.repeat(100) + '.12500';
  assert.equal(scoreResponse(q, { ...key, value: veryLarge }, '0' + '9'.repeat(100) + '.125'), 'CORRECT');
  assert.equal(scoreResponse(q, { ...key, value: '-' + veryLarge }, veryLarge), 'INCORRECT');
});

test('malformed numeric inputs are rejected rather than scored incorrect', () => {
  const question = questions[0];
  for (const value of ['', ' ', '1e2', '1,000', 'NaN', 'Infinity', '0x10', '.', '+', '--1', '1.2.3', '1'.repeat(129), 100, null]) {
    assert.throws(() => validateResponse(question, value), InvalidResponseError, String(value));
  }
});

test('supported option IDs validate and unsupported response types fail explicitly', () => {
  const choice = {
    questionId: 'test.choice', version: '1.0.0', questionType: 'SINGLE_CHOICE', responseFormat: 'OPTION_ID',
    options: [{ id: 'a' }, { id: 'b' }], scoring: { validatorId: 'choice-exact', validatorVersion: '1.0.0', answerKeyRef: 'choice-key' }
  };
  const choiceKey = { questionId: choice.questionId, questionVersion: choice.version, answerKeyRef: 'choice-key', validatorId: 'choice-exact', validatorVersion: '1.0.0', value: 'b' };
  assert.equal(validateResponse(choice, 'a'), true);
  assert.equal(scoreResponse(choice, choiceKey, 'b'), 'CORRECT');
  assert.throws(() => validateResponse(choice, 'c'), InvalidResponseError);
  assert.throws(() => scoreResponse({ questionType: 'FREE_TEXT', responseFormat: 'TEXT' }, {}, 'x'), UnsupportedResponseTypeError);
  assert.throws(() => scoreResponse({ questionType: 'NUMERIC', responseFormat: 'FLOAT' }, {}, '2'), UnsupportedResponseTypeError);
  for (const malformedOptions of [[{ id: '' }, { id: 'b' }], [{ id: 'has space' }, { id: 'b' }], [{ id: 'a' }, { id: 'a' }]]) {
    assert.throws(() => scoreResponse({ ...choice, options: malformedOptions }, choiceKey, 'a'), InvalidResponseError);
  }
  assert.throws(() => scoreResponse(choice, { ...choiceKey, value: 'bad id!' }, 'bad id!'), InvalidResponseError);
});

test('scoring does not award partial credit and does not accept client score fields', () => {
  const question = questions[0];
  assert.equal(scoreResponse(question, privateKeyFor(question), '99.99'), 'INCORRECT');
  assert.equal(scoreResponse.length, 3);
});

test('evidence policy exposes states but cannot classify before reviewed thresholds exist', () => {
  assert.deepEqual(evidencePolicy.states, EVIDENCE_STATES);
  assert.equal(evidencePolicy.status, 'UNCONFIGURED');
  assert.equal(evidencePolicy.thresholds, null);
  assert.throws(() => validateEvidencePolicy(evidencePolicy), UnconfiguredEvidencePolicyError);
  assert.throws(() => classifyEvidence([]), UnconfiguredEvidencePolicyError);
});

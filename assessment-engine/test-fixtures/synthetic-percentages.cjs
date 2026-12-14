'use strict';

// Test-only content. These items are synthetic, unreviewed, unpublished, and not diagnostic material.
const questions = [
  {
    questionId: 'aptq.percent-change.synthetic-increase-001', version: '1.0.0',
    moduleId: 'apt.quant.percentages', topicId: 'apt.quant.percent-change',
    questionType: 'NUMERIC', difficulty: 'EASY',
    prompt: 'SYNTHETIC TEST ONLY: Increase 80 by 25%. Enter the resulting value.',
    responseFormat: 'DECIMAL_STRING', expectedTimeSeconds: null,
    prerequisiteIds: [], variantFamilyId: 'synthetic-increase-family-a',
    explanation: 'SYNTHETIC TEST EXPLANATION: 25% of 80 is 20; 80 + 20 = 100.',
    workedExampleRefs: [], resourceRefs: [],
    applicability: { academicStages: [], branches: [], roles: [] },
    source: { kind: 'SYNTHETIC_TEST_ONLY', citation: null, url: null },
    license: { status: 'NOT_ASSESSED', identifier: null },
    status: 'DRAFT', review: { status: 'NOT_REVIEWED', reviewerId: null, reviewDate: null },
    publicationStatus: 'UNPUBLISHED',
    scoring: { validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', answerKeyRef: 'synthetic-key-increase-001' }
  },
  {
    questionId: 'aptq.percent-change.synthetic-decrease-002', version: '1.0.0',
    moduleId: 'apt.quant.percentages', topicId: 'apt.quant.percent-change',
    questionType: 'NUMERIC', difficulty: 'MEDIUM',
    prompt: 'SYNTHETIC TEST ONLY: Decrease 240 by 15%. Enter the resulting value.',
    responseFormat: 'DECIMAL_STRING', expectedTimeSeconds: null, prerequisiteIds: [],
    variantFamilyId: 'synthetic-decrease-family-b',
    explanation: 'SYNTHETIC TEST EXPLANATION: 15% of 240 is 36; 240 - 36 = 204.',
    workedExampleRefs: [], resourceRefs: [],
    applicability: { academicStages: [], branches: [], roles: [] },
    source: { kind: 'SYNTHETIC_TEST_ONLY', citation: null, url: null },
    license: { status: 'NOT_ASSESSED', identifier: null },
    status: 'DRAFT', review: { status: 'NOT_REVIEWED', reviewerId: null, reviewDate: null },
    publicationStatus: 'UNPUBLISHED',
    scoring: { validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', answerKeyRef: 'synthetic-key-decrease-002' }
  },
  {
    questionId: 'aptq.reverse-percentage.synthetic-increase-003', version: '1.0.0',
    moduleId: 'apt.quant.percentages', topicId: 'apt.quant.reverse-percentage',
    questionType: 'NUMERIC', difficulty: 'MEDIUM',
    prompt: 'SYNTHETIC TEST ONLY: After a 20% increase, a value is 360. What was its original value?',
    responseFormat: 'DECIMAL_STRING', expectedTimeSeconds: null,
    prerequisiteIds: ['apt.quant.percent-change'], variantFamilyId: 'synthetic-reverse-up-family-c',
    explanation: 'SYNTHETIC TEST EXPLANATION: The final value is 120% of the original, so 360 / 1.2 = 300.',
    workedExampleRefs: [], resourceRefs: [],
    applicability: { academicStages: [], branches: [], roles: [] },
    source: { kind: 'SYNTHETIC_TEST_ONLY', citation: null, url: null },
    license: { status: 'NOT_ASSESSED', identifier: null },
    status: 'DRAFT', review: { status: 'NOT_REVIEWED', reviewerId: null, reviewDate: null },
    publicationStatus: 'UNPUBLISHED',
    scoring: { validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', answerKeyRef: 'synthetic-key-reverse-003' }
  },
  {
    questionId: 'aptq.reverse-percentage.synthetic-decrease-004', version: '1.0.0',
    moduleId: 'apt.quant.percentages', topicId: 'apt.quant.reverse-percentage',
    questionType: 'NUMERIC', difficulty: 'HARD',
    prompt: 'SYNTHETIC TEST ONLY: After a 20% decrease, a value is 144. What was its original value?',
    responseFormat: 'DECIMAL_STRING', expectedTimeSeconds: null,
    prerequisiteIds: ['apt.quant.percent-change'], variantFamilyId: 'synthetic-reverse-down-family-d',
    explanation: 'SYNTHETIC TEST EXPLANATION: The final value is 80% of the original, so 144 / 0.8 = 180.',
    workedExampleRefs: [], resourceRefs: [],
    applicability: { academicStages: [], branches: [], roles: [] },
    source: { kind: 'SYNTHETIC_TEST_ONLY', citation: null, url: null },
    license: { status: 'NOT_ASSESSED', identifier: null },
    status: 'DRAFT', review: { status: 'NOT_REVIEWED', reviewerId: null, reviewDate: null },
    publicationStatus: 'UNPUBLISHED',
    scoring: { validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', answerKeyRef: 'synthetic-key-reverse-004' }
  }
];

const answerKeys = Object.freeze({
  'synthetic-key-increase-001': Object.freeze({ questionId: questions[0].questionId, questionVersion: '1.0.0', answerKeyRef: 'synthetic-key-increase-001', validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', value: '100' }),
  'synthetic-key-decrease-002': Object.freeze({ questionId: questions[1].questionId, questionVersion: '1.0.0', answerKeyRef: 'synthetic-key-decrease-002', validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', value: '204' }),
  'synthetic-key-reverse-003': Object.freeze({ questionId: questions[2].questionId, questionVersion: '1.0.0', answerKeyRef: 'synthetic-key-reverse-003', validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', value: '300' }),
  'synthetic-key-reverse-004': Object.freeze({ questionId: questions[3].questionId, questionVersion: '1.0.0', answerKeyRef: 'synthetic-key-reverse-004', validatorId: 'numeric-decimal-exact', validatorVersion: '1.0.0', value: '180' })
});

module.exports = { questions, answerKeys };

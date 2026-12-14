'use strict';

const { createHash } = require('node:crypto');
const QUESTION_STATUSES = Object.freeze(['DRAFT', 'IN_REVIEW', 'VALIDATED', 'PUBLISHED', 'RETIRED', 'INVALIDATED']);
const SEMVER = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const OPTION_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/;

function validateQuestion(question, taxonomy) {
  const errors = [];
  const requireString = (value, path) => {
    if (typeof value !== 'string' || value.trim() === '') errors.push(`${path} must be a non-empty string`);
  };
  if (!question || typeof question !== 'object' || Array.isArray(question)) return ['question must be an object'];
  for (const key of ['questionId', 'version', 'moduleId', 'topicId', 'questionType', 'difficulty', 'prompt', 'responseFormat', 'variantFamilyId', 'explanation', 'status', 'publicationStatus']) {
    if (!(key in question)) errors.push(`${key} is required`);
  }
  requireString(question.questionId, 'questionId');
  if (typeof question.questionId === 'string' && !/^[a-z][a-z0-9.-]{2,127}$/.test(question.questionId)) errors.push('questionId has invalid stable-ID format');
  if (typeof question.version !== 'string' || !SEMVER.test(question.version)) errors.push('version must use immutable semantic version form');
  requireString(question.moduleId, 'moduleId');
  requireString(question.topicId, 'topicId');
  requireString(question.prompt, 'prompt');
  requireString(question.variantFamilyId, 'variantFamilyId');
  requireString(question.explanation, 'explanation');
  if (!QUESTION_STATUSES.includes(question.status)) errors.push('status is not a supported question lifecycle status');
  if (!['UNPUBLISHED', 'PUBLISHED', 'WITHDRAWN'].includes(question.publicationStatus)) errors.push('publicationStatus is invalid');
  if (!['SINGLE_CHOICE', 'NUMERIC'].includes(question.questionType)) errors.push('questionType is unsupported');
  if (!['EASY', 'MEDIUM', 'HARD'].includes(question.difficulty)) errors.push('difficulty is invalid');
  if (question.questionType === 'NUMERIC' && question.responseFormat !== 'DECIMAL_STRING') errors.push('NUMERIC questions require DECIMAL_STRING responseFormat');
  if (question.questionType === 'SINGLE_CHOICE') {
    if (question.responseFormat !== 'OPTION_ID') errors.push('SINGLE_CHOICE questions require OPTION_ID responseFormat');
    if (!Array.isArray(question.options) || question.options.length < 2) errors.push('SINGLE_CHOICE questions require at least two options');
    else {
      const ids = question.options.map((option) => option && option.id);
      if (ids.some((id) => typeof id !== 'string' || !OPTION_ID.test(id))) errors.push('each option ID must use the supported stable identifier format');
      if (new Set(ids).size !== ids.length) errors.push('option IDs must be unique');
    }
  }
  if (question.expectedTimeSeconds !== null && (!Number.isInteger(question.expectedTimeSeconds) || question.expectedTimeSeconds < 1)) errors.push('expectedTimeSeconds must be a positive integer or null');
  for (const key of ['prerequisiteIds', 'workedExampleRefs', 'resourceRefs']) if (!Array.isArray(question[key])) errors.push(`${key} must be an array`);
  for (const key of ['source', 'license', 'review', 'scoring', 'applicability']) if (!question[key] || typeof question[key] !== 'object' || Array.isArray(question[key])) errors.push(`${key} metadata is required`);
  if (question.source) {
    for (const key of ['kind', 'citation', 'url']) if (!(key in question.source)) errors.push(`source.${key} is required`);
    if (!['SYNTHETIC_TEST_ONLY', 'ORIGINAL_AUTHORED', 'EXTERNAL'].includes(question.source.kind)) errors.push('source.kind is invalid');
    if (question.source.url !== null && typeof question.source.url !== 'string') errors.push('source.url must be a string or null');
    if (question.source.citation !== null && typeof question.source.citation !== 'string') errors.push('source.citation must be a string or null');
  }
  if (question.license) {
    if (!['NOT_ASSESSED', 'VERIFIED', 'RESTRICTED', 'UNKNOWN'].includes(question.license.status)) errors.push('license.status is invalid');
    if (question.license.identifier !== null && typeof question.license.identifier !== 'string') errors.push('license.identifier must be a string or null');
  }
  if (question.applicability) {
    for (const key of ['academicStages', 'branches', 'roles']) if (!Array.isArray(question.applicability[key])) errors.push(`applicability.${key} must be an array`);
    if (taxonomy && taxonomy.dimensions) {
      for (const key of ['academicStages', 'branches', 'roles']) {
        const allowed = taxonomy.dimensions[key] || [];
        if (Array.isArray(question.applicability[key]) && question.applicability[key].some((entry) => !allowed.includes(entry))) errors.push(`applicability.${key} contains a value outside the taxonomy`);
      }
    }
  }
  if (question.review) {
    for (const key of ['status', 'reviewerId', 'reviewDate']) if (!(key in question.review)) errors.push(`review.${key} is required`);
    if (!['NOT_REVIEWED', 'PENDING', 'APPROVED', 'REJECTED'].includes(question.review.status)) errors.push('review.status is invalid');
    if (question.review.reviewerId !== null && typeof question.review.reviewerId !== 'string') errors.push('review.reviewerId must be a string or null');
    if (question.review.reviewDate !== null) {
      const date = question.review.reviewDate;
      const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
      if (!parsed || Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) errors.push('review.reviewDate must be a real ISO date or null');
    }
  }
  if (question.scoring) {
    if (typeof question.scoring.validatorId !== 'string' || !question.scoring.validatorId) errors.push('scoring.validatorId is required');
    if (typeof question.scoring.validatorVersion !== 'string' || !SEMVER.test(question.scoring.validatorVersion)) errors.push('scoring.validatorVersion must use immutable semantic version form');
    if (typeof question.scoring.answerKeyRef !== 'string' || !question.scoring.answerKeyRef) errors.push('scoring.answerKeyRef is required');
  }
  if (taxonomy) {
    const modules = Array.isArray(taxonomy.modules) ? taxonomy.modules : [];
    const module = modules.find((entry) => entry.id === question.moduleId);
    if (!module) errors.push(`unknown module reference: ${question.moduleId}`);
    else if (!(module.topics || []).some((topic) => topic.id === question.topicId)) errors.push(`unknown topic reference: ${question.topicId}`);
  }
  return errors;
}

function validateCatalog(questions, taxonomy) {
  const errors = [];
  if (!Array.isArray(questions)) return ['catalog must be an array'];
  const versions = new Set();
  questions.forEach((question, index) => {
    for (const error of validateQuestion(question, taxonomy)) errors.push(`questions[${index}]: ${error}`);
    if (question && typeof question.questionId === 'string' && typeof question.version === 'string') {
      const versionKey = `${question.questionId}@${question.version}`;
      if (versions.has(versionKey)) errors.push(`duplicate questionId/version: ${versionKey}`);
      versions.add(versionKey);
    }
  });
  return errors;
}

function canonicalize(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function questionContentDigest(question) {
  return createHash('sha256').update(canonicalize(question)).digest('hex');
}

/*
 * `verifyTrustedPublication` must query/verify trusted server-side attestations.
 * User-editable metadata fields alone must never be treated as authenticated review.
 */
function isDiagnosticEligible(question, taxonomy, privateKeyRecord, verifyTrustedPublication) {
  if (validateQuestion(question, taxonomy).length) return false;
  if (typeof verifyTrustedPublication !== 'function') return false;
  const attestation = verifyTrustedPublication(question.questionId, question.version);
  if (!attestation || attestation.questionId !== question.questionId || attestation.questionVersion !== question.version
      || attestation.reviewerId !== question.review.reviewerId
      || attestation.contentDigest !== questionContentDigest(question)
      || attestation.reviewApproved !== true || attestation.sourceVerified !== true
      || attestation.licenseVerified !== true || attestation.contentValidated !== true) return false;
  return question.status === 'PUBLISHED'
    && question.publicationStatus === 'PUBLISHED'
    && question.review.status === 'APPROVED'
    && typeof question.review.reviewerId === 'string' && question.review.reviewerId.length > 0
    && typeof question.review.reviewDate === 'string'
    && question.source.kind !== 'SYNTHETIC_TEST_ONLY'
    && typeof question.source.citation === 'string' && question.source.citation.length > 0
    && Array.isArray(question.workedExampleRefs) && question.workedExampleRefs.length > 0
    && Array.isArray(question.resourceRefs) && question.resourceRefs.length > 0
    && question.license.status === 'VERIFIED'
    && typeof question.license.identifier === 'string' && question.license.identifier.length > 0
    && Boolean(privateKeyRecord)
    && privateKeyRecord.questionId === question.questionId
    && privateKeyRecord.questionVersion === question.version
    && privateKeyRecord.answerKeyRef === question.scoring.answerKeyRef
    && privateKeyRecord.validatorId === question.scoring.validatorId
    && privateKeyRecord.validatorVersion === question.scoring.validatorVersion;
}

module.exports = { QUESTION_STATUSES, validateQuestion, validateCatalog, questionContentDigest, isDiagnosticEligible };

'use strict';

const NUMERIC_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const OPTION_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;

class InvalidResponseError extends Error {
  constructor(message) { super(message); this.name = 'InvalidResponseError'; }
}

class UnsupportedResponseTypeError extends Error {
  constructor(message) { super(message); this.name = 'UnsupportedResponseTypeError'; }
}

function assertAnswerKeyBinding(question, privateAnswerKey) {
  if (!privateAnswerKey
      || privateAnswerKey.questionId !== question.questionId
      || privateAnswerKey.questionVersion !== question.version
      || privateAnswerKey.answerKeyRef !== question.scoring?.answerKeyRef
      || privateAnswerKey.validatorId !== question.scoring?.validatorId
      || privateAnswerKey.validatorVersion !== question.scoring?.validatorVersion) {
    throw new Error('Private answer key does not match the immutable question and validator version');
  }
}

function getValidOptionIds(question) {
  if (!Array.isArray(question.options) || question.options.length < 2) throw new InvalidResponseError('Question option metadata is invalid');
  const ids = question.options.map((option) => option && option.id);
  if (ids.some((id) => typeof id !== 'string' || !OPTION_ID_PATTERN.test(id)) || new Set(ids).size !== ids.length) {
    throw new InvalidResponseError('Question option IDs are malformed or duplicated');
  }
  return ids;
}

function decimalToScaledInteger(value) {
  if (typeof value !== 'string') throw new InvalidResponseError('Numeric responses must be submitted as decimal strings');
  const input = value.trim();
  if (!input || input.length > 128 || !NUMERIC_PATTERN.test(input)) throw new InvalidResponseError('Response is not a permitted decimal number');
  const negative = input.startsWith('-');
  const unsigned = /^[+-]/.test(input) ? input.slice(1) : input;
  const [wholePart = '0', fractionalPart = ''] = unsigned.split('.');
  const digits = `${wholePart || '0'}${fractionalPart}`.replace(/^0+(?=\d)/, '');
  let integer = BigInt(digits || '0');
  if (negative) integer = -integer;
  return { integer, scale: fractionalPart.length };
}

/*
 * Trusted-boundary primitive. The answer key must come from a server-only store;
 * never bundle this module or private key records into browser-delivered assets.
 * Session ownership, eligibility and idempotency are enforced by the future caller.
 */
function scoreResponse(question, privateAnswerKey, response) {
  if (!question || !question.questionType) throw new UnsupportedResponseTypeError('Question response type is missing');
  if (question.questionType === 'NUMERIC' && question.responseFormat === 'DECIMAL_STRING') {
    assertAnswerKeyBinding(question, privateAnswerKey);
    const responseValue = decimalToScaledInteger(response);
    const expectedValue = decimalToScaledInteger(privateAnswerKey && privateAnswerKey.value);
    const scale = Math.max(responseValue.scale, expectedValue.scale);
    const left = responseValue.integer * (10n ** BigInt(scale - responseValue.scale));
    const right = expectedValue.integer * (10n ** BigInt(scale - expectedValue.scale));
    return left === right ? 'CORRECT' : 'INCORRECT';
  }
  if (question.questionType === 'SINGLE_CHOICE' && question.responseFormat === 'OPTION_ID') {
    assertAnswerKeyBinding(question, privateAnswerKey);
    const optionIds = getValidOptionIds(question);
    if (typeof response !== 'string' || !optionIds.includes(response)) {
      throw new InvalidResponseError('Response must identify one of the published option IDs');
    }
    if (typeof privateAnswerKey.value !== 'string' || !optionIds.includes(privateAnswerKey.value)) throw new Error('Private option answer key is invalid');
    return response === privateAnswerKey.value ? 'CORRECT' : 'INCORRECT';
  }
  throw new UnsupportedResponseTypeError(`Unsupported response type: ${question.questionType}/${question.responseFormat}`);
}

function validateResponse(question, response) {
  if (!question || !question.questionType) throw new UnsupportedResponseTypeError('Question response type is missing');
  if (question.questionType === 'NUMERIC' && question.responseFormat === 'DECIMAL_STRING') {
    decimalToScaledInteger(response);
    return true;
  }
  if (question.questionType === 'SINGLE_CHOICE' && question.responseFormat === 'OPTION_ID') {
    const optionIds = getValidOptionIds(question);
    if (typeof response !== 'string' || !optionIds.includes(response)) throw new InvalidResponseError('Response must identify one of the published option IDs');
    return true;
  }
  throw new UnsupportedResponseTypeError(`Unsupported response type: ${question.questionType}/${question.responseFormat}`);
}

module.exports = { scoreResponse, validateResponse, decimalToScaledInteger, InvalidResponseError, UnsupportedResponseTypeError };

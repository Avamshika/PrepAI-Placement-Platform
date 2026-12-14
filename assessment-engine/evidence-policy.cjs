'use strict';

const EVIDENCE_STATES = Object.freeze(['INSUFFICIENT_EVIDENCE', 'LIMITED_EVIDENCE', 'EMERGING', 'CONSISTENT']);

class UnconfiguredEvidencePolicyError extends Error {
  constructor(message) { super(message); this.name = 'UnconfiguredEvidencePolicyError'; }
}

function validateEvidencePolicy(policy) {
  if (!policy || typeof policy !== 'object') throw new UnconfiguredEvidencePolicyError('Evidence policy is required');
  if (typeof policy.policyId !== 'string' || !policy.policyId || typeof policy.version !== 'string' || !policy.version) throw new UnconfiguredEvidencePolicyError('Evidence policy ID and version are required');
  if (policy.status !== 'ACTIVE' || !policy.thresholds || typeof policy.thresholds !== 'object') throw new UnconfiguredEvidencePolicyError('Evidence thresholds have not been reviewed and approved');
  if (JSON.stringify(policy.states) !== JSON.stringify(EVIDENCE_STATES)) throw new UnconfiguredEvidencePolicyError('Evidence state set or order does not match the supported interface');
  return true;
}

function classifyEvidence() {
  throw new UnconfiguredEvidencePolicyError('No mastery/evidence classification is available in this phase');
}

module.exports = { EVIDENCE_STATES, validateEvidencePolicy, classifyEvidence, UnconfiguredEvidencePolicyError };

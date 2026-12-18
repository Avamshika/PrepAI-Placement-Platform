const resumeFile = document.getElementById('resumeFile');
const resumeInput = document.getElementById('resumeText');
const jobInput = document.getElementById('jobText');
const resumeStatus = document.getElementById('resumeStatus');
let latestReport = '';

const stopWords = new Set('a an the and or but if then than to of in on for with by from at is are was were be been being this that as it its your you our their they will can should must have has had into about across using use used role team work experience need needs seeking looking ideal candidate candidates position opportunity responsibilities requirements preferred required ability skills strong excellent proven join build building reliable services service company organization companywide engineer engineers software develop developing developer developers year years plus including such provide support preferred knowledge'.split(' '));

resumeFile.addEventListener('change', async () => {
  const file = resumeFile.files?.[0];
  if (!file) return;
  resumeStatus.textContent = `Reading ${file.name}…`;
  try {
    const extension = file.name.split('.').pop().toLowerCase();
    let text = '';
    if (extension === 'txt') {
      text = await file.text();
    } else if (extension === 'pdf' && window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const documentData = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      const pages = await Promise.all(Array.from({ length: documentData.numPages }, async (_, index) => {
        const page = await documentData.getPage(index + 1);
        const content = await page.getTextContent();
        return content.items.map((item) => item.str).join(' ');
      }));
      text = pages.join('\n');
    } else if (extension === 'docx' && window.mammoth) {
      const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      text = result.value;
    } else {
      throw new Error('This format reader is unavailable. Try a TXT file or paste the resume text.');
    }
    resumeInput.value = text;
    resumeStatus.textContent = `Loaded ${file.name}. Check the extracted text before analyzing.`;
  } catch (error) {
    resumeStatus.textContent = error.message || 'Could not read this file.';
  }
});

function extractTerms(text) {
  const normalized = text.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, ' ');
  const phrases = [...new Set(normalized.match(/\b(?:machine learning|data structures|system design|project management|computer science|software engineering|cloud computing|rest api|unit testing|version control)\b/g) || [])];
  const phraseWords = new Set(phrases.flatMap((phrase) => phrase.split(' ')));
  const words = normalized.split(/\s+/)
    .map((word) => word.replace(/^[^a-z0-9+#]+|[^a-z0-9+#]+$/g, ''))
    .filter((word) => word.length > 2 && !stopWords.has(word) && !phraseWords.has(word));
  return [...new Set([...phrases, ...words])].slice(0, 24);
}

function showTerms(container, terms, className) {
  container.replaceChildren();
  if (!terms.length) {
    container.textContent = 'No clear role-specific terms detected.';
    return;
  }
  terms.forEach((term) => {
    const chip = document.createElement('span');
    chip.className = `tool-chip ${className}`;
    chip.textContent = term;
    container.append(chip);
  });
}

document.getElementById('analyzeResume').addEventListener('click', () => {
  const resume = resumeInput.value.trim();
  const job = jobInput.value.trim();
  if (resume.length < 80 || job.length < 40) {
    resumeStatus.textContent = 'Add at least a short resume and the target job description before analyzing.';
    return;
  }
  const terms = extractTerms(job);
  const normalizedResume = resume.toLowerCase();
  const matched = terms.filter((term) => normalizedResume.includes(term));
  const missing = terms.filter((term) => !normalizedResume.includes(term));
  const score = terms.length ? Math.round((matched.length / terms.length) * 100) : 0;
  const advice = [];
  if (!/\bemail\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(resume)) advice.push('Check that your contact email is present and selectable as text.');
  if (!/\b(education|experience|skills|projects)\b/i.test(resume)) advice.push('Use clear section headings such as Experience, Education, Skills, and Projects.');
  if (!/\b\d+\s?(%|percent|users|students|customers|ms|seconds|hours|weeks|x)\b/i.test(resume)) advice.push('Where accurate, quantify outcomes with scope, time, or measurable results.');
  if (!/\b(built|led|designed|improved|created|delivered|analyzed|implemented|launched|reduced|increased)\b/i.test(resume)) advice.push('Start achievement bullets with specific action verbs and describe your contribution.');
  if (resume.length > 9000) advice.push('Your resume text is long; check that the final document is concise and easy to scan.');
  if (advice.length === 0) advice.push('The basic text checks look clear. Review the missing role terms and add only those you can substantiate.');

  document.getElementById('resumeScore').textContent = `${score}%`;
  document.getElementById('resumeScoreNote').textContent = `Matched ${matched.length} of ${terms.length} high-signal terms found in this job description.`;
  showTerms(document.getElementById('matchedTerms'), matched, 'tool-chip--match');
  showTerms(document.getElementById('missingTerms'), missing, '');
  const adviceList = document.getElementById('resumeAdvice');
  adviceList.replaceChildren(...advice.map((item) => { const li = document.createElement('li'); li.textContent = item; return li; }));
  latestReport = `ZEVANTA resume comparison\nKeyword coverage: ${score}% (${matched.length}/${terms.length})\n\nMatched: ${matched.join(', ') || 'None'}\n\nConsider adding evidence for: ${missing.join(', ') || 'No gaps detected'}\n\nReadability checks:\n- ${advice.join('\n- ')}\n\nLocal heuristic only. Verify every statement and keyword before applying.`;
  document.getElementById('resumeResults').hidden = false;
  resumeStatus.textContent = 'Analysis complete. Your resume text stayed in this browser.';
});

document.getElementById('downloadReport').addEventListener('click', () => {
  if (!latestReport) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([latestReport], { type: 'text/plain' }));
  link.download = 'zevanta-resume-report.txt';
  link.click();
  URL.revokeObjectURL(link.href);
});
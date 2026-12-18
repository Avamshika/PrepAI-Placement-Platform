# ZEVANTA setup

## Google and cloud authentication

Google sign-in and Firebase email authentication are implemented with Firebase Authentication. To enable them:

1. Create a Firebase project and register a Web app.
2. In `common/firebase-config.js`, fill in the Web app's `apiKey`, `authDomain`, `projectId`, and `appId`. These browser configuration values are public identifiers; never put a service-account key or private server credential in this file.
3. In Firebase Console, enable Google and Email/Password under Authentication providers.
4. Add the development and production hostnames under Authentication's authorized domains. Run the static site through localhost or HTTPS; Google redirect sign-in will not work from `file://`.

Without Firebase configuration, email accounts use a browser-local demo flow. The salted password verifier and profile live in localStorage and are not a production identity system. Use Firebase or a trusted server for real users, account recovery, and shared data.

## Study tools

The resume comparison, interview checklist, study guides, ratings, DSA drafts, solved status, and progress are client-side features stored in the current browser. The DSA library combines two local JSON files into 200 questions. Its browser worker runner supports JavaScript snippets and Python 3 syntax through Skulpt, with captured `console.log`/`print` output and a timeout; Python downloads the Skulpt runtime from jsDelivr the first time and needs an internet connection. It is not a test-case judge or a substitute for reviewing code carefully. Java and C++ drafts can be saved, but need an optional external judge to run. LeetCode and Codeforces links are optional. Resume parsing uses PDF.js and Mammoth from their CDN builds for PDF and DOCX files; TXT and pasted text work without those readers. Resume content is processed in the browser. AI-generated responses and online code judging require server-side integrations, neither of which is included in this static project.
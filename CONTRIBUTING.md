# Contributing to Context Buddy / แนวทางการร่วมพัฒนา

Thank you for contributing to **Context Buddy**! / ขอบคุณที่สนใจร่วมพัฒนา **Context Buddy** ครับ

## Principles / หลักการสำคัญ
1. **Zero external npm dependencies:** Keep the plugin and installer powered strictly by Node.js built-ins and standard browser APIs.
2. **UTF-8 without BOM:** All text source files (`.mjs`, `.js`, `.html`, `.css`, `.json`, `.md`, `.yml`) must be UTF-8 without BOM.
3. **Read-only & Safe by Default:** Never mutate Antigravity transcripts; preserve all path traversal, symlink/junction, CSP, XSS, and non-plugin overwrite guards.
4. **Bilingual Parity (EN / TH):** Update both English and Thai UI strings (`I18N.en` / `I18N.th`) and documentation (`README.md` / `README_TH.md`) whenever adding user-facing features.

## Local Verification Checklist / คำสั่งตรวจสอบก่อนเปิด Pull Request

```bash
# 1. Syntax checks
node --check plugin/sidecars/context_buddy/main.mjs
node --check plugin/sidecars/context_buddy/meter_core.mjs
node --check plugin/sidecars/context_buddy/app.js
node --check scripts/install.mjs

# 2. Run all unit & installer safety tests
node --test plugin/sidecars/context_buddy/meter_core.test.mjs scripts/install.test.mjs

# 3. Smoke-test installer into a temporary folder
node scripts/install.mjs --lang th --dest ./tmp-test-install
node scripts/install.mjs --uninstall --dest ./tmp-test-install
```

Please make sure GitHub Actions CI passes on both **Ubuntu** and **Windows**.

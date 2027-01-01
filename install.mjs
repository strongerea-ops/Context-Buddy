#!/usr/bin/env node
import { randomBytes } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const DEFAULT_REPO = 'strongerea-ops/Context-Buddy';
export const DEFAULT_REF = 'main';
export const EXPECTED_PLUGIN_NAME = 'context-buddy';
export const DEFAULT_DEST = join(homedir(), '.gemini', 'config', 'plugins', EXPECTED_PLUGIN_NAME);

const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
const MAX_EXTRACTED_BYTES = 50 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 500;
const DOWNLOAD_TIMEOUT_MS = 30_000;
const PROTECTED_REPO_PREFIXES = ['.agents', 'backup', 'ref', 'artifacts', 'plugin', 'scripts', '.github'];

function normCase(p) {
  return process.platform === 'win32' ? p.toLowerCase() : p;
}

export function normalizeLang(raw) {
  if (raw === undefined || raw === null) return null;
  const val = String(raw).trim().toLowerCase();
  if (val === 'th' || val === 'thai' || val === 'th-th' || val === 'ไทย' || val === 'ภาษาไทย') return 'th';
  if (val === 'en' || val === 'english' || val === 'en-us' || val === 'en-gb') return 'en';
  throw new Error(`Invalid --lang value "${raw}". Expected "th" or "en".`);
}

export function parseLanguageChoice(input, fallback = 'en') {
  const val = String(input ?? '').trim().toLowerCase();
  if (!val) return normalizeLang(fallback) || 'en';
  if (val === '1' || val === 'en' || val === 'english') return 'en';
  if (val === '2' || val === 'th' || val === 'thai' || val === 'ไทย' || val === 'ภาษาไทย') return 'th';
  return null;
}

export function buildArchiveUrl(repo = DEFAULT_REPO, ref = DEFAULT_REF) {
  const cleanRepo = String(repo || DEFAULT_REPO).trim();
  const cleanRef = String(ref || DEFAULT_REF).trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(cleanRepo)) {
    throw new Error(`Invalid repository format "${cleanRepo}". Expected "owner/repo".`);
  }
  if (!/^[A-Za-z0-9_./-]+$/.test(cleanRef) || cleanRef.includes('..')) {
    throw new Error(`Invalid git ref "${cleanRef}".`);
  }
  const refPath = /^v?\d+\.\d+\.\d+/.test(cleanRef)
    ? `refs/tags/${encodeURIComponent(cleanRef)}`
    : `refs/heads/${cleanRef.split('/').map(encodeURIComponent).join('/')}`;
  return `https://github.com/${cleanRepo}/archive/${refPath}.tar.gz`;
}

export function parseArgs(argv) {
  const opts = {
    lang: null,
    dest: DEFAULT_DEST,
    repo: DEFAULT_REPO,
    ref: DEFAULT_REF,
    url: null,
    uninstall: false,
    yes: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-y' || arg === '--yes') {
      opts.yes = true;
    } else if (arg === '--uninstall') {
      opts.uninstall = true;
    } else if (arg === '--lang') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --lang (expected "th" or "en").');
      opts.lang = normalizeLang(argv[++i]);
    } else if (arg.startsWith('--lang=')) {
      opts.lang = normalizeLang(arg.slice('--lang='.length));
    } else if (arg === '--dest') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --dest.');
      opts.dest = argv[++i];
    } else if (arg.startsWith('--dest=')) {
      opts.dest = arg.slice('--dest='.length);
    } else if (arg === '--repo') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --repo.');
      opts.repo = argv[++i];
    } else if (arg.startsWith('--repo=')) {
      opts.repo = arg.slice('--repo='.length);
    } else if (arg === '--ref') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --ref.');
      opts.ref = argv[++i];
    } else if (arg.startsWith('--ref=')) {
      opts.ref = arg.slice('--ref='.length);
    } else if (arg === '--url') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --url.');
      opts.url = argv[++i];
    } else if (arg.startsWith('--url=')) {
      opts.url = arg.slice('--url='.length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function readTarString(buf, start, len) {
  const slice = buf.subarray(start, start + len);
  const zero = slice.indexOf(0);
  return slice.subarray(0, zero >= 0 ? zero : len).toString('utf-8');
}

function readTarOctal(buf, start, len) {
  const raw = readTarString(buf, start, len).trim();
  if (!raw) return 0;
  const parsed = Number.parseInt(raw, 8);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`Invalid tar numeric field: "${raw}"`);
  }
  return parsed;
}

function parsePaxPath(paxBuf) {
  const text = paxBuf.toString('utf-8');
  let offset = 0;
  while (offset < text.length) {
    const sp = text.indexOf(' ', offset);
    if (sp <= offset) break;
    const recLen = Number.parseInt(text.slice(offset, sp), 10);
    if (!Number.isFinite(recLen) || recLen <= 0) break;
    const rec = text.slice(sp + 1, offset + recLen).replace(/\n$/, '');
    if (rec.startsWith('path=')) return rec.slice(5);
    offset += recLen;
  }
  return null;
}

function normalizeArchiveMember(rawName) {
  const unified = String(rawName || '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!unified || unified.startsWith('/') || /^[A-Za-z]:/.test(unified) || unified.includes('\0')) {
    throw new Error(`Refusing unsafe archive member path: ${rawName}`);
  }
  const parts = unified.split('/').filter(Boolean);
  if (parts.some((p) => p === '.' || p === '..')) {
    throw new Error(`Refusing path traversal in archive member: ${rawName}`);
  }
  return parts;
}

export function extractPluginFromTarGz(gzBuffer, outDir) {
  if (!Buffer.isBuffer(gzBuffer) || gzBuffer.length === 0) {
    throw new Error('Downloaded archive is empty.');
  }
  if (gzBuffer.length > MAX_ARCHIVE_BYTES) {
    throw new Error(`Archive exceeds maximum download size (${MAX_ARCHIVE_BYTES} bytes).`);
  }
  const tar = gunzipSync(gzBuffer, { maxOutputLength: MAX_EXTRACTED_BYTES + 1024 * 1024 });
  const rootOut = resolve(outDir);
  mkdirSync(rootOut, { recursive: true });

  let offset = 0;
  let entryCount = 0;
  let totalExtracted = 0;
  let pendingPaxPath = null;
  let pendingLongName = null;
  let extractedPluginFiles = 0;

  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    offset += 512;

    entryCount += 1;
    if (entryCount > MAX_ARCHIVE_ENTRIES) {
      throw new Error(`Archive exceeds maximum entry limit (${MAX_ARCHIVE_ENTRIES}).`);
    }

    const size = readTarOctal(header, 124, 12);
    const typeFlag = String.fromCharCode(header[156] || 0);
    const dataEnd = offset + size;
    if (dataEnd > tar.length) {
      throw new Error('Truncated tar archive entry.');
    }
    const content = tar.subarray(offset, dataEnd);
    const padded = Math.ceil(size / 512) * 512;
    offset += padded;

    if (typeFlag === 'x') {
      pendingPaxPath = parsePaxPath(content);
      continue;
    }
    if (typeFlag === 'g') {
      continue;
    }
    if (typeFlag === 'L') {
      pendingLongName = readTarString(content, 0, content.length);
      continue;
    }

    const prefix = readTarString(header, 345, 155);
    const nameField = readTarString(header, 0, 100);
    const defaultName = prefix ? `${prefix}/${nameField}` : nameField;
    const rawName = pendingPaxPath || pendingLongName || defaultName;
    pendingPaxPath = null;
    pendingLongName = null;

    if (typeFlag === '1' || typeFlag === '2') {
      throw new Error(`Refusing symlink or hardlink entry in archive: ${rawName}`);
    }

    const parts = normalizeArchiveMember(rawName);
    if (parts.length < 2) continue;

    // Strip GitHub top-level wrapper folder (e.g. Context-Buddy-main/plugin/...)
    const subParts = parts[0] === 'plugin' ? parts : parts.slice(1);
    if (subParts[0] !== 'plugin') continue;
    const relUnderPlugin = subParts.slice(1);
    if (relUnderPlugin.length === 0) continue;

    const targetPath = resolve(rootOut, ...relUnderPlugin);
    const relCheck = relative(rootOut, targetPath);
    if (!relCheck || relCheck.startsWith('..') || relCheck.startsWith(sep)) {
      throw new Error(`Unsafe extracted path outside sandbox: ${rawName}`);
    }

    if (typeFlag === '5') {
      mkdirSync(targetPath, { recursive: true });
      continue;
    }
    if (typeFlag === '0' || typeFlag === '\0') {
      totalExtracted += size;
      if (totalExtracted > MAX_EXTRACTED_BYTES) {
        throw new Error(`Extracted archive exceeds limit (${MAX_EXTRACTED_BYTES} bytes).`);
      }
      mkdirSync(dirname(targetPath), { recursive: true });
      writeFileSync(targetPath, content);
      extractedPluginFiles += 1;
    }
  }

  if (extractedPluginFiles === 0 || !existsSync(join(rootOut, 'plugin.json'))) {
    throw new Error('Archive does not contain a valid plugin/plugin.json bundle.');
  }
  return extractedPluginFiles;
}

export async function downloadArchive(url, { allowInsecureLocal = false } = {}) {
  const parsed = new URL(url);
  const isLocal = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (parsed.protocol !== 'https:' && !(allowInsecureLocal && isLocal && parsed.protocol === 'http:')) {
    throw new Error(`Refusing non-HTTPS download URL: ${url}`);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'Context-Buddy-Installer/1.0' },
    });
    if (!res.ok) {
      throw new Error(`Failed to download archive (HTTP ${res.status}): ${url}`);
    }
    const chunks = [];
    let received = 0;
    const reader = res.body?.getReader();
    if (!reader) {
      const ab = await res.arrayBuffer();
      if (ab.byteLength > MAX_ARCHIVE_BYTES) {
        throw new Error(`Archive exceeds maximum download size (${MAX_ARCHIVE_BYTES} bytes).`);
      }
      return Buffer.from(ab);
    }
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > MAX_ARCHIVE_BYTES) {
        throw new Error(`Archive exceeds maximum download size (${MAX_ARCHIVE_BYTES} bytes).`);
      }
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  } finally {
    clearTimeout(timer);
  }
}

function isSymlinkOrJunction(targetPath) {
  try {
    const st = lstatSync(targetPath);
    if (st.isSymbolicLink()) return true;
    if (st.isDirectory()) {
      const parent = dirname(targetPath);
      if (parent !== targetPath && existsSync(parent)) {
        const realParent = realpathSync(parent);
        const expectedSelf = resolve(realParent, relative(parent, targetPath));
        const realSelf = realpathSync(targetPath);
        if (normCase(realSelf) !== normCase(expectedSelf)) return true;
      }
    }
  } catch (err) {
    if (err && err.code === 'ENOENT') return false;
    throw err;
  }
  return false;
}

function assertSafeTarget(rawDest, repoRoot = __dirname) {
  if (!rawDest || !String(rawDest).trim()) {
    throw new Error('Destination path must not be empty.');
  }
  const absRaw = resolve(String(rawDest));
  if (isSymlinkOrJunction(absRaw)) {
    throw new Error(`Refusing symlink or junction destination: ${absRaw}`);
  }
  const parentDir = dirname(absRaw);
  if (parentDir === absRaw) {
    throw new Error(`Refusing filesystem root destination: ${absRaw}`);
  }
  if (existsSync(parentDir) && isSymlinkOrJunction(parentDir)) {
    throw new Error(`Refusing destination under symlink or junction parent: ${parentDir}`);
  }
  const home = resolve(homedir());
  const root = resolve(repoRoot);
  const forbidden = new Set([normCase(home), normCase(root), normCase(dirname(absRaw))]);
  if (forbidden.has(normCase(absRaw))) {
    throw new Error(`Refusing unsafe destination path: ${absRaw}`);
  }
  const relFromRepo = relative(root, absRaw);
  if (relFromRepo && !relFromRepo.startsWith('..') && !relFromRepo.startsWith(sep)) {
    const firstSeg = relFromRepo.split(/[\\/]/)[0].toLowerCase();
    if (PROTECTED_REPO_PREFIXES.includes(firstSeg)) {
      throw new Error(`Refusing destination inside protected repository path: ${relFromRepo}`);
    }
  }
  return absRaw;
}

function isInstalledContextBuddyDir(dirPath) {
  const manifestPath = join(dirPath, 'plugin.json');
  if (!existsSync(manifestPath) || isSymlinkOrJunction(manifestPath)) return false;
  try {
    const st = lstatSync(manifestPath);
    if (!st.isFile()) return false;
    const parsed = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    return parsed && typeof parsed === 'object' && parsed.name === EXPECTED_PLUGIN_NAME;
  } catch {
    return false;
  }
}

function assertNoNestedSymlinks(dirPath) {
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = join(dirPath, entry.name);
    if (entry.isSymbolicLink() || isSymlinkOrJunction(full)) {
      throw new Error(`Refusing symlink or junction inside destination: ${full}`);
    }
    if (entry.isDirectory()) {
      assertNoNestedSymlinks(full);
    }
  }
}

function collectSourceFiles(srcRoot, relPrefix = '') {
  const files = [];
  for (const entry of readdirSync(join(srcRoot, relPrefix), { withFileTypes: true })) {
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    const full = join(srcRoot, rel);
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing symlink in plugin source: ${full}`);
    }
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(srcRoot, rel));
    } else if (entry.isFile()) {
      files.push(rel);
    }
  }
  return files;
}

function copyTreeInPlace(srcRoot, targetRoot, relFiles) {
  mkdirSync(targetRoot, { recursive: true });
  for (const rel of relFiles) {
    const srcFile = join(srcRoot, ...rel.split('/'));
    const dstFile = join(targetRoot, ...rel.split('/'));
    mkdirSync(dirname(dstFile), { recursive: true });
    if (existsSync(dstFile) && isSymlinkOrJunction(dstFile)) {
      throw new Error(`Refusing to overwrite symlink file: ${dstFile}`);
    }
    try {
      copyFileSync(srcFile, dstFile);
    } catch (err) {
      if (err && (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'EACCES')) {
        throw new Error(
          `Cannot overwrite locked plugin file "${dstFile}" (${err.code}). Close Antigravity completely and retry.`,
        );
      }
      throw err;
    }
  }
}

function pruneStaleEntries(targetRoot, keepRelSet, relPrefix = '') {
  const dir = relPrefix ? join(targetRoot, ...relPrefix.split('/')) : targetRoot;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    const full = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing to traverse symlink inside destination: ${full}`);
    }
    if (entry.isDirectory()) {
      if (rel === 'sidecars/context_buddy/sounds') continue;
      pruneStaleEntries(targetRoot, keepRelSet, rel);
      try {
        if (readdirSync(full).length === 0) rmdirSync(full);
      } catch {
        // Leave locked empty directory safely intact on Windows
      }
    } else if (entry.isFile() && !keepRelSet.has(rel) && !rel.startsWith('sidecars/context_buddy/sounds/')) {
      try {
        unlinkSync(full);
      } catch {
        // Leave locked stale file without aborting update
      }
    }
  }
}

function readExistingUiLang(targetRoot) {
  const cfgPath = join(targetRoot, 'ui_config.json');
  if (!existsSync(cfgPath) || isSymlinkOrJunction(cfgPath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(cfgPath, 'utf-8'));
    if (parsed && typeof parsed.language === 'string') {
      return normalizeLang(parsed.language);
    }
  } catch {
    return null;
  }
  return null;
}

function atomicWriteUtf8(filePath, content) {
  const parent = dirname(filePath);
  mkdirSync(parent, { recursive: true });
  const tmpName = `.tmp_${process.pid}_${randomBytes(6).toString('hex')}`;
  const tmpPath = join(parent, tmpName);
  try {
    writeFileSync(tmpPath, content, { encoding: 'utf-8', flag: 'wx' });
    renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (existsSync(tmpPath)) unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup failure
    }
    throw err;
  }
}

export function installFromDir({ src, dest = DEFAULT_DEST, lang = null, repoRoot = __dirname } = {}) {
  const srcDir = resolve(src);
  if (!existsSync(join(srcDir, 'plugin.json'))) {
    throw new Error(`Plugin source not found or missing plugin.json: ${srcDir}`);
  }
  const target = assertSafeTarget(dest, repoRoot);

  if (existsSync(target)) {
    const st = lstatSync(target);
    if (!st.isDirectory()) {
      throw new Error(`Refusing to overwrite non-directory destination: ${target}`);
    }
    assertNoNestedSymlinks(target);
    if (readdirSync(target).length > 0 && !isInstalledContextBuddyDir(target)) {
      throw new Error(
        `Refusing to overwrite non-empty directory that is not an existing ${EXPECTED_PLUGIN_NAME} plugin: ${target}`,
      );
    }
  }

  const relFiles = collectSourceFiles(srcDir);
  copyTreeInPlace(srcDir, target, relFiles);

  const keepSet = new Set([...relFiles, 'ui_config.json']);
  pruneStaleEntries(target, keepSet);

  const existingLang = readExistingUiLang(target);
  const resolvedLang = lang !== null ? normalizeLang(lang) : (existingLang || 'en');
  if (lang !== null || !existingLang) {
    const payload = `${JSON.stringify({ language: resolvedLang }, null, 2)}\n`;
    atomicWriteUtf8(join(target, 'ui_config.json'), payload);
  }

  return {
    target,
    language: resolvedLang,
    filesInstalled: relFiles.length,
    preservedUiConfig: lang === null && Boolean(existingLang),
  };
}

export async function installFromRemote({
  url,
  repo = DEFAULT_REPO,
  ref = DEFAULT_REF,
  dest = DEFAULT_DEST,
  lang = null,
  allowInsecureLocal = false,
} = {}) {
  const archiveUrl = url || buildArchiveUrl(repo, ref);
  const gzBuffer = await downloadArchive(archiveUrl, { allowInsecureLocal });
  const stageDir = mkdtempSync(join(tmpdir(), 'context-buddy-stage-'));
  try {
    extractPluginFromTarGz(gzBuffer, stageDir);
    return installFromDir({ src: stageDir, dest, lang });
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }
}

export function uninstallPlugin({ dest = DEFAULT_DEST, repoRoot = __dirname } = {}) {
  const target = assertSafeTarget(dest, repoRoot);
  if (!existsSync(target)) {
    return { target, removed: false, reason: 'not_found' };
  }
  const st = lstatSync(target);
  if (!st.isDirectory()) {
    throw new Error(`Refusing to uninstall non-directory path: ${target}`);
  }
  assertNoNestedSymlinks(target);
  if (!isInstalledContextBuddyDir(target)) {
    throw new Error(`Refusing to uninstall directory that is not a ${EXPECTED_PLUGIN_NAME} plugin: ${target}`);
  }
  try {
    rmSync(target, { recursive: true, force: false });
  } catch (err) {
    if (err && (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'EACCES')) {
      throw new Error(
        `Cannot remove locked plugin directory "${target}" (${err.code}). Close Antigravity completely and retry.`,
      );
    }
    throw err;
  }
  return { target, removed: true };
}

function printHelp() {
  console.log(`Context Buddy (${EXPECTED_PLUGIN_NAME}) One-Line Standalone Installer

Usage:
  node install.mjs [--lang th|en] [--ref <branch|tag>] [--dest <dir>] [--yes]
  node install.mjs --uninstall [--dest <dir>]

Options:
  --lang <th|en>       Set UI language (prompts interactively in TTY if omitted)
  --ref <branch|tag>   GitHub branch or release tag to install (default: ${DEFAULT_REF})
  --repo <owner/repo>  Override GitHub repository (default: ${DEFAULT_REPO})
  --url <https-url>    Override archive .tar.gz URL
  --dest <path>        Override install directory (default: ${DEFAULT_DEST})
  -y, --yes            Non-interactive mode (preserves existing language or defaults to en)
  --uninstall          Safely uninstall an existing ${EXPECTED_PLUGIN_NAME} plugin directory
  -h, --help           Show this help message`);
}

async function promptForLanguage(defaultLang) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const defNum = defaultLang === 'th' ? '2' : '1';
  try {
    console.log('\nSelect UI Language / เลือกภาษาหน้าจอปลั๊กอิน:');
    console.log('  [1] English (en)');
    console.log('  [2] ภาษาไทย (th)');
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const answer = await rl.question(`Choose [1/2] (default ${defNum} = ${defaultLang}): `);
      const chosen = parseLanguageChoice(answer, defaultLang);
      if (chosen) return chosen;
      console.log('Please enter 1 (en) or 2 (th) / กรุณาพิมพ์ 1 (en) หรือ 2 (th)');
    }
    return defaultLang;
  } finally {
    rl.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (opts.uninstall) {
    const res = uninstallPlugin({ dest: opts.dest });
    if (res.removed) {
      console.log(`[Uninstalled] Removed ${res.target}`);
      console.log('Restart Antigravity once to unload the plugin.');
    } else {
      console.log(`[Uninstalled] Nothing to remove at ${res.target}`);
    }
    return;
  }

  let selectedLang = opts.lang;
  if (selectedLang === null && !opts.yes && process.stdin.isTTY && process.stdout.isTTY) {
    const safeTarget = assertSafeTarget(opts.dest);
    const existingLang = existsSync(safeTarget) ? readExistingUiLang(safeTarget) : null;
    selectedLang = await promptForLanguage(existingLang || 'en');
  }

  const localPluginDir = join(__dirname, 'plugin');
  const useLocal = !opts.url && opts.repo === DEFAULT_REPO && opts.ref === DEFAULT_REF && existsSync(join(localPluginDir, 'plugin.json'));

  let res;
  if (useLocal) {
    res = installFromDir({ src: localPluginDir, dest: opts.dest, lang: selectedLang });
  } else {
    const downloadUrl = opts.url || buildArchiveUrl(opts.repo, opts.ref);
    console.log(`[Download] Fetching Context Buddy from ${downloadUrl} ...`);
    res = await installFromRemote({
      url: downloadUrl,
      repo: opts.repo,
      ref: opts.ref,
      dest: opts.dest,
      lang: selectedLang,
    });
  }

  console.log(`[Installed] ${res.target} (${res.filesInstalled} files, ui_language=${res.language})`);
  if (res.language === 'th') {
    console.log('รีสตาร์ต Antigravity 1 ครั้ง แล้วเปิดแท็บ "Context Buddy" ในแผงข้างเพื่อใช้งานครับ');
  } else {
    console.log('Restart Antigravity once, then open the "Context Buddy" tab in the side pane.');
  }
}

if (process.argv[1] && normCase(resolve(process.argv[1])) === normCase(__filename)) {
  main().catch((err) => {
    console.error(`[Error] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}

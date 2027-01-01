#!/usr/bin/env node
import { randomBytes } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
export const REPO_ROOT = resolve(__dirname, '..');
export const PLUGIN_SRC = resolve(REPO_ROOT, 'plugin');
export const EXPECTED_PLUGIN_NAME = 'context-buddy';
export const DEFAULT_DEST = join(homedir(), '.gemini', 'config', 'plugins', EXPECTED_PLUGIN_NAME);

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

export function parseArgs(argv) {
  const opts = { lang: null, dest: DEFAULT_DEST, uninstall: false, yes: false, help: false };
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
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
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

function assertSafeTarget(rawDest, repoRoot = REPO_ROOT) {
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
    const dstParent = dirname(dstFile);
    mkdirSync(dstParent, { recursive: true });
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

export function installPlugin({ dest = DEFAULT_DEST, lang = null, src = PLUGIN_SRC, repoRoot = REPO_ROOT } = {}) {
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

export function uninstallPlugin({ dest = DEFAULT_DEST, repoRoot = REPO_ROOT } = {}) {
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
  console.log(`Context Buddy (${EXPECTED_PLUGIN_NAME}) Safe Installer

Usage:
  node scripts/install.mjs [--lang th|en] [--dest <dir>] [--yes]
  node scripts/install.mjs --uninstall [--dest <dir>]

Options:
  --lang <th|en>   Set UI language in ui_config.json (prompts interactively in TTY if omitted)
  --dest <path>    Override install directory (default: ${DEFAULT_DEST})
  -y, --yes        Non-interactive mode (preserves existing language on update, defaults to en on fresh install)
  --uninstall      Safely uninstall an existing ${EXPECTED_PLUGIN_NAME} plugin directory
  -h, --help       Show this help message`);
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

  const res = installPlugin({ dest: opts.dest, lang: selectedLang });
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

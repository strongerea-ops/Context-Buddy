import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import {
  buildArchiveUrl,
  extractPluginFromTarGz,
  installFromRemote,
} from '../install.mjs';
import {
  PLUGIN_SRC,
  REPO_ROOT,
  installPlugin,
  parseArgs,
  parseLanguageChoice,
  uninstallPlugin,
} from './install.mjs';

function makeTempDir(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

test('parseArgs parses --lang, --dest, --uninstall and rejects invalid values', () => {
  const a = parseArgs(['--lang', 'th', '--dest', '/tmp/cm']);
  assert.equal(a.lang, 'th');
  assert.equal(a.dest, '/tmp/cm');
  assert.equal(a.uninstall, false);

  const b = parseArgs(['--lang=en', '--uninstall', '--yes']);
  assert.equal(b.lang, 'en');
  assert.equal(b.uninstall, true);
  assert.equal(b.yes, true);

  assert.equal(parseLanguageChoice('1', 'th'), 'en');
  assert.equal(parseLanguageChoice('2', 'en'), 'th');
  assert.equal(parseLanguageChoice('thai', 'en'), 'th');
  assert.equal(parseLanguageChoice('en', 'th'), 'en');
  assert.equal(parseLanguageChoice('', 'th'), 'th');
  assert.equal(parseLanguageChoice('invalid', 'en'), null);

  assert.throws(() => parseArgs(['--lang', 'fr']), /Invalid --lang/);
  assert.throws(() => parseArgs(['--unknown']), /Unknown argument/);
});

function countFilesRecursive(dir) {
  let count = 0;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) count += countFilesRecursive(full);
    else if (ent.isFile()) count += 1;
  }
  return count;
}

test('installPlugin installs all plugin files, writes atomic ui_config.json, preserves language on update, and prunes stale files', () => {
  const sandbox = makeTempDir('cb-install-');
  const dest = join(sandbox, 'context-buddy');
  const expectedCount = countFilesRecursive(PLUGIN_SRC);
  assert.ok(expectedCount >= 37, `Expected at least 37 plugin files, got ${expectedCount}`);
  try {
    const first = installPlugin({ dest, lang: 'th' });
    assert.equal(first.filesInstalled, expectedCount);
    assert.equal(first.language, 'th');
    assert.equal(existsSync(join(dest, 'plugin.json')), true);
    assert.equal(existsSync(join(dest, 'assets', 'logo.svg')), true);
    assert.equal(existsSync(join(dest, 'sidecars', 'context_buddy', 'app.js')), true);
    assert.equal(existsSync(join(dest, 'sidecars', 'context_buddy', 'sprites', 'happy_idle_tail.png')), true);
    assert.equal(existsSync(join(dest, 'sidecars', 'context_buddy', 'sprites', 'happy_run_1.png')), true);
    assert.equal(existsSync(join(dest, 'sidecars', 'context_buddy', 'sprites', 'happy_run_6.png')), true);
    assert.equal(existsSync(join(dest, 'sidecars', 'context_buddy', 'sprites', 'happy_meow_1.png')), true);
    assert.equal(existsSync(join(dest, 'sidecars', 'context_buddy', 'sprites', 'bowl_100.png')), true);
    const cfg1 = JSON.parse(readFileSync(join(dest, 'ui_config.json'), 'utf-8'));
    assert.deepEqual(cfg1, { language: 'th' });

    const staleFile = join(dest, 'sidecars', 'context_buddy', 'stale_old.txt');
    writeFileSync(staleFile, 'stale', 'utf-8');
    const customSoundDir = join(dest, 'sidecars', 'context_buddy', 'sounds');
    mkdirSync(customSoundDir, { recursive: true });
    const customMeow = join(customSoundDir, 'meow.wav');
    writeFileSync(customMeow, 'RIFF', 'utf-8');
    const staleDir = join(dest, 'obsolete_dir');
    mkdirSync(staleDir, { recursive: true });
    writeFileSync(join(staleDir, 'x.txt'), 'x', 'utf-8');

    const updateKeep = installPlugin({ dest });
    assert.equal(updateKeep.language, 'th');
    assert.equal(updateKeep.preservedUiConfig, true);
    assert.equal(existsSync(staleFile), false);
    assert.equal(existsSync(staleDir), false);
    assert.equal(existsSync(customMeow), true);
    assert.deepEqual(JSON.parse(readFileSync(join(dest, 'ui_config.json'), 'utf-8')), { language: 'th' });

    const updateEn = installPlugin({ dest, lang: 'en' });
    assert.equal(updateEn.language, 'en');
    assert.equal(updateEn.preservedUiConfig, false);
    assert.deepEqual(JSON.parse(readFileSync(join(dest, 'ui_config.json'), 'utf-8')), { language: 'en' });
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});

test('installPlugin and uninstallPlugin refuse non-plugin directories and unsafe destinations', () => {
  const sandbox = makeTempDir('cb-guard-');
  const otherDir = join(sandbox, 'not-a-plugin');
  mkdirSync(otherDir, { recursive: true });
  writeFileSync(join(otherDir, 'important.txt'), 'keep me', 'utf-8');

  const wrongPluginDir = join(sandbox, 'context-meter');
  mkdirSync(wrongPluginDir, { recursive: true });
  writeFileSync(join(wrongPluginDir, 'plugin.json'), JSON.stringify({ name: 'context-meter' }), 'utf-8');

  try {
    assert.throws(() => installPlugin({ dest: otherDir }), /not an existing context-buddy plugin/);
    assert.throws(() => installPlugin({ dest: wrongPluginDir }), /not an existing context-buddy plugin/);
    assert.throws(() => uninstallPlugin({ dest: otherDir }), /not a context-buddy plugin/);
    assert.throws(() => uninstallPlugin({ dest: wrongPluginDir }), /not a context-buddy plugin/);
    assert.throws(() => installPlugin({ dest: homedir() }), /unsafe destination/);
    assert.throws(() => installPlugin({ dest: REPO_ROOT }), /unsafe destination/);
    assert.throws(() => installPlugin({ dest: PLUGIN_SRC }), /protected repository path/);
    assert.equal(readFileSync(join(otherDir, 'important.txt'), 'utf-8'), 'keep me');
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});

test('installPlugin and uninstallPlugin refuse symlink or junction destinations', () => {
  const sandbox = makeTempDir('cb-link-');
  const realTarget = join(sandbox, 'real-dir');
  const linkDest = join(sandbox, 'link-dest');
  mkdirSync(realTarget, { recursive: true });
  let createdLink = false;
  try {
    const linkType = process.platform === 'win32' ? 'junction' : 'dir';
    symlinkSync(realTarget, linkDest, linkType);
    createdLink = true;
    assert.throws(() => installPlugin({ dest: linkDest }), /symlink or junction/);
    assert.throws(() => uninstallPlugin({ dest: linkDest }), /symlink or junction/);
  } finally {
    if (createdLink) rmSync(linkDest, { recursive: true, force: true });
    rmSync(sandbox, { recursive: true, force: true });
  }
});

test('CLI smoke-test installs, updates, and uninstalls cleanly', () => {
  const sandbox = makeTempDir('cb-cli-');
  const dest = join(sandbox, 'context-buddy');
  const scriptPath = resolve(REPO_ROOT, 'scripts', 'install.mjs');
  try {
    const out1 = execFileSync(process.execPath, [scriptPath, '--lang', 'th', '--dest', dest], { encoding: 'utf-8' });
    assert.match(out1, /\[Installed\]/);
    assert.deepEqual(JSON.parse(readFileSync(join(dest, 'ui_config.json'), 'utf-8')), { language: 'th' });

    const out2 = execFileSync(process.execPath, [scriptPath, '--uninstall', '--dest', dest], { encoding: 'utf-8' });
    assert.match(out2, /\[Uninstalled\]/);
    assert.equal(existsSync(dest), false);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});

function createTarEntry(name, contentBuf, typeFlag = '0') {
  const header = Buffer.alloc(512, 0);
  header.write(name, 0, Math.min(100, Buffer.byteLength(name)), 'utf-8');
  header.write('0000644\0', 100, 8, 'ascii');
  header.write('0000000\0', 108, 8, 'ascii');
  header.write('0000000\0', 116, 8, 'ascii');
  header.write(`${contentBuf.length.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii');
  header.write('00000000000\0', 136, 12, 'ascii');
  header.fill(0x20, 148, 156);
  header.write(typeFlag, 156, 1, 'ascii');
  header.write('ustar\0', 257, 6, 'ascii');
  header.write('00', 263, 2, 'ascii');
  let checksum = 0;
  for (let i = 0; i < 512; i += 1) checksum += header[i];
  header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');

  const padLen = (512 - (contentBuf.length % 512)) % 512;
  return Buffer.concat([header, contentBuf, Buffer.alloc(padLen, 0)]);
}

function packPluginTarGz(srcRoot, wrapperPrefix = 'Context-Buddy-main/plugin') {
  const chunks = [];
  function walk(dir, relPrefix = '') {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, ent.name);
      const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) walk(full, rel);
      else if (ent.isFile()) {
        chunks.push(createTarEntry(`${wrapperPrefix}/${rel}`, readFileSync(full), '0'));
      }
    }
  }
  walk(srcRoot);
  chunks.push(Buffer.alloc(1024, 0));
  return gzipSync(Buffer.concat(chunks));
}

test('standalone install.mjs builds GitHub URLs, rejects unsafe tar entries, and installs via HTTP .tar.gz', async () => {
  assert.equal(
    buildArchiveUrl('strongerea-ops/Context-Buddy', 'main'),
    'https://github.com/strongerea-ops/Context-Buddy/archive/refs/heads/main.tar.gz',
  );
  assert.equal(
    buildArchiveUrl('strongerea-ops/Context-Buddy', 'v1.0.0'),
    'https://github.com/strongerea-ops/Context-Buddy/archive/refs/tags/v1.0.0.tar.gz',
  );

  const traversalTar = gzipSync(Buffer.concat([
    createTarEntry('Context-Buddy-main/plugin/../evil.txt', Buffer.from('nope'), '0'),
    Buffer.alloc(1024, 0),
  ]));
  const symlinkTar = gzipSync(Buffer.concat([
    createTarEntry('Context-Buddy-main/plugin/badlink', Buffer.alloc(0), '2'),
    Buffer.alloc(1024, 0),
  ]));
  const sandbox = makeTempDir('cb-remote-');
  try {
    assert.throws(() => extractPluginFromTarGz(traversalTar, join(sandbox, 'bad1')), /path traversal/);
    assert.throws(() => extractPluginFromTarGz(symlinkTar, join(sandbox, 'bad2')), /symlink/);

    const archiveBuf = packPluginTarGz(PLUGIN_SRC);
    const server = createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/gzip' });
      res.end(archiveBuf);
    });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    try {
      const { port } = server.address();
      const dest = join(sandbox, 'context-buddy');
      const res = await installFromRemote({
        url: `http://127.0.0.1:${port}/archive.tar.gz`,
        dest,
        lang: 'th',
        allowInsecureLocal: true,
      });
      assert.equal(res.filesInstalled, countFilesRecursive(PLUGIN_SRC));
      assert.equal(res.language, 'th');
      assert.equal(existsSync(join(dest, 'plugin.json')), true);
      assert.equal(existsSync(join(dest, 'sidecars', 'context_buddy', 'sprites', 'bowl_100.png')), true);
      assert.deepEqual(JSON.parse(readFileSync(join(dest, 'ui_config.json'), 'utf-8')), { language: 'th' });
    } finally {
      server.close();
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});

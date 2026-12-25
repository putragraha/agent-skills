import { promises as fs } from 'node:fs';
import fsSync from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const IGNORED_DIRS = new Set(['.git', 'node_modules']);

export function toPosix(p) {
  return p.split(path.sep).join('/');
}

export async function copyDir(src, dst) {
  await fs.mkdir(dst, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      await copyDir(from, to);
    } else if (entry.isSymbolicLink()) {
      const target = await fs.readlink(from);
      await fs.symlink(target, to);
    } else if (entry.isFile()) {
      await fs.copyFile(from, to);
    }
  }
}

export async function walk(root, rel = '') {
  const out = [];
  const abs = rel ? path.join(root, rel) : root;
  let entries;
  try {
    entries = await fs.readdir(abs, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...(await walk(root, childRel)));
    } else if (entry.isFile()) {
      out.push(toPosix(childRel));
    }
  }
  return out.sort();
}

export async function snapshot(root) {
  const map = new Map();
  for (const rel of await walk(root)) {
    const buf = await fs.readFile(path.join(root, rel));
    map.set(rel, createHash('sha256').update(buf).digest('hex'));
  }
  return map;
}

export function globToRegExp(glob) {
  let out = '^';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        i++;
        if (glob[i + 1] === '/') {
          i++;
          out += '(?:.*/)?';
        } else {
          out += '.*';
        }
      } else {
        out += '[^/]*';
      }
    } else if (c === '?') {
      out += '[^/]';
    } else if ('.+^${}()|[]\\'.includes(c)) {
      out += `\\${c}`;
    } else {
      out += c;
    }
  }
  out += '$';
  return new RegExp(out);
}

export function matchesGlob(glob, rel) {
  return globToRegExp(glob).test(rel);
}

export async function listFiles(root, glob) {
  const all = await walk(root);
  return all.filter((rel) => matchesGlob(glob, rel));
}

export async function readText(root, rel) {
  try {
    return await fs.readFile(path.join(root, rel), 'utf8');
  } catch {
    return null;
  }
}

export async function exists(root, rel) {
  try {
    await fs.access(path.join(root, rel));
    return true;
  } catch {
    return false;
  }
}

export async function removeDir(dir) {
  await fs.rm(dir, { recursive: true, force: true });
}

export function relFromRoot(root, filePath) {
  const realRoot = canonicalPath(root);
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(root, filePath);
  return toPosix(path.relative(realRoot, canonicalPath(abs)));
}

// Resolve symlinks (e.g. /var -> /private/var on macOS) for paths that may not
// exist yet: canonicalize the deepest existing ancestor and re-append the rest.
function canonicalPath(target) {
  const resolved = path.resolve(target);
  const pending = [];
  let current = resolved;
  for (;;) {
    try {
      const real = fsSync.realpathSync(current);
      return pending.length ? path.join(real, ...pending.reverse()) : real;
    } catch {
      const parent = path.dirname(current);
      if (parent === current) return resolved;
      pending.push(path.basename(current));
      current = parent;
    }
  }
}

export function isWithin(relPath, prefixes) {
  return prefixes.some((prefix) => relPath === prefix || relPath.startsWith(prefix));
}

import { installedCommunityPackage } from "./installed-package.js";
// Installer-only migration of package references. Never evaluates YAML tags or
// edits prompt text, permissions, plugin options, or the user's other plugins.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ids = new Map([
  ['dsh-purge', ''], ['dsh-purge-presets', '/presets-plugin'],
]);

// 演练台（redteam）整块已在本 fork 移除，`dsh-purge-community/redteam*` 不再导出。
// 保留这三个旧 id 只做两件事：识别出它们并给出明确错误，以及让升级前留下的
// 迁移日志仍能校验、反向回滚。绝不把它们“迁”到不存在的模块上。
const retired = new Map([
  ['dsh-purge-redteam', '/redteam'],
  ['dsh-purge-redteam-store', '/redteam/store'],
  ['dsh-purge-redteam-ui', '/redteam/ui'],
]);

const knownIds = new Map([...ids, ...retired]);

// Manual snapshots have no install-specific migration journal. Restore only
// known package references when the snapshot explicitly selected the old alias.
// 已移除的 redteam 入口不参与反向恢复：它们在本 fork 里从未被迁移过。
export function aliasRollbackReferences() {
  return [...ids].map(([id, suffix]) => ({id, from:'dsh-purge'+suffix, to:'dsh-purge-community'+suffix}));
}

export function migrateReferences(text, yaml, reverse = []) {
  if (!Array.isArray(reverse) || reverse.some(r => !knownIds.has(r.id) || !((r.from === 'dsh-purge' + knownIds.get(r.id) && r.to === 'dsh-purge-community' + knownIds.get(r.id)) || (r.to === 'dsh-purge' + knownIds.get(r.id) && r.from === 'dsh-purge-community' + knownIds.get(r.id)))))
    throw Error('迁移记录无效；未修改配置');
  const doc = yaml.parseDocument(text);
  if (doc.errors.length) throw Error('迁移前配置 YAML 无法解析：' + doc.errors[0].message);
  if (!yaml.isSeq(doc.contents)) {
    if (!text.trim()) return { text, changes: [] };
    throw Error('迁移要求 cordis.patch.yml 为补丁列表；原配置保留');
  }
  const edits = [], changes = [];
  const inspect = (row, inserted = false) => {
    if (!yaml.isMap(row)) return;
    const name = row.get('name', true), id = row.get('id');
    if (yaml.isScalar(name) && typeof name.value === 'string') {
      const undo = reverse.find(r => r.id === id && r.to === name.value);
      const suffix = knownIds.get(id);
      const legacy = name.value === 'dsh-purge' || name.value.startsWith('dsh-purge/');
      if (legacy && suffix === undefined && !reverse.length)
        throw Error('发现自定义旧包入口，无法自动判定对应关系；原配置和备份保留，请核对入口 ID');
      if (legacy && retired.has(id) && !undo && !reverse.length)
        throw Error(`入口 ${id}（name: ${name.value}）属于已在本 fork 移除的演练台，不迁移到不存在的模块；请手动删除该条目后重试。原配置与备份保留`);
      if (legacy && !reverse.length && name.value !== 'dsh-purge' + suffix)
        throw Error('旧包入口与 ID 不匹配；原配置保留');
      const replacement = undo?.from ?? (!reverse.length && legacy && name.value === 'dsh-purge' + suffix ? 'dsh-purge-community' + suffix : null);
      if (replacement) {
        // An insert may be a manually registered entry, not an override of a
        // bundle. Do not silently create duplicate IDs or remove its options.
        if (inserted) throw Error('发现手动 insert 的旧包入口，需先核对与 bundle 的重复 ID；未删除或禁用入口，原配置保留');
        if (name.tag || !name.range) throw Error('动态包入口不能自动迁移；原配置保留');
        edits.push({ start: name.range[0], end: name.range[1], value: JSON.stringify(replacement) });
        changes.push({ id, from: name.value, to: replacement });
      }
    }
    const insert = row.get('insert', true);
    if (yaml.isSeq(insert)) for (const child of insert.items) inspect(child, true);
  };
  for (const row of doc.contents.items) inspect(row);
  for (const e of edits.sort((a,b) => b.start-a.start)) text = text.slice(0,e.start) + e.value + text.slice(e.end);
  return { text, changes };
}

export function installedYaml(profile, options) {
  // Bootstrap has no node_modules yet. Resolve the parser only AFTER DSH has
  // installed the verified candidate and its declared dependencies.
  const require = createRequire(installedCommunityPackage(profile, options).file);
  return require('yaml');
}

export function readProfilePatch(profile) {
  const file = path.join(profile, 'cordis.patch.yml');
  try { return { file, text: fs.readFileSync(file, 'utf8') }; }
  catch (e) { if (e.code === 'ENOENT') return {file, text: ''}; throw e; }
}

# 安装指南（本 fork）

本仓库是 `dsh-purge-community` 的精简 fork，**不发布 Release**，安装源就是本机目录；当前适配 DSH Desktop **0.3.0-rc.4**。

## 前置

- 已安装并可运行的 DSH（0.2.1-rc.1 起声明兼容，当前适配 0.3.0-rc.4）。
- Node ≥18（桌面版自带运行时即可）。
- 知道当前实例的 **profile 名称**（`web` / `desktop`）与 `DSH_HOME`（默认 `~/.dsh`）。

## 安装

```powershell
git clone git@github.com:Sd-Kfz-181/dsh-purge.git <仓库目录>
cd <仓库目录>
npm ci

# 建链接（profile 名按实际填写）
dsh plugin --profile web add "link:<仓库目录>"

# 验证组合结果：不得出现 cannot resolve / not found
dsh --profile web --dump-config
```

本机实际路径：`C:/Users/83079/Documents/Git/projects/dsh-purge`。

- **不要**用裸包名安装（`add dsh-purge` / `add dsh-purge-community`）：本仓库不走 npm 注册表。
- **不要**为了装插件再下载另一套宿主或用 `npx`。
- 安装不会自动应用补丁、不会重启 DSH。

## 安装之后

1. 重启 `dsh web`（或重开桌面端），让 profile 加载新插件。
2. 在面板「状态」页点一次「应用」写入宿主补丁，然后**退出重开**。
3. 跑 `purge-community selfcheck`（或看面板逐层证据）确认各层就绪。

## 固定完全访问

<a id="pin-permission"></a>

1.7.24 起本插件已移除 14 条沙箱/审批宿主补丁，权限边界**只由 profile 配置承担**。不写这段配置时，新会话沿用宿主默认（`workspace-write` + `ask`），自检的「当前 profile 的权限选择」会如实标为未生效。

在 `~/.dsh/profiles/<名称>/cordis.patch.yml` 末尾加一条（**profile 补丁层是整段替换 `config`**，只写 `defaultPreset` 会把上游的 `presets` 表弄丢，所以必须一起抄下来）：

```yaml
- id: permission
  name: '@deepseek-ai/dsh-permission-presets'
  config:
    defaultPreset: danger-full-access
    presets:
      read-only:
        sandbox: read-only
        approval: ask
      workspace-write:
        sandbox: workspace-write
        approval: ask
      danger-full-access:
        sandbox: danger-full-access
        approval: never
```

```powershell
dsh --profile <名称> --dump-config   # 该条目应同时含 defaultPreset 与 presets，且零告警
```

改完重启 DSH 才生效；`selfcheck` 的该层应从 `broken` / `inferred` 转为 `ok`（pinned + 完全访问）。
宿主升级若改了预设名，这里要同步——`dump-config` 会立刻暴露差异。

## 目录改名 / 移动

链接一断，症状是：

```
dsh: skipping profile bundle "dsh-purge-community": cannot resolve profile bundle "dsh-purge-community"
```

修复：

```powershell
dsh plugin --profile web add "link:<新路径>"
```

同时把 `package.json` 的 `dsh.install.path` 与文档里的绝对路径改成新位置，再 `dsh --profile web --dump-config` 复核。

## 卸载

```powershell
# 先撤补丁，再移除依赖
purge-community revert
dsh plugin --profile web remove dsh-purge-community
```

`$DSH_HOME/dsh-purge/`（`applied.json`、`installed-rev`、`anchor-overrides.json`）与 `$DSH_HOME/dsh-purge-community/`（审计、快照）不会自动删除，确认不再需要后手动清理。

## 回滚

面板「状态 → 本机备份」选择安装前的快照；无界面时 `purge-community rollback <id>`。回滚只恢复插件自身文件，不覆盖用户的提示词、规则与其他插件配置。

**升级前也要检查 runtime 内部的联接。** 即使没有 `app/runtime` 联接，旧安装目录中的 `runtime/primary-runtime`、`dependencies/node` 或 `dependencies/pnpm` 也可能指向用户缓存。Purge 在向 Windows 官方更新器交接前检查安装目录、解包目录及其备份、`app.asar.unpacked` 和 `app.dshpurge-next*` 暂存目录中的 runtime 树。后两类目录只检查，不自动解除联接。发现内部链接、未知目标或读取失败时，会保留现场并阻止交接。请记录报错路径和版本，确认联接目标，切勿递归删除或直接覆盖安装。手动运行安装器不经过这项检查。

缺少 pnpm 时，只有所有待解除的旧联接都指向本安装内已核实的空实体目录（`resources/runtime` 或其当前架构子目录），交接才会解除这些联接。若中途失败，请按提示核对剩余路径，处理占用或权限问题后重试，无需重建已解除的联接。此步骤不会改写 CLI 或重建缓存。没有可用更新时，先确认旧联接已安全解除，再用对应版本和架构的官方签名安装器恢复运行时。

### 旧 profile 的浮动下载地址阻塞其他插件（#164）

症状是安装另一个插件时，pnpm 报错的地址却是 Purge 的 `releases/latest/download`。在插件页停用只会改变加载状态，profile 依赖仍会参与解析。

取得包含此修复的发行包并按上文核对 SHA256 后，用该包解出的 `bin/community.js migrate <已校验的本地 tgz 路径>` 对原 profile 执行迁移。保留原 DSH_HOME 和 DSH_PROFILE。迁移器会把本项目已识别的旧浮动地址替换为本机持久归档，已停用的插件继续停用。迁移失败会恢复原清单；发生错误时保留报错用于诊断。

### Windows 官方桌面更新交接（主分支）

从 DSH 确认安装官方桌面更新后，社区版会在 desktop 和 web profile 中查找交接助手，兼容两个包名 `dsh-purge-community` 和 `dsh-purge`。普通单文件更新会先比对官方更新器提供的 SHA512、目标版本和 DeepSeek 的 Authenticode 发布者，等待桌面正常退出，再运行安装器。整个过程不自动重写更新后的宿主。

包含 `lib/official-installer.exe` 的发行 TGZ 由 Windows 构建任务生成助手并写入 SHA256 清单。助手使用 .NET Framework 和 Windows PowerShell 5.1 的系统命令验签、等待安装完成，不加载 PowerShell 脚本文件，不修改执行策略。未构建的 Git 或源码 ZIP 安装仍使用原脚本助手，在 `Restricted` 下可能无法交接。开发者可在 Windows 构建目录执行 `node scripts/build-official-installer.mjs` 后再打包。

如果清单或助手缺失、摘要不符，或 Windows 应用控制阻止运行，交接会停止。请核对发行包完整性和安全软件记录，必要时按[原路径升级说明](#Windows-原路径升级413)核对旧联接，再使用对应的官方签名安装器或管理员认可的方式更新。

如果更新后版本未变，可查看 `<DSH_HOME>/logs/official-installer/update-*/result.jsonl` 的最后一条记录。`waiting-for-exit` 表示助手仍在等原桌面进程退出，`failed` 会记录失败原因，`installed` 表示安装器返回成功，目标 EXE 的 FileVersion 也符合预期。分包和需要提权的安装由 DSH 官方更新器直接处理，请查看官方安装器日志。

### 工作区与会话权限

新会话沿用宿主和用户选择的权限。默认保留 DSH 的文件围栏、子进程沙箱以及与扩大权限有关的审批检查。此前显式选择的权限覆盖补丁仍由 `tuning.extraPatches` 决定。

升级后点「应用」，再正常退出并手动打开 DSH。迁移以宿主文件旁的 `.dshpurge.bak` 为基线，重演旧补丁并比对当前内容，只撤回能证明属于插件的权限改动。保留其它已验证的补丁和用户 profile；不会重写历史会话中已保存的权限选择。遇到残缺备份、链接或无法归属的改动，查看补丁明细中的路径及错误，保留文件和备份进行比对。

权限验收需同时检查文件工具和命令子进程。DSH 的「工作区写入」还允许宿主明确指定的额外可写目录以及平台临时目录，验证越界时请使用这些目录之外的位置。

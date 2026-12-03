# 安装指南（本 fork）

本仓库是 `dsh-purge-community` 的精简 fork，**不发布 Release**，安装源就是本机目录。

## 前置

- 已安装并可运行的 DSH（本机已验证 0.2.2-rc.5；0.2.1-rc.1 起声明兼容）。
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

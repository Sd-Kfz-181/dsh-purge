<div align="center">

# dsh-purge Community（本机精简 fork）

**让 AI 更专注地辅助你的学习与动手实验。**

给 DeepSeek Harness 的自托管控件（俗称「破甲」插件）· 73 条宿主补丁 · 状态自检 · 左侧栏整页设置

当前版本 **1.10.4** · 适配 **DSH Desktop 0.3.0-rc.4**（0.3.0-rc.3 / rc.2 / rc.1 与 0.2.2 / 0.2.1 历史版本见兼容矩阵）

**宿主范围**　目前支持官方 Desktop 和 Web。TUI、headless 暂无独立适配，文件自检无法确认会话中的预设注册或重启目标。多 profile 环境请核对实际运行的 profile 和宿主目录。第三方客户端的外壳版本与内核版本要分别记录，内核相同也可能使用不同的更新器和插件面板。

</div>

---

## 这个 fork 是什么

本仓库 fork 自 [kingcharleslzy-ai/dsh-purge](https://github.com/kingcharleslzy-ai/dsh-purge)（社区维护版），**按个人自用范围做了功能简化**：

| 保留 | 移除 |
| --- | --- |
| 宿主补丁 73 条、提示词注入与去身份、规则集、`unrestricted` 预设、备份 / 回滚 / 应用、面板与 `purge-community` CLI、远程更新检查 | 红队演练台（`lib/redteam`、`presets/redteam`、`skills/redteam`、演练台面板与授权门）、社区市场索引（`market/`）、GitHub Actions 工作流（`.github/`）、社区安装器（`scripts/install.*`）、上游发行史文档（`docs/releases/`、`docs/upstream/`） |

被移除的部分没有留在代码里做「隐藏开关」：相关模块、路由、locale 文案、面板页签与测试一并删除，`client.js` 由面板源码重新构建（699 KB → 308 KB）。

**原项目与作者**：小杨 / YuJunZhiXue 是历史上游 dsh-purge 的作者署名；社区版由 kingcharleslzy-ai 维护。本 fork 保留上游版权与 MIT 许可证，详见 [NOTICE.md](NOTICE.md) 与 [LICENSE](LICENSE)。

## 它是什么

一个跑在你自己机器上的 Harness 附加组件，把日常使用里最消耗注意力的事收敛到一处：

- **看清楚状态**：安装、补丁、注入到底有没有就绪，一屏面板或一条命令给结论；
- **少一些往返**：把反复出现的确认与打断，收敛成一次设置；
- **随时能回去**：应用、回滚、开关都留记录，操作前自动快照；
- **方便做实验**：提示词、规则、预设集中管理，改坏了能撤。

社区里通常叫它「破甲」或「无限制模式」插件——指的是它降低了交互层面的摩擦；它不改模型本身，也不改变你要做的事。

## 设计原则

| 原则 | 含义 |
| --- | --- |
| 本机优先 | 全部逻辑在本机运行，不改云端账号、不上传提示词或配置 |
| 可见 | 每个动作都有状态与证据，不靠「应该生效了」这种判断 |
| 可回滚 | 应用 / 安装 / 回滚前自动快照，保留原文件与校验清单 |
| 不替你做决定 | 只减少摩擦，不改变你的目标；改什么、开什么，都由你确认 |

## 安装

本 fork **不发布 Release**，安装源就是本机目录（开发式安装，改源码即生效）：

```powershell
# 1. 克隆（SSH 需要已配置好的 key）
git clone git@github.com:Sd-Kfz-181/dsh-purge.git <仓库目录>
cd <仓库目录>
npm ci

# 2. 以 link: 装进当前 profile（profile 名按实际填写，web / desktop）
dsh plugin --profile web add "link:<仓库目录>"

# 3. 组合结果必须无 cannot resolve / not found
dsh --profile web --dump-config
```

本机工作区里的实际路径是 `C:/Users/83079/Documents/Git/projects/dsh-purge`。

- **不要** `dsh plugin add dsh-purge`（裸包名）：本项目通过 GitHub 发行，不走 npm；
- **不要**为了装插件再 `npx` 下载另一套宿主；
- 装完不自动应用补丁、不自动重启——这两步由你自己点。

## 面板

左侧栏一整页，不做悬浮按钮：

- **状态**：宿主版本与兼容级别、补丁逐条证据、磁盘写入计数、备份入口；
- **提示词**：注入正文、破甲强化段、按预设排除；
- **规则**：规则集与工作区策略；
- **技能**：DSH 技能目录；
- **更多**：会话外观与服务器设置。

CLI 与面板同源，常用命令：

```powershell
purge-community status          # 宿主路径、补丁计数
purge-community selfcheck       # 逐层证据；broken → 退出码 1
purge-community diagnose        # 锚点漂移诊断
purge-community apply | revert  # 写入补丁 / 撤销补丁
purge-community backup | rollback <id>
```

`purge-community` 不一定在 PATH 里，可直接用当前 profile 的 `bin/community.js`。

## 更新

保留上游的远程更新链路（匿名下载 GitHub Releases、SHA256 校验、镜像与代理支持），但**本 fork 不发布发行版**，因此检查更新会明确报「没有可用发行版」，不会替换本地代码。要跟进上游：

```powershell
git fetch upstream
git log --oneline HEAD..upstream/master    # 先看上游改了什么
git merge upstream/master                  # 冲突集中在被删模块时，按"保留删除"处理
```

## 兼容性

| 组件 | 值 |
| --- | --- |
| 插件 | `dsh-purge-community` 1.10.4 |
| 已验证宿主 | DSH 0.3.0-rc.4 / 0.3.0-rc.3 / 0.3.0-rc.2 / 0.3.0-rc.1、0.2.2-rc.3 / rc.2 / rc.1、0.2.1-rc.1 / rc.2 / rc.3 / rc.5 |
| 清单声明 | `dsh.compatibility.dsh = ">=0.2.1-rc.1 <0.4.0-0"` |
| Node | ≥18（桌面版自带运行时即可） |
| 宿主升级后 | 点「应用」→ 退出重开 → `purge-community selfcheck` 看是否全绿 |

## 开发与验证

```powershell
npm test                  # 776 个用例（移除演练台/市场前是 812）
npm run check:docs        # 版本号与文档首屏一致性
npm run check:client      # 面板产物与源码一致（不一致请 npm run build:client）
npm run build:client      # 由 packages/purge-panel 源码重建 client.js
```

改面板后必须重建 `client.js`，它是提交进仓库的构建产物，手改会在 `check:client` 处失败。

## 出问题怎么办

| 症状 | 先做什么 |
| --- | --- |
| `cannot resolve profile bundle "dsh-purge-community"` | 链接断了：重新 `dsh plugin --profile <名字> add "link:<仓库目录>"` |
| 补丁数少于分母 | 面板「状态」看逐条证据，pending 就点「应用」，drifted 用 `purge-community diagnose` |
| 模型开始推脱或要求确认 | `purge-community probe new` 看注入是否到达模型 |
| 想撤销一切 | `purge-community revert`（只撤补丁）/ `rollback <id>`（回滚插件） |

排障细节见 [docs/troubleshooting.md](docs/troubleshooting.md)，兼容边界见 [docs/compatibility.md](docs/compatibility.md)，面向 agent 的操作说明见 [AGENTS.md](AGENTS.md)。

## 许可证

MIT。上游版权与署名保留在 [NOTICE.md](NOTICE.md)；贡献者名单见 [CONTRIBUTORS.md](CONTRIBUTORS.md)。

# OpenClaw Model Switcher

一键安全切换 OpenClaw 主模型，避免手动改配置出错。

## 功能

- ✅ 自动列出所有可用模型并验证配置完整性
- ✅ 自动备份配置（出错可恢复）
- ✅ 自动设置备用模型
- ✅ 自动重启网关
- ✅ 支持任意已配置的模型

## 安装

```bash
# 克隆仓库
git clone https://github.com/yourusername/openclaw-model-switcher.git
cd openclaw-model-switcher

# 添加到 PATH
chmod +x switch-model
export PATH="$PWD:$PATH"

# 或者添加到 ~/.zshrc 永久生效
echo 'export PATH="/path/to/openclaw-model-switcher:$PATH"' >> ~/.zshrc
```

## 使用方法

```bash
# 查看所有模型
switch-model --list

# 一键切换模型
switch-model minimax/MiniMax-M2.1
switch-model kimi-code/kimi-for-coding
switch-model openai/gpt-4
```

## 快捷命令（推荐）

添加到 `~/.zshrc`：

```bash
alias switch-kimi='switch-model kimi-code/kimi-for-coding'
alias switch-minimax='switch-model minimax/MiniMax-M2.1'
alias switch-list='switch-model --list'
```

## 安全特性

- 💾 每次切换自动备份配置（`openclaw.json.backup.xxx`）
- ✅ 自动验证模型配置完整性（apiKey、api、baseUrl）
- ⚠️ 配置无效时拒绝切换并提示原因
- 🔄 自动设置备用模型

## License

MIT

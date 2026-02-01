#!/usr/bin/env node
/**
 * 安全切换 OpenClaw 主模型
 * 使用方法: node switch-model.js <模型名称>
 * 示例: node switch-model.js minimax
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const CONFIG_PATH = path.join(process.env.HOME, '.openclaw', 'openclaw.json');

// 颜色输出
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function loadConfig() {
  try {
    const data = fs.readFileSync(CONFIG_PATH, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    log(`❌ 无法读取配置: ${e.message}`, 'red');
    process.exit(1);
  }
}

function saveConfig(config) {
  try {
    // 验证 JSON 有效性
    const jsonStr = JSON.stringify(config, null, 2);
    JSON.parse(jsonStr); // 双重验证
    
    // 备份原配置
    const backupPath = `${CONFIG_PATH}.backup.${Date.now()}`;
    fs.copyFileSync(CONFIG_PATH, backupPath);
    log(`💾 配置已备份: ${backupPath}`, 'blue');
    
    // 写入新配置
    fs.writeFileSync(CONFIG_PATH, jsonStr, 'utf8');
    return true;
  } catch (e) {
    log(`❌ 保存配置失败: ${e.message}`, 'red');
    return false;
  }
}

function listAvailableModels(config) {
  const providers = config.models?.providers || {};
  const models = [];
  
  for (const [providerName, provider] of Object.entries(providers)) {
    if (provider.models && Array.isArray(provider.models)) {
      for (const model of provider.models) {
        const fullId = `${providerName}/${model.id}`;
        const hasApiKey = !!provider.apiKey;
        const hasApi = !!provider.api;
        const hasBaseUrl = !!provider.baseUrl;
        
        models.push({
          fullId,
          provider: providerName,
          modelId: model.id,
          name: model.name || model.id,
          ready: hasApiKey && hasApi && hasBaseUrl,
          issues: []
        });
      }
    }
  }
  
  return models;
}

function validateModel(config, modelFullId) {
  const [providerName, modelId] = modelFullId.split('/');
  const provider = config.models?.providers?.[providerName];
  
  if (!provider) {
    return { valid: false, error: `提供商 ${providerName} 不存在` };
  }
  
  const model = provider.models?.find(m => m.id === modelId);
  if (!model) {
    return { valid: false, error: `模型 ${modelId} 不存在于 ${providerName}` };
  }
  
  const issues = [];
  if (!provider.apiKey) issues.push('缺少 apiKey');
  if (!provider.api) issues.push('缺少 api 字段');
  if (!provider.baseUrl) issues.push('缺少 baseUrl');
  
  return { 
    valid: issues.length === 0, 
    error: issues.join(', '),
    provider,
    model
  };
}

function switchModel(config, targetModel) {
  const validation = validateModel(config, targetModel);
  
  if (!validation.valid) {
    log(`❌ 模型配置无效: ${validation.error}`, 'red');
    return false;
  }
  
  const currentPrimary = config.agents?.defaults?.model?.primary;
  
  // 构建新的 fallbacks（排除目标模型）
  const allModels = listAvailableModels(config);
  const fallbacks = allModels
    .filter(m => m.fullId !== targetModel && m.ready)
    .map(m => m.fullId);
  
  // 更新配置
  config.agents = config.agents || {};
  config.agents.defaults = config.agents.defaults || {};
  config.agents.defaults.model = {
    primary: targetModel,
    fallbacks: fallbacks.slice(0, 3) // 最多3个备用
  };
  
  // 更新 models alias
  config.agents.defaults.models = {
    [targetModel]: { alias: validation.model.name || targetModel.split('/')[1] }
  };
  
  return saveConfig(config);
}

function restartGateway() {
  try {
    log('🔄 重启网关...', 'blue');
    execSync('openclaw gateway restart', { stdio: 'inherit' });
    return true;
  } catch (e) {
    log(`⚠️ 网关重启可能有问题: ${e.message}`, 'yellow');
    return false;
  }
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === '--list' || args[0] === '-l') {
    const config = loadConfig();
    const models = listAvailableModels(config);
    const current = config.agents?.defaults?.model?.primary || '未设置';
    
    log('\n📋 可用模型列表:', 'blue');
    log(`当前主模型: ${current}\n`, 'green');
    
    for (const model of models) {
      const status = model.ready ? '✅' : '⚠️';
      const current = model.fullId === config.agents?.defaults?.model?.primary ? ' [当前]' : '';
      log(`${status} ${model.fullId} - ${model.name}${current}`, model.ready ? 'green' : 'yellow');
    }
    
    log('\n使用方法: node switch-model.js <模型全名>', 'blue');
    log('示例: node switch-model.js minimax/MiniMax-M2.1', 'yellow');
    return;
  }
  
  const targetModel = args[0];
  
  log(`🎯 准备切换到: ${targetModel}`, 'blue');
  
  const config = loadConfig();
  
  if (switchModel(config, targetModel)) {
    log('✅ 配置更新成功', 'green');
    
    if (restartGateway()) {
      log('✅ 网关重启成功', 'green');
      log(`\n🎉 主模型已切换为: ${targetModel}`, 'green');
    } else {
      log('\n⚠️ 请手动运行: openclaw gateway restart', 'yellow');
    }
  } else {
    log('❌ 切换失败', 'red');
    process.exit(1);
  }
}

main();

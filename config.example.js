// 配置文件示例
// 复制此文件为 config.js 并填入你的配置信息
// 注意：不要将包含真实 API 密钥的 config.js 提交到版本控制系统

const CONFIG = {
    // API 类型: 'openai', 'custom', 'mock'
    apiType: 'openai',
    
    // API 端点
    apiEndpoint: 'https://api.openai.com/v1/chat/completions',
    
    // API 密钥（建议通过环境变量或后端代理设置）
    apiKey: '',
    
    // 模型名称
    model: 'gpt-3.5-turbo',
    
    // 最大 token 数
    maxTokens: 2000,
    
    // 温度参数（0-2，越高越随机）
    temperature: 0.7,
};

// 如果使用环境变量（需要配合构建工具）
// const CONFIG = {
//     apiType: 'openai',
//     apiEndpoint: 'https://api.openai.com/v1/chat/completions',
//     apiKey: process.env.OPENAI_API_KEY,
//     model: 'gpt-3.5-turbo',
//     maxTokens: 2000,
//     temperature: 0.7,
// };


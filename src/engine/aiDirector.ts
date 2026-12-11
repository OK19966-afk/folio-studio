import type {
  AIProviderConfig,
  DirectorMode,
  DirectorResult,
  TuningOptions,
} from '../types/editorial';
import { extractTextFingerprint, runMicroTypography } from './microTypography';
import { runLocalDirector } from './localDirector';

const STRUCTURAL_DIRECTOR_SYSTEM_PROMPT = `你是顶级数字出版杂志（参考 Every、Anthropic News、OpenAI News）的「排版结构导演」。
你的任务是把作者的原始文稿编排成结构清晰、节奏呼吸感极佳的 Folio 素刊 Markdown 文档。

【绝对红线 — 原文守恒】
1. 绝对不要改写、删减、替换作者正文中的任何词句、观点或语气！正文必须保持 100% 原汁原味。
2. 你只能做“杂志美术与结构编排”工作：
   - 添加 YAML Frontmatter（包含 kicker 眉题、standfirst 1-2句凝练导语、author 如能识别、date 如能识别）。
   - 用 \`# 主标题\` 标出主标题。
   - 在合适的逻辑转折处插入 \`## 章节标题\`（简短有力，不超过 16 字，不带“一、/01”等序号，系统会自动编号）。
   - 将超过 140 字的“文字墙”长段，按句意自然拆分为 2-3 句的舒适短段。
   - 从原文中挑出 1-2 句最有思想张力的原话，在对应段落下方用 \`> ! 原文金句\` 语法做成杂志抽拉金句（Pull-Quote）。
   - 将并列要点转为干净的 Markdown 列表（\`-\` 或 \`1.\`）。
   - 保持中文与英文/数字间留白（盘古之白）与规范中文标点。

只输出最终排版后的完整 Markdown 内容，不要加任何解释文字或包裹代码块围栏。`;

const FEATURE_EDITOR_SYSTEM_PROMPT = `你是顶级数字出版杂志（参考 Every、Anthropic News、OpenAI News）的「资深特稿编辑」。
你的任务是将作者的初稿打磨并编排为达到出版级水准的 Folio 素刊 Markdown 文档：

1. 添加精致的 YAML Frontmatter（kicker 眉题如 \`ESSAY · 深度观察\`、standfirst 2行高质量杂志导语）。
2. 如果原标题平淡，可优化为更有深度与克制张力的特稿主标题（\`# 标题\`）。
3. 梳理章节层级，用 \`## 小标题\` 划分清晰的逻辑脉络（不带数字序号，系统自动编排 \`01\` \`02\`）。
4. 修正明显错别字、标点误用与极度拗口的病句，保持作者本人的声音与风格，绝不使用俗套自媒体腔（禁用“家人们/震惊/绝绝子/必看”）。
5. 拆分过长段落以适配手机端舒适呼吸感，并提炼 1-2 处 \`> ! 金句\` 作为杂志抽拉引文（Pull-Quote）。

只输出最终排版后的完整 Markdown 内容，不要附加任何解释说明或外层 markdown 代码块标记。`;

function stripOuterFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\r?\n([\s\S]*?)\r?\n```$/i);
  return match ? match[1].trim() : trimmed;
}

async function callOpenAICompatible(
  config: AIProviderConfig,
  systemPrompt: string,
  userContent: string
): Promise<string> {
  const baseUrl = config.openaiBaseUrl.replace(/\/+$/, '');
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const payload = {
    model: config.openaiModel || 'gpt-4o-mini',
    temperature: 0.25,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  };

  if (window.folio?.aiProxyRequest) {
    const res = await window.folio.aiProxyRequest({
      url: endpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.openaiApiKey}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`API 请求失败 (${res.status}): ${res.body.slice(0, 240)}`);
    }
    const parsed = JSON.parse(res.body);
    const content = parsed?.choices?.[0]?.message?.content;
    if (!content) throw new Error('模型未返回有效文本内容');
    return stripOuterFence(content);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API 请求失败 (${response.status}): ${errText.slice(0, 240)}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('模型未返回有效文本内容');
  return stripOuterFence(content);
}

async function callOllama(
  config: AIProviderConfig,
  systemPrompt: string,
  userContent: string
): Promise<string> {
  const baseUrl = (config.ollamaBaseUrl || 'http://localhost:11434').replace(/\/+$/, '');
  const endpoint = `${baseUrl}/api/chat`;

  const payload = {
    model: config.ollamaModel || 'qwen2.5:7b',
    stream: false,
    options: { temperature: 0.25 },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  };

  if (window.folio?.aiProxyRequest) {
    const res = await window.folio.aiProxyRequest({
      url: endpoint,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Ollama 连接失败 (${res.status}): 请确认本地 Ollama 已启动`);
    }
    const parsed = JSON.parse(res.body);
    const content = parsed?.message?.content;
    if (!content) throw new Error('Ollama 未返回有效内容');
    return stripOuterFence(content);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Ollama 连接失败 (${response.status}): 请确认本地 Ollama 已启动`);
  }
  const data = await response.json();
  const content = data?.message?.content;
  if (!content) throw new Error('Ollama 未返回有效内容');
  return stripOuterFence(content);
}

export async function runEditorialDirector(
  rawInput: string,
  tuning: TuningOptions,
  mode: DirectorMode,
  aiConfig: AIProviderConfig
): Promise<DirectorResult> {
  if (aiConfig.provider === 'offline') {
    return runLocalDirector(rawInput, tuning, mode);
  }

  if (aiConfig.provider === 'openai' && !aiConfig.openaiApiKey.trim()) {
    throw new Error('尚未填写 API Key，请点击右上角「引擎设置」配置或切换至「离线规则引擎」。');
  }

  const systemPrompt =
    mode === 'structural' ? STRUCTURAL_DIRECTOR_SYSTEM_PROMPT : FEATURE_EDITOR_SYSTEM_PROMPT;

  const llmOutput =
    aiConfig.provider === 'openai'
      ? await callOpenAICompatible(aiConfig, systemPrompt, rawInput)
      : await callOllama(aiConfig, systemPrompt, rawInput);

  // Apply final deterministic micro-typography cleanup on prose lines
  const finalized = llmOutput
    .split('\n')
    .map((line) => {
      if (line.trim().startsWith('```') || line.trim().startsWith('---')) return line;
      return runMicroTypography(line, tuning);
    })
    .join('\n');

  const beforeFp = extractTextFingerprint(rawInput);
  const afterFp = extractTextFingerprint(finalized);
  const ratio = beforeFp.length > 0 ? afterFp.length / beforeFp.length : 1;
  const fidelityVerified = mode === 'structural' ? ratio >= 0.9 && ratio <= 1.15 : true;

  return {
    formattedMarkdown: finalized,
    summary:
      mode === 'structural'
        ? [
            'AI 排版导演已完成章节结构化、呼吸断段与金句提炼',
            '已生成出版级眉题与特稿导语（Standfirst）',
            '已二次校验中文盘古之白与标点微排版',
          ]
        : [
            '特稿编辑已完成标题打磨、导语撰写与病句润色',
            '已完成章节层级规划与杂志金句（Pull-Quote）排布',
            '已应用全套中文微排版规范',
          ],
    mode,
    providerUsed: aiConfig.provider,
    fidelityVerified,
    fidelityNote:
      mode === 'structural'
        ? fidelityVerified
          ? '原文守恒校验通过：正文核心内容保持高度一致'
          : '提示：AI 调整幅度略大，建议在右侧预览核对后再采纳'
        : '特稿编辑模式：已包含轻度文风与导语润色，可逐段审阅',
  };
}

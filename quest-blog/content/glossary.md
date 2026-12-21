# Translation glossary (en ↔ zh)

One row per technical term, so both language versions of every post use the
same wording. `/translate-post` reads this before translating and adds a row
for each new term it had to decide on. Edit a row to change the house style;
the next translation follows it.

Conventions:

- "Keep" in the 中文 column means the English term stays as it is in Chinese
  text (the usual practice for that term among Chinese-speaking practitioners).
- On first use in a Chinese post, a translated term may carry the English in
  parentheses, e.g. 多重共线性（multicollinearity）. After that, use the Chinese alone.
- Abbreviations (OLS, GD, RAG, LoRA) are never translated.

## Machine learning basics

| English | 中文 | Notes |
| --- | --- | --- |
| gradient descent | 梯度下降 | |
| ordinary least squares (OLS) | 普通最小二乘法（OLS） | |
| normal equation | 正规方程 | |
| linear regression | 线性回归 | multiple linear regression: 多元线性回归 |
| cost function | 代价函数 | loss function: 损失函数; keep the author's choice of the two |
| hypothesis function | 假设函数 | |
| learning rate | 学习率 | |
| feature | 特征 | |
| training sample | 训练样本 | observation: 观测 |
| target | 目标值 | |
| parameter | 参数 | |
| derivative | 导数 | partial derivative: 偏导数; slope: 斜率 |
| convergence | 收敛 | diverge / divergent: 发散 |
| convex | 凸 | |
| normalization | 归一化 | standardization: 标准化 |
| non-invertible matrix | 不可逆矩阵 | |
| multicollinearity | 多重共线性 | |
| dimensionality reduction | 降维 | |
| overfitting | 过拟合 | underfitting: 欠拟合 |
| cross-validation | 交叉验证 | |
| ensemble | 集成 | |
| baseline | 基线 | |
| leaderboard | 排行榜 | Kaggle: public / private leaderboard 公榜 / 私榜 |

## LLMs and agents

| English | 中文 | Notes |
| --- | --- | --- |
| large language model (LLM) | 大语言模型（LLM） | |
| token | Keep | |
| prompt | 提示词 | "prompt" alone is also fine in casual passages |
| embedding | 嵌入 | embedding vector: 嵌入向量 |
| attention | 注意力 | self-attention: 自注意力 |
| Transformer | Keep | |
| fine-tuning | 微调 | |
| inference | 推理 | |
| reasoning | 推理 | add （reasoning） when it could be confused with inference |
| context window | 上下文窗口 | |
| hallucination | 幻觉 | |
| agent | 智能体 | "Agent" is fine in product names and headings |
| tool use / tool calling | 工具调用 | |
| retrieval-augmented generation (RAG) | 检索增强生成（RAG） | |
| reinforcement learning | 强化学习 | |
| reward | 奖励 | |
| policy | 策略 | |
| benchmark | 基准测试 | |

# 计量实验步骤设计器

一个用于经济学论文写作的本地静态网页工具。输入研究问题、样本结构、变量类型和识别基础后，自动生成计量实验设计建议，包括假设、模型、操作步骤、识别假设、诊断检验、稳健性检验和写作结构。

## 功能

- 根据样本类型推荐 OLS、FE/RE、DID、IV、RDD、PSM、Heckman、ESR、Tobit、Logit/Probit、Poisson 等方法
- 输出识别假设与适用边界
- 输出模型诊断和稳健性检验清单
- 支持复制结果和下载 Markdown
- 纯静态网页，无需后端

## 部署

本项目可直接部署到 GitHub Pages。

1. 将本仓库推送到 GitHub。
2. 在 GitHub 仓库中打开 `Settings`。
3. 进入 `Pages`。
4. Source 选择 `Deploy from a branch`。
5. Branch 选择 `main`，目录选择 `/root`。
6. 保存后等待 GitHub Pages 生成公开网址。

# SQL Forge V2


解压后在包目录用 Python 3.11+ 运行 `python serve.py`，打开 http://127.0.0.1:8773/work/quagent/ 。首次使用可直接选备件示例、检查项目设置、模拟生成并运行。页面“使用指南”介绍评分、存储、项目导出与恢复。浏览器直连需要联网和服务商允许跨域，模型列表检查只验证目录响应。

## 连接支持 stdio 的 MCP 客户端

从工作台导出含数据库的项目 JSON。在客户端注册本地服务。以下示例适用于使用 mcpServers 的客户端，请替换两个绝对路径。

```json
{"mcpServers":{"sql-forge":{"command":"python","args":["D:/SQLForge/mcp_server.py","--project","D:/SQLForge/sqlf-project.json"]}}}
```

请 Agent 先调用 get_project_context 和 get_feedback，读取最近 5 条已评分任务，按当前口径核对历史建议，再用 list_tables、describe_table 和 run_readonly_sql 验证结果。也可选择 analyze_business_question 提示。数据库在本机查询，客户端可能将工具返回内容发送给模型。项目文件含未加密的完整数据库，勿公开。修改后重新导出到指定位置并重启 MCP 服务以加载新快照。工作区记录 JSON 不含数据库。没有 stdio 支持时，可复制上下文，粘贴模型的 JSON 建议回页面。

## 构建与验证

在仓库根目录运行以下命令。下载包仅包含工作台、示例、练习、依赖、服务、测试及使用说明。

```sh
python scripts/build_sqlf_workbench.py
node --test work/quagent/tests/*.test.*
python -m unittest discover -s work/quagent/tests
```

模拟生成使用本地规则。页面直连按设置调用 Chat Completions 或 Messages，生成时可关闭历史评分。Python 服务保留旧版兼容路由。MCP 读取导出快照，调用方选择是否使用反馈。工作区保存在浏览器，项目导出包含最近 50 条任务。

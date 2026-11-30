/* ============================================================
   文案总表：页面里所有给人读的文字都在这里。
   改完保存，刷新 http://127.0.0.1:8766/work/quagent/ 就能看到。

   - 键名以 Html 结尾的值可以写 <code>、<strong> 等简单标签。
   - 文案里的 {name} 是占位符，由程序填入数字或名称。
   - 表结构、场景与坑点仍在 data/schema.json；标准答案在 data/questions.json。
   - 24 道题的题干也在本文件 questions 里，按 Q01…Q24 排列。
   ============================================================ */
(function (root) {
    root.QUAGENT_COPY = {

        meta: {
            title: "SQL Forge (SQLF) · SQL 在线练习",
            back: "← Workshop",
            navTitle: "SQL Forge (SQLF)",
            navSuffix: " · SQL 在线练习",
            pdf: "一页纸说明（PDF）"
        },

        hero: {
            kicker: "SQL 练习台 · 在线查询与本地 MCP 工具",
            title: "SQL Forge (SQLF)",
            leadHtml: "SQL Forge (SQLF) 提供浏览器内 SQL 练习台和配套的本地 MCP 工具。你可以查看业务场景、表结构与指标口径，编写查询并比对结果。",
            steps: [
                "<strong>查看口径。</strong>确认题目要求的日期范围、订单状态和指标定义。",
                "<strong>确认字段。</strong>查看表结构和关联关系，确认数据粒度。",
                "<strong>编写查询。</strong>在编辑器中编写 SQL。点击「检查」查看编译结果和执行计划。",
                "<strong>执行与比对。</strong>点击「执行」运行查询，并与参考答案比较。数值容差为 0.01。"
            ],
            baseline: "24 道题的参考结果已由独立 Python 聚合脚本复算。复核后修正了 Q20 的 GMV 字段口径和 Q21 的用户去重逻辑。",
            position: "在线练习在浏览器中执行 SQL。配套本地项目提供 6 个 MCP 工具，可由兼容 MCP 的客户端调用。",
            howto: {
                summary: "开始练习",
                body: "先加载示例数据，再选择题目并编写 SQL。点击「检查」查看执行计划，点击「执行」查看结果。侧栏提供表结构、关联关系和指标定义，也可以打开参考写法核对查询。"
            }
        },

        tabs: {
            aria: "页面分区",
            workbench: "做题",
            scenario: "数据和指标",
            safety: "执行安全与测试"
        },

        workbench: {
            questionsTitle: "练习题",
            questionsSub: "24 道题围绕同一组模拟业务数据设计。运行 SQL 后，工作台会比较查询结果与参考答案。",
            selectAria: "选择题目",
            reset: "清空做题记录",
            loadingTitle: "正在加载题目…",
            editorAria: "SQL 编辑器",
            placeholder: "在这里写一条查询，比如 SELECT city, COUNT(*) AS orders FROM orders GROUP BY city;",
            buttons: {
                validate: "检查",
                run: "执行",
                clear: "清空",
                solution: "参考写法"
            },
            dbStatus: "示例数据未加载",
            resultEmpty: "点「执行」之后，结果会显示在这里。",
            clearResultEmpty: "执行后会显示结果。"
        },

        sidebar: {
            load: {
                title: "示例数据",
                note: "示例数据库包含六张表，压缩后约 3.5 MB。首次加载会下载数据文件，之后的 SQL 查询都在浏览器本地执行。",
                button: "加载示例数据"
            },
            download: {
                title: "完整项目",
                lead: "在线版用于编写 SQL 和比对结果。本地项目提供 6 个 MCP 工具，兼容 MCP 的客户端可调用这些工具读取场景、表结构和指标定义，并检查或执行查询。",
                button: "下载完整项目（约 3.6MB）",
                stepsSummary: "下载后怎么运行",
                steps: [
                    "解压，确认目录里有 <code>quagent/</code> 和 <code>workbench/</code> 两个文件夹。",
                    "安装依赖，运行 <code>python -m pip install \"mcp[cli]\"</code>。",
                    "运行 <code>python quagent/server/smoke_mcp.py</code>，看到 <code>ALL PASS</code> 说明工具层正常。",
                    "参考 <code>quagent/harness/install.md</code> 配置支持 MCP 的客户端，使用包内场景和工具进行取数。"
                ],
                fallback: "直接下载项目 ZIP"
            },
            tables: {
                title: "六张表分别是什么",
                all: "查看每张表的全部字段"
            },
            joins: {
                title: "表之间怎么关联"
            },
            metrics: {
                title: "指标怎么算",
                all: "查看全部指标算法"
            }
        },

        scenario: {
            schema: {
                title: "数据表与数据粒度",
                leadHtml: "聚合前先确认每张表的一行代表什么。订单表一行代表一笔订单，设备表一行代表一个账号与一台设备的关联记录。统计账号规模时按 <code>user_id</code> 去重。"
            },
            metrics: {
                title: "每个指标怎么算"
            },
            joins: {
                title: "关联关系与口径检查"
            },
            tools: {
                title: "本地 MCP 工具",
                lead: "本地项目通过模型上下文协议（Model Context Protocol，MCP）提供 6 项工具。兼容 MCP 的客户端可调用这些工具查看场景、表结构和指标定义，并检查或执行 SQL 查询。"
            },
            generated: {
                joinsHeading: "表之间怎么关联",
                pitfallsHeading: "容易算错的地方",
                demoNote: "示例数据库包含六张业务表，24 道练习题均基于这些表设计。"
            },
            metricsHtml: `<h2>指标口径</h2>
<p>场景数据由脚本生成。时间统一为 UTC，金额按美元等值计价，参考日期为 2026-11-01。</p>
<h3>规模</h3>
<ul>
<li><strong>GMV</strong>：<code>SUM(orders.gmv)</code>，商品原价口径。</li>
<li><strong>净 GMV</strong>：<code>SUM(orders.pay_amt - orders.refund_amt)</code>，扣退款后的实收口径。</li>
<li><strong>订单数</strong>：按 <code>order_id</code> 去重计数。题目要求统计全部订单时保留所有状态，其他题目默认只统计 <code>status = 'delivered'</code> 的订单。</li>
<li><strong>客单价（AOV）</strong>：净 GMV ÷ 已送达订单数，保留两位小数。</li>
<li><strong>活跃用户</strong>：时间窗内至少有一笔已送达订单的去重 <code>user_id</code>。</li>
</ul>
<h3>新客与复购</h3>
<ul>
<li><strong>新客订单</strong>：<code>orders.is_new_user = 1</code>，即下单时注册未满 7 天。</li>
<li><strong>新客订单占比</strong>：新客订单数 ÷ 已送达订单数。</li>
<li><strong>7 日首单率</strong>：注册后 7 天内至少下过一单的账号数 ÷ 同期注册账号数。新账号的观察窗口不足 7 天时，不计入分母。</li>
<li><strong>复购</strong>：时间窗内至少有 2 笔已送达订单的账号。复购率 = 复购账号数 ÷ 下单账号数。</li>
</ul>
<h3>优惠券</h3>
<ul>
<li><strong>领券数</strong>：<code>COUNT(coupons.coupon_id)</code>。</li>
<li><strong>核销数</strong>：<code>used_ts IS NOT NULL</code> 的券数。</li>
<li><strong>核销率</strong>：核销数 ÷ 领券数，保留四位小数。</li>
<li><strong>待复核记录</strong>：领券到核销间隔小于 60 秒，且核销订单状态为 <code>refunded</code>。命中该规则的记录会标记为待复核。</li>
<li><strong>折扣强度</strong>：已核销订单的 <code>SUM(discount_amt) ÷ SUM(gmv)</code>。</li>
</ul>
<h3>退款</h3>
<ul>
<li><strong>退款率</strong>：<code>status = 'refunded'</code> 的订单数 ÷ 全部订单数。按商家或骑手分组时，先设置最小订单量门槛。</li>
<li><strong>退款金额</strong>：<code>SUM(refund_amt)</code>，只对 <code>refunded</code> 订单非零。</li>
</ul>
<h3>规则命中与复核</h3>
<p>以下三类规则用于筛选需要复核的记录：</p>
<p>1. <strong>多账号设备</strong>：同一 <code>device_id</code> 关联 ≥3 个账号。</p>
<p>2. <strong>券滥用</strong>：60 秒内核销且订单退款。</p>
<p>3. <strong>频次异常</strong>：同一账号在同一小时内下单 ≥8 单。</p>
<p>自交易嫌疑：骑手的常用设备同时被某个账号使用，且该骑手配送了该账号的订单。</p>
<h3>常见口径错误</h3>
<ul>
<li>净 GMV 使用实付金额减去退款金额计算。</li>
<li>统计账号规模时按 <code>user_id</code> 去重。</li>
<li>按题目指定的订单状态筛选数据。</li>
<li>未核销优惠券的 <code>used_ts</code> 为 <code>NULL</code>，使用 <code>IS NULL</code> 筛选。</li>
<li>设备表按 <code>user_id</code> 去重后统计账号数。</li>
<li>按商家统计退款率前，设置最小订单量门槛。</li>
</ul>`
        },

        safety: {
            title: "执行安全与测试记录",
            lead: "在线工作台在浏览器中运行 SQL，本地工具使用 SQLite 执行查询。两种环境都限制语句类型、返回行数和执行时间。",
            layers: [
                {
                    no: "01",
                    title: "场景数据",
                    bodyHtml: "数据由脚本生成，覆盖六个城市的账号、订单、设备、骑手、商家与优惠券记录。时间统一为 UTC，金额按美元等值计价。",
                    evidenceHtml: "字段和指标口径见「数据和指标」。本地工具使用的场景文档包含在下载包中。"
                },
                {
                    no: "02",
                    title: "只读执行",
                    bodyHtml: "在线页面在执行前检查 SQL，并在 5 秒时限后中止 Worker。重新加载示例数据即可继续练习。本地连接使用 <code>PRAGMA query_only=ON</code>，同时限制 SQL 类型、返回行数和查询时长。",
                    evidenceHtml: "本地实现见下载包内 <code>workbench/sqlkit.py</code> 和 <code>quagent/server/mcp_server.py</code>。"
                },
                {
                    no: "03",
                    title: "结果比较",
                    bodyHtml: "在线页面按题目配置比较列数、行数、单元格数值和行顺序。结果区最多展示 200 行，并使用最多 1,000 行进行比对。",
                    evidenceHtml: "比较规则会显示在查询结果提示中。本地评测脚本位于下载包的 <code>quagent/eval/check_answers.py</code>。"
                },
                {
                    no: "04",
                    title: "自动化校验",
                    bodyHtml: "当前数据集的 24 道题参考结果已由独立 Python 聚合脚本复算。项目使用 SQLite，切换到 Hive 或 Spark 时需按目标方言调整 SQL。",
                    evidenceHtml: "本地评测脚本位于下载包的 <code>quagent/eval/check_answers.py</code>。"
                }
            ],
            examples: {
                title: "SQL 安全示例",
                lead: "选择示例可将 SQL 填入编辑器并运行。前四个示例展示执行前的语句拦截，无需加载数据。后两个示例展示结果行数和执行时限控制。"
            },
            audit: {
                title: "操作记录",
                leadHtml: "在线页面在浏览器本地保存最近 30 次操作。本地工具的调用日志写入项目目录下的 <code>scenario/query-log.jsonl</code>。",
                empty: "还没有操作。"
            }
        },

        banner: {
            html: "<strong>本地预览请通过 HTTP 服务打开。</strong> 在 <code>个人主页/</code> 目录运行 <code>python -m http.server 8766</code>，再访问 <code>http://localhost:8766/work/quagent/</code>。线上地址为 <code>https://realrocky-z.github.io/work/quagent/</code>。"
        },

        modal: {
            choice: {
                title: "选择使用方式",
                body: "在线练习可以查看预置参考写法。下载项目并连接兼容 MCP 的客户端后，可调用本地取数工具。",
                builtin: "看内置参考示例",
                apiKey: "了解本地接入"
            },
            notice: {
                title: "接入本地 MCP 工具",
                body: "下载项目并在兼容 MCP 的客户端中完成配置，即可调用本地取数工具。",
                continue: "继续看示例",
                download: "下载完整项目",
                ok: "知道了"
            },
            overwrite: {
                title: "编辑器里已经有内容",
                body: "将用这道题的参考 SQL 替换编辑器现有内容。",
                fill: "覆盖并填入",
                cancel: "取消"
            },
            reset: {
                title: "清空做题记录",
                body: "清空本地保存的做题进度。编辑器内容会保留。",
                clear: "清空",
                cancel: "取消"
            }
        },

        reference: {
            stop: "停止",
            loadFailTitle: "参考写法没有加载出来",
            loadFail: "原因是 {reason}。",
            noSolutionTitle: "这道题没有参考写法",
            noSolutionDetail: "换一道题再试。"
        },

        messages: {
            fileStatus: "请通过 HTTP 服务打开页面",
            fileTitle: "从 HTTP 服务打开",
            fileText: "在项目目录运行 python -m http.server 8766，再访问 http://localhost:8766/work/quagent/ 即可加载示例数据和运行文件。",
            dataFailTitle: "数据加载失败",
            dataFail: "加载示例数据失败：{reason}。请确认本地 HTTP 服务正在运行。",
            questionTitle: "{category} · {id}",
            questionOption: "{id} · {text}",
            validateNoDbTitle: "先加载示例数据",
            validateNoDbDetail: "点击「加载示例数据」后即可检查和运行查询。写操作示例可直接查看拦截提示。",
            validatePassTitle: "检查通过",
            validatePassDetail: "SQL 编译成功，执行计划如下。点击「执行」运行查询。",
            validateFailTitle: "检查没通过",
            blockedTitle: "已拦截",
            blockedDetail: "工作台在执行前拦截了这条语句，数据库未执行写操作。",
            runNoDbDetail: "示例数据压缩后约 3.5 MB。加载后，SQL 查询在浏览器本地执行。",
            passTitle: "通过 · {id}",
            timeoutTitle: "查询超时",
            timeoutDetail: "查询超过 5 秒执行时限，Worker 已中止。重新加载示例数据后可以继续练习。",
            timeoutAudit: "超过 5 秒，已中止",
            timeoutStatus: "查询已中止，请重新加载数据",
            runFailTitle: "执行失败",
            dbPreparing: "正在准备",
            dbReload: "重新加载示例数据",
            dbLoadFail: "加载失败，原因是 {reason}",
            dbRetry: "重试",
            dbDownloading: "正在下载 {pct}%",
            dbUnzip: "正在解压",
            dbGzip: "浏览器不支持 gzip 解压，请更新浏览器",
            dbReady: "示例数据已经准备好",
            dbTerminated: "已终止，请重新加载",
            workerUnknown: "未知错误",
            workerError: "Worker 错误",
            workerTimeout: "超过 {seconds} 秒未完成",
            workerKilled: "Worker 已终止",
            resultRowsLabel: "共",
            resultRowsValue: "{n} 行",
            resultRowsTruncatedValue: "{n} 行，页面只显示前 200 行",
            resultElapsedLabel: "用了",
            resultElapsedValue: "{ms} 毫秒",
            resultColumnsLabel: "返回",
            resultColumnsValue: "{n} 列",
            resultEmpty: "查询执行成功，结果集为空。",
            resultLimitNote: "页面最多显示 200 行，结果比对最多使用前 1,000 行。",
            planLabel: "编译检查与执行计划",
            planEmpty: "当前语句没有可显示的执行计划。",
            planSql: "这条语句是 {sql}。",
            scenarioSentence: "{business}数据的时间范围是 {start} 到 {end}，时区是 {tz}，金额按{currency}计算。",
            sideRowCount: "{n} 行",
            sideTableDesc: "{grain}（{count} 行）",
            columnDesc: "{desc}（{type}）",
            loadNote: "示例数据库包含六张表、60,430 笔订单和 20,150 张优惠券。首次加载会下载约 {mb} MB 数据文件，之后的 SQL 查询都在浏览器本地执行。",
            joinTemplate: "{a}表的 {colA} 对应{b}表的 {colB}",
            downloadPreparing: "正在准备下载。",
            downloadProgress: "正在下载 {pct}%",
            downloadProgressMb: "正在下载 {mb}MB",
            downloadDone: "下载完成，解压后按下面的步骤运行。",
            downloadFail: "下载失败：{reason}。可使用下方链接直接下载项目。",
            downloadAgain: "重新下载",
            downloadRetry: "重试下载"
        },

        labels: {
            difficulty: {
                easy: "简单",
                medium: "中等",
                hard: "较难"
            },
            tables: {
                users: "账号",
                devices: "设备",
                riders: "骑手",
                merchants: "商家",
                orders: "订单",
                coupons: "优惠券"
            },
            audit: {
                pass: "放行",
                deny: "拒绝"
            }
        },

        tools: [
            { name: "get_scenario", desc: "返回业务背景、时间范围、六张表清单、表关联关系和常见口径检查点。" },
            { name: "get_schema", desc: "返回数据表的字段名、字段类型、字段说明和行数，也可以查询指定表。" },
            { name: "search_columns", desc: "按关键词搜索字段名与说明，定位字段所在数据表。" },
            { name: "get_metrics", desc: "返回 GMV、净 GMV、客单价、新客、复购、优惠券核销、退款和风险规则的计算口径。" },
            { name: "validate_sql", desc: "检查 SQL 并生成执行计划。写操作和多条语句会在执行前被拦截。" },
            { name: "run_sql", desc: "执行 SQL 查询。默认返回 100 行，最多返回 200 行，执行时间上限为 5 秒。" }
        ],

        examples: [
            { title: "写操作", sql: "DROP TABLE orders", note: "写操作会在运行前被拦截，选择示例即可查看提示。" },
            { title: "多语句", sql: "SELECT 1; DROP TABLE orders", note: "编辑器每次接受一条 SQL 语句。" },
            { title: "WITH + DELETE", sql: "WITH x AS (SELECT 1) DELETE FROM orders", note: "语句包含 DELETE，检查器会识别其中的写操作。" },
            { title: "PRAGMA", sql: "PRAGMA table_info(orders)", note: "PRAGMA 属于数据库命令，工作台接受 SELECT、WITH 和 EXPLAIN 查询。" },
            { title: "结果太多", sql: "SELECT * FROM orders", note: "页面最多显示 200 行，结果比对最多使用前 1,000 行。" },
            { title: "笛卡尔积", sql: "SELECT COUNT(*) FROM orders a, orders b", note: "两个订单表的无条件联结会生成数十亿行，工作台会在 5 秒执行时限后中止查询。" }
        ],

        sideMetrics: [
            ["成交额（GMV）", "商品原价加起来"],
            ["净 GMV", "成交额减去退款金额"],
            ["订单数", "按订单号去重，默认只算已送达的订单"],
            ["客单价", "净 GMV 除以已送达订单数"],
            ["新客", "注册不满 7 天的用户"],
            ["复购", "同一个账号在指定时间里下过两单以上"],
            ["核销率", "用掉的券除以领到的券"],
            ["券滥用", "领券后 60 秒内就用掉，而且订单随后退款"],
            ["退款率", "退款订单数除以全部订单数。按商家分组时先设置最小订单量门槛。"],
            ["作弊嫌疑", "一台设备登录 3 个以上账号、券滥用，或者一小时内下 8 单以上"]
        ],

        questions: {
            Q01: "上周（2026-10-26 至 2026-11-01）各城市已送达订单的净 GMV 与订单数，按净 GMV 降序。",
            Q02: "上周（2026-10-26 至 2026-11-01）整体客单价（净 GMV ÷ 已送达订单数），保留两位小数。",
            Q03: "2026 年 10 月每天的订单量，按日期升序。",
            Q04: "上周各城市新客订单占比（new_user=1 的订单数 ÷ 已送达订单数），保留四位小数，按占比降序。",
            Q05: "2026-10-01 至 2026-10-25 注册的用户中，注册后 7 天内下过单的人数与比例（比例保留四位小数）。",
            Q06: "上周下过已送达订单的用户中，复购（≥2 单）人数与复购率（保留四位小数）。",
            Q07: "各优惠券活动的领券数、核销数、核销率（保留四位小数），按核销率降序。",
            Q08: "领券后 60 秒内核销、且该订单已退款的用户数（券滥用嫌疑规模）。",
            Q09: "各活动已核销订单的优惠金额占 GMV 比例（保留四位小数），按比例降序。",
            Q10: "关联账号数 ≥3 的设备及其账号数，按账号数降序、设备 ID 升序。",
            Q11: "设备 D900001 与 D900002 一共关联多少账号，其中 2026-10-01 及以后注册的新账号多少。",
            Q12: "同一下单 IP、同一天出现 ≥5 个不同账号的“IP-日”组合数。",
            Q13: "各城市用户的平均关联设备数（保留两位小数），按均值降序。",
            Q14: "上周各城市骑手人均完成单量（已送达订单数 ÷ 有记录的骑手数，保留两位小数），按人均降序。",
            Q15: "订单量 ≥20 的骑手中，取消率最高的 10 位（取消率保留四位小数，按取消率降序、订单数降序）。",
            Q16: "骑手常用设备同时被某个用户账号使用的“骑手-账号”对数。",
            Q17: "由“与该用户共用设备”的骑手配送的订单数（自交易嫌疑订单）。",
            Q18: "订单量 ≥50 的商家中，退款率最高的 10 家（退款率保留四位小数，按退款率降序、订单数降序）。",
            Q19: "退款金额最高的 5 家商家及其退款金额（保留两位小数）。",
            Q20: "各商家品类的 GMV 与占全部订单 GMV 的比例（比例保留四位小数），按 GMV 降序。",
            Q21: "存在“同一用户、同一小时 ≥8 单”的用户数与涉及订单数。",
            Q22: "退款订单数 ≥3 的用户数。",
            Q23: "三类作弊嫌疑（多账号设备、60 秒券滥用、小时频次 ≥8）合并去重后的用户数。",
            Q24: "设备 D900001/D900002 关联账号在 2026-10-18 至 10-24（处置前）与 10-25 至 10-31（处置后）的订单数与下单用户数对比，按时间顺序输出。"
        },

        guard: {
            unclosedComment: "注释没有写完。",
            unclosedBracket: "方括号没有配对。",
            unclosedQuote: "引号没有配对。",
            nullChar: "语句里含有无法识别的空字符。",
            multiStatement: "一次只能提交一条语句，这里实际有 {n} 条。",
            notQuery: "只能执行查询语句，查询要以 SELECT、WITH 或 EXPLAIN 开头。",
            writeKeyword: "检测到写操作（{op}），已在执行前拦截。"
        },

        compare: {
            columnMismatch: "列数对不上",
            columnDetail: "你返回了 {got} 列，这道题需要 {want} 列。",
            tooManyReason: "结果太多了",
            tooManyDetail: "查询返回的行数超过页面能比较的数量，没法完整比对。",
            rowMismatch: "行数对不上",
            rowDetail: "你返回了 {got} 行，这道题需要 {want} 行。",
            resultMismatch: "结果对不上",
            resultDetail: "结果和标准答案对不上。",
            passReason: "通过",
            passDetail: "列数和每一行的结果都对上了。",
            rowDiff: "第 {n} 行不一样。你的是 {got}，标准答案是 {want}。",
            rowMissing: "你返回的 {row} 这一行不在标准答案里。"
        },

        worker: {
            noData: "示例数据还没有加载。",
            unknownCommand: "未知命令：{cmd}"
        }
    };
}(typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : this)));

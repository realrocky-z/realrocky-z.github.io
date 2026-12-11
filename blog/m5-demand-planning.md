---
title: 基于M5数据的多门店需求分析：销量预测到备货决策
date: 2026-12-11
draft: false
slug: m5-demand-planning
description: 从完整销售记录出发，比较28天销量预测与单周期备货方案，并通过模拟维修订单追踪到货和履约。
tags: [Statistics, Demand Forecasting, Inventory Planning]
---

<style>
.m5-article .equation{display:flex;align-items:center;justify-content:center;gap:1em;margin:1.4em 0;overflow-x:auto;padding:6px 0}
.m5-article .equation math{flex:1;min-width:0}.m5-article .eqno{color:var(--color-text-muted);font-size:.85em;flex:0 0 auto}
.m5-article .table-wrap{max-width:100%;overflow-x:auto}.m5-article figure{margin:2em 0}.m5-article figure img{width:100%;height:auto}.m5-article figcaption{color:var(--color-text-muted);font-size:.82em;line-height:1.7;margin-top:10px}
.m5-article .toc{padding:20px 24px;background:var(--color-bg-alt,#f7f2ec);border:1px solid var(--color-border,#e5ddd3);border-radius:8px;margin:0 0 2em}.m5-article .toc ul{margin:.4em 0}.m5-article .toctitle{font-weight:600}.m5-article pre{max-width:100%;overflow:auto}
.m5-article .toc summary{cursor:pointer;font-weight:600}
</style>

<div class="m5-article">
<details class="toc"><summary>文章目录</summary><ul>
<li><a href="#1">1. 数据来源与预处理</a><ul>
<li><a href="#11-m5">1.1 M5数据集与样本结构</a></li>
<li><a href="#12">1.2 销量、日历和价格表的变量说明</a></li>
<li><a href="#13">1.3 补充销量记录与完整日期范围</a></li>
</ul>
</li>
<li><a href="#2">2. 销售数据呈现的需求特征</a><ul>
<li><a href="#21-28">2.1 单日销售与28天预测目标</a></li>
<li><a href="#22">2.2 价格记录起点与零销量统计</a></li>
<li><a href="#23">2.3 销售频率和连续无销售时间</a></li>
<li><a href="#24">2.4 近期零销量之后的销售变化</a></li>
<li><a href="#25">2.5 销量集中与门店记录</a></li>
<li><a href="#26">2.6 星期差异与长期变化</a></li>
</ul>
</li>
<li><a href="#3">3. 训练样本与评价安排</a><ul>
<li><a href="#31">3.1 预测误差的计算</a></li>
<li><a href="#32">3.2 训练样本与评价日期</a></li>
<li><a href="#33-364">3.3 连续364天的历史比较</a></li>
</ul>
</li>
<li><a href="#4">4. 候选预测方法</a><ul>
<li><a href="#41">4.1 近期销量和间歇销售方法</a></li>
<li><a href="#42-34">4.2 梯度提升树与34项输入</a></li>
<li><a href="#43">4.3 目标函数和参数比较</a></li>
</ul>
</li>
<li><a href="#5">5. 预测结果</a><ul>
<li><a href="#51">5.1 合并门店训练与简单基准</a></li>
<li><a href="#52">5.2 原实验组合及其后续表现</a></li>
<li><a href="#53">5.3 损失函数和日历特征的对照</a></li>
<li><a href="#54">5.4 不同门店和销量规模的误差</a></li>
</ul>
</li>
<li><a href="#6">6. 从预测误差计算单周期库存</a><ul>
<li><a href="#61">6.1 缺货和剩余的成本权衡</a></li>
<li><a href="#62">6.2 组内误差换算成目标库存</a></li>
<li><a href="#63">6.3 按时间顺序检验误差余量</a></li>
<li><a href="#64">6.4 原单周期方案的库存结果</a></li>
</ul>
</li>
<li><a href="#7">7. 订单到货时间与维修履约</a></li>
<li><a href="#8">8. 结论</a></li>
<li><a href="#_1">附录：参数比较与复核资料</a></li>
</ul></details><p>你的手机坏了，准备去维修。到了线下官方维修门店后，店员告知你，要三天后才能拿到你的手机。</p>
<p>你不禁在想：“难道官方维修店还修不好一个手机？”</p>
<p>问题出在了哪儿？</p>
<p>你的屏幕摔坏了，影响到了前置摄像头，你的前置摄像头、内屏、外屏都要更换。<strong>而线下维修店的前置摄像头零部件要两天后才能到货</strong>，第三天才能为你更换......</p>
<p>维修服务中的等待，有时来只自一个很小的零件，尽管其他部分没有问题，但设备却要等到这个零件到货后，完全维修好后，才能交还给用户。<strong>如果每次维修都要等货，那么用户将会对这家公司的产品失去耐心。好吧，损失了一个用户。</strong></p>
<p>为了减少这样的等待，避免造成不必要的损失，计划人员需要提前准备库存。</p>
<p>全部备货备得多多的，不就没问题了吗？</p>
<p>不行。如果某些零件使用率很低，会长期占用资金、仓储空间。因此，最理想的状态是，要找一个Balance。</p>
<p>补货计划，需要结合历史消耗、库存以及当前供应情况来看，还需要跟踪预测误差以及异常。</p>
<p>这项工作可以抽象成两个相互联系的统计任务：</p>
<ol>
<li>根据不同物料的消耗频率和波动特征<strong>预测未来需求</strong>；</li>
<li>在需求存在不确定性的条件下，<strong>预测备货数量</strong>。</li>
</ol>
<p>一个直观idea，是用最近一段时间的平均消耗预测下一周期。对于需求稳定、记录充足的物料，这种做法可能已经有效。<strong>但对于长期没有消耗、随后集中领用的物料</strong>，近期平均值却<strong>容易受少数观测影响</strong>。当同一种物料分布在多个服务地点时，各地点的记录可以提供了进一步的信息来源，我们可以<strong>利用统计学的方法</strong>，建立模型，据此估计单个地点难以识别的需求规律。</p>
<p>本文以M5多门店销售数据为例，研究销售频率差异与门店样本共享对28天累计销量预测的影响，并用预测误差构造单周期库存情景。M5 Accuracy采用28天统一预测期限，本文沿用该口径以便与公开方案比较。（注：在其他备件计划中，预测周期应按采购提前期<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>L</mi></mrow></math>与复查间隔<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>R</mi></mrow></math>确定保护期<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>L</mi><mo>&#x0002B;</mo><mi>R</mi></mrow></math>。例如，提前期两周、每周复查一次时，对应的计划目标约为21天，预测系统也应据此调整预测期。）</p>
<h2 id="1">1. 数据来源与预处理</h2>
<h3 id="11-m5">1.1 M5数据集与样本结构</h3>
<p><a href="https://www.kaggle.com/competitions/m5-forecasting-accuracy">M5 Forecasting</a>，以Walmart历史销售记录为基础开展预测，要求预测未来28天的每日销量。</p>
<p>这套数据包含美国California、Texas和Wisconsin的10家门店，食品、家庭用品和爱好用品三类共3049个商品。每个商品在每家门店分别记录，因而形成30,490条的商品—门店序列数据，记录覆盖2011年1月29日至2016年4月24日，共1913天，后续28天用于最终预测评估。</p>
<p>选择M5来做项目，是因为它同时提供了大量不同频率的销售序列，以及<strong>同一商品在多个地点的记录</strong>。前者支持我们研究零销量频率和非零销量大小，后者支持跨门店样本共享的对照。观测单位明确以后，预测目标可以落实到某个商品在某家门店未来28天记录到的销售件数。</p>
<h3 id="12">1.2 销量、日历和价格表的变量说明</h3>
<p>销量表<code>sales_train_validation.csv</code>每行对应一条商品—门店序列，包含5个标识字段和1913个销量字段，类别取值与含义如下：</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>字段</th>
<th>含义与类别预览</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>item_id</code></td>
<td>3049个商品编码，如 <code>HOBBIES_1_001</code>、<code>FOODS_1_001</code> etc.</td>
</tr>
<tr>
<td><code>cat_id</code></td>
<td>3个大类：<code>FOODS</code> 食品、<code>HOUSEHOLD</code> 家庭用品、<code>HOBBIES</code> 爱好用品</td>
</tr>
<tr>
<td><code>dept_id</code></td>
<td>7个部门：<code>FOODS_1</code>、<code>FOODS_2</code>、<code>FOODS_3</code>、<code>HOUSEHOLD_1</code>、<code>HOUSEHOLD_2</code>、<code>HOBBIES_1</code>、<code>HOBBIES_2</code></td>
</tr>
<tr>
<td><code>store_id</code></td>
<td>10家门店：<code>CA_1</code>、<code>CA_2</code>、<code>CA_3</code>、<code>CA_4</code>、<code>TX_1</code>、<code>TX_2</code>、<code>TX_3</code>、<code>WI_1</code>、<code>WI_2</code>、<code>WI_3</code></td>
</tr>
<tr>
<td><code>state_id</code></td>
<td>3个州：<code>CA</code>、<code>TX</code>、<code>WI</code></td>
</tr>
<tr>
<td><code>d_1</code> … <code>d_1913</code></td>
<td>对应日期的销量，单位为件，取值为非负整数</td>
</tr>
</tbody>
</table></div>
<p>日历表<code>calendar.csv</code>每行对应一天，共1969行。销量列的日期编号从2011年1月29日开始递增，因此可以通过自然日期与日历表连接。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>字段</th>
<th>含义与类别预览</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>date</code></td>
<td>自然日期，覆盖2011-01-29至2016-06-19</td>
</tr>
<tr>
<td><code>wm_yr_wk</code></td>
<td>Walmart 周编码，也是连接周价格的键，e.g. <code>11101</code></td>
</tr>
<tr>
<td><code>weekday</code>、<code>wday</code></td>
<td><code>Saturday</code>=1、<code>Sunday</code>=2、<code>Monday</code>=3、<code>Tuesday</code>=4、<code>Wednesday</code>=5、<code>Thursday</code>=6、<code>Friday</code>=7</td>
</tr>
<tr>
<td><code>month</code>、<code>year</code></td>
<td>月份1至12，年份2011至2016</td>
</tr>
<tr>
<td><code>event_name_1</code>、<code>event_name_2</code></td>
<td>事件名称，如 <code>Christmas</code>、<code>Thanksgiving</code>、<code>SuperBowl</code>、<code>Easter</code>。无事件日期为空</td>
</tr>
<tr>
<td><code>event_type_1</code>、<code>event_type_2</code></td>
<td><code>Religious</code>、<code>National</code>、<code>Cultural</code>、<code>Sporting</code>，无对应事件时为空</td>
</tr>
<tr>
<td><code>snap_CA</code>、<code>snap_TX</code>、<code>snap_WI</code></td>
<td>相应州当天的 SNAP 福利购买资格标记，取值为0或1</td>
</tr>
</tbody>
</table></div>
<blockquote>
<p>注：SNAP是美国补充营养援助计划，表中的0、1标记记录相应州在该日的福利购买资格。预测时可以据此统计未来区间中的相关日期数量，顾客实际使用福利的情况则需要由交易记录进一步确认。</p>
</blockquote>
<p>价格表<code>sell_prices.csv</code>共有6,841,121条周记录，商品编码<code>item_id</code>、门店编码<code>store_id</code>和Walmart周编码<code>wm_yr_wk</code>共同确定一个商品在一家门店某周的价格，价格字段<code>sell_price</code>以美元/件计量。周价格中位数为3.47美元，25%和75%分位数分别为2.18和5.84美元，最小值与最大值分别为0.01和107.32美元。连接价格表既可以观察价格变化，也可以检查商品记录从何时开始出现。</p>
<p>全部类别取值保存在<a href="../assets/blog/m5-demand-planning/reports/full-eda/tables/category_frequencies.csv">类别频数表</a>、<a href="../assets/blog/m5-demand-planning/reports/full-eda/tables/item_dictionary.csv">商品字典</a>和<a href="../assets/blog/m5-demand-planning/reports/full-eda/tables/events_dictionary.csv">事件字典</a>中。正文列出用于理解分析的类别，完整编码及其频数可以在这些附表中查询。</p>
<h3 id="13">1.3 补充销量记录与完整日期范围</h3>
<p>Kaggle 的 M5 竞赛文件提供了训练阶段的销量，也保留了后续评价所需的销量记录。本项目使用的完整版本来自这些公开竞赛文件：<code>sales_train_evaluation.csv</code> 包含 <code>d_1</code> 至 <code>d_1941</code>，<code>sales_test_evaluation.csv</code> 补上 <code>d_1942</code> 至 <code>d_1969</code>。我先按商品和门店核对四份训练、评价文件，再逐日比较重叠区间，确认相同商品门店日期上的销量一致后，才把记录整理成一条连续序列。</p>
<p>这样得到的完整日期从2011年1月29日延伸到2016年6月19日，共1,969天、30,490条商品门店序列和60,034,810条日记录，总销量为68,156,315件。这个范围用于观察销售记录的完整变化。模型实验则另外按每个预测日期截断销量，只把当时已经出现的记录用于预测。</p>
<p>M5记录沃尔玛零售商品销量，我用它检验28天需求预测和单周期备货计算。手机维修所需的备件需求则放在单独的模拟案例中，继续检查订单到货和实际履约。摄像头的130件需求是案例输入，两组数据分别承担预测研究和订单跟踪的任务。</p>
<h2 id="2">2. 销售数据呈现的需求特征</h2>
<h3 id="21-28">2.1 单日销售与28天预测目标</h3>
<p>维修计划最终要回答的是：在下一次补货能够使用之前，预计会消耗多少件。M5 竞赛把预测期固定为28天，因此本文先研究同一商品门店在连续28天内的累计销量。设信息截止日为第<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>T</mi></mrow></math>天，商品门店序列为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>i</mi></mrow></math>，未来28天的累计销量记作<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>D</mi><mrow><mi>i</mi><mo>&#x0002C;</mo><mi>T</mi></mrow></msub></mrow></math>：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>D</mi><mrow><mi>i</mi><mo>&#x0002C;</mo><mi>T</mi></mrow></msub><mo>&#x0003D;</mo><munderover><mo>&#x02211;</mo><mrow><mi>h</mi><mo>&#x0003D;</mo><mn>1</mn></mrow><mrow><mn>28</mn></mrow></munderover><msub><mi>y</mi><mrow><mi>i</mi><mo>&#x0002C;</mo><mi>T</mi><mo>&#x0002B;</mo><mi>h</mi></mrow></msub><mo>&#x0002E;</mo></mrow></math><span class="eqno">(1)</span></div>
<p>在真实备件计划中，预测天数要跟补货节奏和采购交期对应。比如每7天检查一次库存，而下单后14天才能验收可用，定期检查制下就要估计未来约21天的需求。如果连续监控库存、触发后立即下单，补货点主要覆盖采购交期内的需求。本文沿用 M5 固定的28天预测期，真实备件计划则要依据检查间隔和实际交期设定自己的计划期限。</p>
<p>日销量用来观察每天是否发生销售，28天累计量则表示一个预测周期需要覆盖多少件。一件商品27天没有销售、最后一天卖出5件，在日记录中有27个零值，这段28天的累计销量仍是5件。</p>
<p>下图逐日统计完整数据，并对每条商品门店序列计算所有连续28天的累计量。1,969天可以形成1,942个连续区间，因此共有59,211,580个累计观测。相邻区间有27天重叠，图和表展示各日期的累计量分布，模型误差则按第3节的日期划分单独计算。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/02_targets.svg" target="_blank"><img alt="图1：完整数据中每日销量与连续28天累计销量的分布。柱形表示销量区间内的观测占比，全部正销量及尾部均计入。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/02_targets.svg" loading="lazy"></a><figcaption>图1：完整数据中每日销量与连续28天累计销量的分布。柱形表示销量区间内的观测占比，全部正销量及尾部均计入。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>统计对象</th>
<th style="text-align: right;">记录数</th>
<th style="text-align: right;">零值比例</th>
<th style="text-align: right;">均值（件）</th>
<th style="text-align: right;">中位数</th>
<th style="text-align: right;">P75</th>
<th style="text-align: right;">P95</th>
<th style="text-align: right;">P99</th>
<th style="text-align: right;">最大值</th>
</tr>
</thead>
<tbody>
<tr>
<td>单日销量</td>
<td style="text-align: right;">60,034,810</td>
<td style="text-align: right;">67.82%</td>
<td style="text-align: right;">1.135</td>
<td style="text-align: right;">0</td>
<td style="text-align: right;">1</td>
<td style="text-align: right;">5</td>
<td style="text-align: right;">15</td>
<td style="text-align: right;">763</td>
</tr>
<tr>
<td>连续28天累计销量</td>
<td style="text-align: right;">59,211,580</td>
<td style="text-align: right;">29.31%</td>
<td style="text-align: right;">31.767</td>
<td style="text-align: right;">9</td>
<td style="text-align: right;">30</td>
<td style="text-align: right;">128</td>
<td style="text-align: right;">360</td>
<td style="text-align: right;">12,397</td>
</tr>
</tbody>
</table></div>
<p>每日销量为零的记录占67.82%，但28天累计量为零的比例降到29.31%。这说明每天不卖出商品很常见，连续四周都没有观察到销售则是另一件事。训练时模型预测的是28天日均量，累计需求分布需要除以28后才能与训练标签对应。</p>
<p>表中P75、P95和P99分别表示75%、95%和99%的观测不超过的销量。与中位数9件相比，28天累计量的P99达到360件，说明少数大销量记录拉长了分布的右侧。后面选择模型时，需要同时考虑零值和这些大小差异很大的正值。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/15_zero_dates.svg" target="_blank"><img alt="图2：完整日期范围内，零销量日的序列占比与连续28天零销量的序列占比。每日曲线保留原始日期顺序，28天曲线按区间结束日期绘制。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/15_zero_dates.svg" loading="lazy"></a><figcaption>图2：完整日期范围内，零销量日的序列占比与连续28天零销量的序列占比。每日曲线保留原始日期顺序，28天曲线按区间结束日期绘制。 · 点击查看矢量原图</figcaption></figure>
<p>图2把零销量比例放回日期顺序中。全体序列的零销量情况随时间变化，因此我继续检查商品在价格表中的首次记录日期，量出早期记录范围对全期零值统计的影响。</p>
<h3 id="22">2.2 价格记录起点与零销量统计</h3>
<p>销量表记录每日销售件数，价格表记录某商品在某门店每周的售价。数据没有每日库存状态和商品上架日期，因此我把首次出现价格的那一周作为可核对的记录起点，用来检查早期零销量记录与商品数据范围的关系。</p>
<p>各商品门店首次出现价格的日期不同，保留的观测天数也随之不同。总体零销量比例按所有保留日期上的零值数除以保留日记录总数计算，使每个有效日记录以相同权重计入。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/04_price.svg" target="_blank"><img alt="图3：首次价格记录之前的日期对零值统计的影响。左图检查完整历史，右图检查截至数据末日的最近365天。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/04_price.svg" loading="lazy"></a><figcaption>图3：首次价格记录之前的日期对零值统计的影响。左图检查完整历史，右图检查截至数据末日的最近365天。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>日期范围</th>
<th style="text-align: right;">原始零值比例</th>
<th style="text-align: right;">首次价格记录后零值比例</th>
<th style="text-align: right;">排除的日记录数</th>
<th style="text-align: right;">改变频率组的序列数</th>
</tr>
</thead>
<tbody>
<tr>
<td>全部1,969天</td>
<td style="text-align: right;">67.82%</td>
<td style="text-align: right;">59.52%</td>
<td style="text-align: right;">12,299,413</td>
<td style="text-align: right;">5,823</td>
</tr>
<tr>
<td>截至2016年6月19日的最近365天</td>
<td style="text-align: right;">58.82%</td>
<td style="text-align: right;">58.76%</td>
<td style="text-align: right;">15,817</td>
<td style="text-align: right;">56</td>
</tr>
</tbody>
</table></div>
<p>全部历史中，首次价格记录之后的零值比例从67.82%降至59.52%，相差8.29个百分点。最近365天的比例从58.82%变为58.76%。早期记录范围明显抬高了全期零值比例，对末段一年影响很小。后文把这类日记录称作“未观察到销售”，用于描述销售表中的实际观测。</p>
<h3 id="23">2.3 销售频率和连续无销售时间</h3>
<p>回到最简单的预测办法：把最近28天销量直接作为下一周期的预测。如果过去四周没有销售，下一周期预测也会是零。我想先弄清楚，这样的零预测会遇到哪些销售过程。因此，接下来同时观察零销量出现的频率和连续持续时间。</p>
<p>下图将每条序列完整1,969天中的零销量比例按10个百分点分组，再比较各组最长连续无销售天数的中位数和四分位范围。横轴分组是为了读图，底层的零值比例仍然保留连续数值。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/03_frequency.svg" target="_blank"><img alt="图4：全体序列的销售频率分布与连续零销量统计。左侧柱形表示序列数量，右侧点线表示各频率区间内的中位数，阴影表示中间50%的序列范围。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/03_frequency.svg" loading="lazy"></a><figcaption>图4：全体序列的销售频率分布与连续零销量统计。左侧柱形表示序列数量，右侧点线表示各频率区间内的中位数，阴影表示中间50%的序列范围。 · 点击查看矢量原图</figcaption></figure>
<p>零销量比例越高，最长连续无销售期通常越长，但同一频率区间内也有较大差别。例如，零销量占90%至100%的序列，最长无销售期中位数为900天。这些记录中既有长期少卖的商品，也可能包含早期记录范围造成的零值。</p>
<p>这时先保留每条序列的零销量比例和最长无销售期。到了误差分析，我再按预测前最近28天销量是否为零，单独检查零预测之后发生的销售。至于库存余量是否需要按销售频率分组，要等预测误差算出来后再比较。这样，观察销售过程、检查预测误差和计算库存余量各有自己的依据。</p>
<h3 id="24">2.4 近期零销量之后的销售变化</h3>
<p>接着，我选取2016年2月1—28日、2月29日—3月27日和3月28日—4月24日这三段已经结束的28天记录。站在每段开始之前，先找出最近28天销量为零的商品门店组合，再查看这批商品随后卖了多少。这三段也是原预测实验中用于比较方案的日期，后面会继续跟踪相同记录的预测误差。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>后续28天</th>
<th style="text-align: right;">近期零销量序列</th>
<th style="text-align: right;">随后出现正销量</th>
<th style="text-align: right;">随后销量均值（件）</th>
</tr>
</thead>
<tbody>
<tr>
<td>2016年2月1—28日</td>
<td style="text-align: right;">3,192</td>
<td style="text-align: right;">48.46%</td>
<td style="text-align: right;">8.267</td>
</tr>
<tr>
<td>2016年2月29日—3月27日</td>
<td style="text-align: right;">2,481</td>
<td style="text-align: right;">55.58%</td>
<td style="text-align: right;">12.267</td>
</tr>
<tr>
<td>2016年3月28日—4月24日</td>
<td style="text-align: right;">2,149</td>
<td style="text-align: right;">53.70%</td>
<td style="text-align: right;">6.562</td>
</tr>
</tbody>
</table></div>
<p>这三段记录中，近期零销量的序列有48.46%至55.58%又出现正销量。也就是说，如果完全照搬最近28天的销量，约一半这类序列会在下一周期出现低估。这给后面的预测比较提供了一个具体问题：加入更长的销售历史和最近一次销售时间，能否改善这些零预测？</p>
<p>这些序列是按最近28天零销量选出的，随后出现销售也可能是普通波动。判断某个商品是否开始销售、恢复库存或进入促销，还需要对应的业务记录。我先把能够从销量表中确认的现象留下，再检查不同方法在相同日期上的预测表现。</p>
<h3 id="25">2.5 销量集中与门店记录</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/05_scale.svg" target="_blank"><img alt="图5：完整历史中的销量集中度与门店平均销售水平。左图按商品—门店总销量降序累计，右图比较每条序列的日销量均值。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/05_scale.svg" loading="lazy"></a><figcaption>图5：完整历史中的销量集中度与门店平均销售水平。左图按商品—门店总销量降序累计，右图比较每条序列的日销量均值。 · 点击查看矢量原图</figcaption></figure>
<p>按全期销量排序，前10%的商品门店序列贡献了总销量的54.26%。食品、家庭用品和爱好用品的每条序列日均销量分别为1.652、0.730和0.571件，销售规模差别明显。总销量能体现大销量商品的贡献，逐序列误差则能保留低销量商品的表现，两种统计后面会同时使用。</p>
<p>同一批3,049种商品在10家门店都有每日记录，每条序列都长1,969天。低销量商品的记录长度相同，只是可供参考的正销量事件较少。于是我想比较：让一个模型同时参考多家门店的商品记录，能否比每店单独训练更准确？合并模型保留商品和门店编码，仍然对每个商品门店组合分别给出预测。</p>
<h3 id="26">2.6 星期差异与长期变化</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/06_weekday.svg" target="_blank"><img alt="图6：完整历史中各星期的平均全店销量。各柱比较星期类别，纵轴从零起算。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/06_weekday.svg" loading="lazy"></a><figcaption>图6：完整历史中各星期的平均全店销量。各柱比较星期类别，纵轴从零起算。 · 点击查看矢量原图</figcaption></figure>
<p>先分别计算七个星期类别的日均总销量，再对周六、周日取平均，得到41,637件。对周一至周五取平均，得到31,796件，前者高30.95%。周内差异在日销量中很清楚，但28天恰好包含四个完整星期，各星期出现的次数相同。因此，预测28天总量时，还需要观察季节、事件日期和长期销售变化。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/07_trend.svg" target="_blank"><img alt="图7：完整历史中的全店销售水平变化。上图为日总销量的28日移动平均，下图同时考虑截至当天已出现价格记录的序列数量。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/07_trend.svg" loading="lazy"></a><figcaption>图7：完整历史中的全店销售水平变化。上图为日总销量的28日移动平均，下图同时考虑截至当天已出现价格记录的序列数量。 · 点击查看矢量原图</figcaption></figure>
<p>全店销量和已经出现价格记录的商品数量都随时间变化。图7把这两条变化放在一起，帮助判断总销量上升是否同时伴随记录覆盖增加。树模型因此加入预测日期、时间位置、事件日和SNAP日期数量等候选特征。是否保留它们由特征移除后的预测误差决定，不能只凭两条时间曲线判断。</p>
<h2 id="3">3. 训练样本与评价安排</h2>
<p>上面的描述性结果把研究问题收敛到几个可以计算的比较：近期零销量之后，较长历史或间歇销售方法能不能减少误差。利用多家门店共同训练，是否好于各店分别训练。时间与日历信息、不同损失函数分别带来什么结果。预测误差又怎样影响单周期的短缺和剩余。下面所有预测方法都在相同的商品门店组合、相同28天目标和按日期划分的评价区间上比较。</p>
<h3 id="31">3.1 预测误差的计算</h3>
<p>对每条商品门店序列，预测误差是28天预测量和实际累计销量之差的绝对值。所有序列等权平均得到MAE：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mo>MAE</mo><mo>&#x0003D;</mo><mfrac><mrow><mn>1</mn></mrow><mrow><mi>N</mi></mrow></mfrac><munderover><mo>&#x02211;</mo><mrow><mi>i</mi><mo>&#x0003D;</mo><mn>1</mn></mrow><mrow><mi>N</mi></mrow></munderover><mo stretchy="false">&#x0007C;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>D</mi><mi>i</mi></msub><mo stretchy="false">&#x0007C;</mo><mo>&#x0002E;</mo></mrow></math><span class="eqno">(2)</span></div>
<p>每次评价包含30,490条序列。MAE为10件，意思是每条商品门店序列的28天预测与实际销量平均相差10件。为了看整体高估还是低估，我还计算预测减实际的平均偏差：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mo>Bias</mo><mo>&#x0003D;</mo><mfrac><mrow><mn>1</mn></mrow><mrow><mi>N</mi></mrow></mfrac><munderover><mo>&#x02211;</mo><mrow><mi>i</mi><mo>&#x0003D;</mo><mn>1</mn></mrow><mrow><mi>N</mi></mrow></munderover><mo stretchy="false">&#x00028;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>D</mi><mi>i</mi></msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002E;</mo></mrow></math><span class="eqno">(3)</span></div>
<p>偏差为负表示预测偏低，为正表示预测偏高。总MAE可能被销量规模较大的序列带动，所以后面再按门店、频率和近期销量区间拆开观察。本文使用商品门店层面的28天MAE。M5官方竞赛使用每日、分层加权的WRMSSE，两者不能直接当作同一个竞赛分数。</p>
<h3 id="32">3.2 训练样本与评价日期</h3>
<p>先看一个具体预测日期。假设现在是2016年1月31日，下一步要预测2月1—28日的销量。训练所用的每一行，对应某个商品、某家门店和一个过去的预测日期：该日期之前的销量形成输入，随后28天已经发生的销量形成标签。</p>
<p>程序向前每隔14天取一次样本，共取27个日期，覆盖364天的历史状态。最后一次取样的28天标签在2016年1月31日结束，所以训练使用的销量已经全部发生。30,490条序列各取27次，共得到823,230行训练样本。相邻标签重叠14天，样本间存在时间相关性。各候选模型沿用这套取样方式进行比较。</p>
<p>这次拟合的训练标签零值比例为11.20%，对应28天累计销量的中位数为14件，换算成日均标签为0.5件。它与全日期统计中的29.31%零值比例不同，原因是训练样本取自较晚的一段历史，并且每隔14天取样。理解模型输入和标签时，要以这一实际训练范围为准。</p>
<p>原实验的四个28天预测周期如下：</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>信息截止日</th>
<th>后续评价日期</th>
<th>当时用途</th>
</tr>
</thead>
<tbody>
<tr>
<td>2016年1月31日</td>
<td>2月1—28日</td>
<td>选择候选方法</td>
</tr>
<tr>
<td>2016年2月28日</td>
<td>2月29日—3月27日</td>
<td>选择候选方法</td>
</tr>
<tr>
<td>2016年3月27日</td>
<td>3月28日—4月24日</td>
<td>选择模型及组合权重</td>
</tr>
<tr>
<td>2016年4月24日</td>
<td>4月25日—5月22日</td>
<td>评价已选方案</td>
</tr>
</tbody>
</table></div>
<p>2月1日至4月24日的三个周期合计84天，原实验用它们的平均MAE选择模型和组合权重，并计算历史误差余量。选择完成后，才评价4月25日至5月22日的结果。这里的27个取样日期决定每次训练用什么数据，四个评价周期决定模型在哪些未来日期接受检查。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/01_time.svg" target="_blank"><img alt="图8：原实验的训练标签日期与四次评价日期。每次训练使用此前已结束的销量区间，随后28天用于比较预测。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/01_time.svg" loading="lazy"></a><figcaption>图8：原实验的训练标签日期与四次评价日期。每次训练使用此前已结束的销量区间，随后28天用于比较预测。 · 点击查看矢量原图</figcaption></figure>
<h3 id="33-364">3.3 连续364天的历史比较</h3>
<p>这84天集中在冬末和春季，我还想知道其他季节是否也有同样的模型排序。因此，把比较延伸到2015年4月27日至2016年4月24日：每次向后移动28天，连续评价13期，合计364天，覆盖接近一个完整年份。</p>
<p>其中三段预测与原实验的2016年2月1日至4月24日重合，另外十段重新计算。每次向前推进28天，只用该时点之前的销量训练，再与之后完整28天的实际销量比较。树模型固定沿用后来主实验确定的参数，因此这13段评价检验的是这套固定配置在多个历史时期的表现。</p>
<p>原来的第四期结果保留为选定方案的后续评价。13期年度比较则用来检查固定配置在不同历史时期的表现，模型参数沿用较晚阶段的主实验设置。两组结果在表中分别列出，读者可以看清各自的时间范围和用途。</p>
<h2 id="4">4. 候选预测方法</h2>
<h3 id="41">4.1 近期销量和间歇销售方法</h3>
<p>近28天销量基准把最近28天的累计销量作为未来28天的预测，代表“下一周期延续最近水平”。近56天销量除以2得到同样长度的周期预测，用来检查较长平均窗口。近7天销量乘4则检查最近一周外推到四周的结果。</p>
<p>考虑到许多序列中间有很长的零销量间隔，我把Croston-SBA也纳入比较。它分别平滑“有销量时卖出多少”和“两次有销量之间隔几天”。若第<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>k</mi></mrow></math>次正销量为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>z</mi><mi>k</mi></msub></mrow></math>，它与上次正销量的间隔为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>a</mi><mi>k</mi></msub></mrow></math>，指数平滑更新为：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mover><mi>z</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub><mo>&#x0003D;</mo><mo stretchy="false">&#x00028;</mo><mn>1</mn><mo>&#x02212;</mo><mi>&#x003B1;</mi><mo stretchy="false">&#x00029;</mo><msub><mover><mi>z</mi><mo>&#x0005E;</mo></mover><mrow><mi>k</mi><mo>&#x02212;</mo><mn>1</mn></mrow></msub><mo>&#x0002B;</mo><mi>&#x003B1;</mi><msub><mi>z</mi><mi>k</mi></msub><mo>&#x0002C;</mo><mspace width="2em" /><msub><mover><mi>a</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub><mo>&#x0003D;</mo><mo stretchy="false">&#x00028;</mo><mn>1</mn><mo>&#x02212;</mo><mi>&#x003B1;</mi><mo stretchy="false">&#x00029;</mo><msub><mover><mi>a</mi><mo>&#x0005E;</mo></mover><mrow><mi>k</mi><mo>&#x02212;</mo><mn>1</mn></mrow></msub><mo>&#x0002B;</mo><mi>&#x003B1;</mi><msub><mi>a</mi><mi>k</mi></msub><mo>&#x0002E;</mo></mrow></math><span class="eqno">(4)</span></div>
<p>数量估计除以间隔估计得到每日销量，再乘28得到周期预测。SBA对结果乘以<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mn>1</mn><mo>&#x02212;</mo><mi>&#x003B1;</mi><mo>&#x0002F;</mo><mn>2</mn></mrow></math>作偏差修正：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msup><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mrow><mrow><mi mathvariant="normal">S</mi><mi mathvariant="normal">B</mi><mi mathvariant="normal">A</mi></mrow></mrow></msup><mo>&#x0003D;</mo><mn>28</mn><mrow><mo stretchy="true" fence="true" form="prefix">&#x00028;</mo><mn>1</mn><mo>&#x02212;</mo><mfrac><mrow><mi>&#x003B1;</mi></mrow><mrow><mn>2</mn></mrow></mfrac><mo stretchy="true" fence="true" form="postfix">&#x00029;</mo></mrow><mfrac><mrow><msub><mover><mi>z</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub></mrow><mrow><msub><mover><mi>a</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(5)</span></div>
<p>每次预测前，程序读取过去365天，在第一次正销量处初始化数量和间隔，后续出现正销量时更新这两个估计。全年都为零的序列预测为零。主实验预设<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B1;</mi><mo>&#x0003D;</mo><mn>0.1</mn></mrow></math>，即新观测在每次更新中占10%。后续参数对照中，0.1在六个候选值里的三期平均MAE最低，具体结果放在附录。</p>
<h3 id="42-34">4.2 梯度提升树与34项输入</h3>
<p>近期销量基准只看一个总量。LightGBM梯度提升树则可以同时参考销量水平、波动、销售间隔、商品类别、门店和日历信息。输入均按商品门店序列构造，共34项：</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>信息类别</th>
<th>输入变量</th>
<th style="text-align: right;">数量</th>
</tr>
</thead>
<tbody>
<tr>
<td>商品和地点</td>
<td>商品、部门、品类、门店、州编码</td>
<td style="text-align: right;">5</td>
</tr>
<tr>
<td>历史销量水平</td>
<td>近7、14、28、56、112天均值</td>
<td style="text-align: right;">5</td>
</tr>
<tr>
<td>波动与零值</td>
<td>近28、112天销量的标准差、零值比例和最大值</td>
<td style="text-align: right;">6</td>
</tr>
<tr>
<td>近期变化</td>
<td>两个对数趋势、最近四个不重叠周的平均销量</td>
<td style="text-align: right;">6</td>
</tr>
<tr>
<td>长期参照</td>
<td>去年同期28天均值、距最近正销量的天数</td>
<td style="text-align: right;">2</td>
</tr>
<tr>
<td>预测日历</td>
<td>月、年份、起始星期、时间位置、预测期事件日数、四类事件日数、SNAP日数</td>
<td style="text-align: right;">10</td>
</tr>
</tbody>
</table></div>
<p>销量特征只使用信息截止日之前的记录。标签取随后28天累计销量除以28，使训练目标位于日均尺度。模型输出乘回28，才成为一周期的预测件数：</p>
<pre><code class="language-python">history28 = sales[:, t-28:t]
feature_mean28 = history28.mean(axis=1)
label_mean28 = sales[:, t:t+28].mean(axis=1)
prediction28 = model.predict(features_at_t) * 28
</code></pre>
<p>类别标识交给LightGBM作为类别特征。未来28天的日历信息在预测日期已知，因此可以统计其中的节日和SNAP日数。零值比例、最近销售间隔等特征则由过去销量计算。训练代码还把截止日期之后的销量替换成异常大数，重新计算历史特征，并确认特征值没有变化。</p>
<h3 id="43">4.3 目标函数和参数比较</h3>
<p>每个训练标签是28天累计量除以28，包含零值和正值。Tweedie目标在方差幂<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi></mrow></math>位于1和2之间时，可以描述带有零值和右偏正值的非负响应，因此适合作为候选损失。模型以<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003BC;</mi><mo>&#x0003D;</mo><msup><mi>e</mi><mi>f</mi></msup></mrow></math>表示条件均值，单条观测损失省略常数后写作：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mi>&#x02113;</mi><mo stretchy="false">&#x00028;</mo><mi>z</mi><mo>&#x0002C;</mo><mi>&#x003BC;</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><mfrac><mrow><msup><mi>&#x003BC;</mi><mrow><mn>2</mn><mo>&#x02212;</mo><mi>p</mi></mrow></msup></mrow><mrow><mn>2</mn><mo>&#x02212;</mo><mi>p</mi></mrow></mfrac><mo>&#x02212;</mo><mfrac><mrow><mi>z</mi><msup><mi>&#x003BC;</mi><mrow><mn>1</mn><mo>&#x02212;</mo><mi>p</mi></mrow></msup></mrow><mrow><mn>1</mn><mo>&#x02212;</mo><mi>p</mi></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(6)</span></div>
<p>主实验预设<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>，后续再比较<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn><mo>&#x0002C;</mo><mn>1.3</mn><mo>&#x0002C;</mo><mn>1.5</mn><mo>&#x0002C;</mo><mn>1.7</mn><mo>&#x0002C;</mo><mn>1.9</mn></mrow></math>，以及Poisson和平方误差目标。这里使用Tweedie作为均值拟合损失，模型的标签仍由整数销量除以28得到。损失函数是否合适，最终看相同日期、相同输入条件下的预测误差。</p>
<p>Tweedie、Poisson和平方误差主要拟合条件均值，MAE的理论最优点预测则对应条件中位数。实验统一计算MAE，直接比较这些候选模型在28天件数上的偏差。库存部分还会进一步考虑多备与少备的成本差异。</p>
<h2 id="5">5. 预测结果</h2>
<h3 id="51">5.1 合并门店训练与简单基准</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/16_annual.svg" target="_blank"><img alt="图9：连续13次28天预测的平均绝对误差。横轴标明目标区间的结束日期，每条线对应同一种方法。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/16_annual.svg" loading="lazy"></a><figcaption>图9：连续13次28天预测的平均绝对误差。横轴标明目标区间的结束日期，每条线对应同一种方法。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>方法</th>
<th style="text-align: right;">13期平均MAE</th>
<th style="text-align: right;">最低</th>
<th style="text-align: right;">最高</th>
<th style="text-align: right;">胜过近28天基准的期数</th>
</tr>
</thead>
<tbody>
<tr>
<td>Croston-SBA</td>
<td style="text-align: right;">13.167</td>
<td style="text-align: right;">12.313</td>
<td style="text-align: right;">13.686</td>
<td style="text-align: right;">0</td>
</tr>
<tr>
<td>每店单独训练</td>
<td style="text-align: right;">10.616</td>
<td style="text-align: right;">9.706</td>
<td style="text-align: right;">11.508</td>
<td style="text-align: right;">13</td>
</tr>
<tr>
<td>十店合并训练</td>
<td style="text-align: right;">10.325</td>
<td style="text-align: right;">9.360</td>
<td style="text-align: right;">11.222</td>
<td style="text-align: right;">13</td>
</tr>
<tr>
<td>合并与分店各半</td>
<td style="text-align: right;">10.297</td>
<td style="text-align: right;">9.385</td>
<td style="text-align: right;">11.205</td>
<td style="text-align: right;">13</td>
</tr>
<tr>
<td>近28天销量</td>
<td style="text-align: right;">11.390</td>
<td style="text-align: right;">10.423</td>
<td style="text-align: right;">12.408</td>
<td style="text-align: right;">—</td>
</tr>
<tr>
<td>近56天均值</td>
<td style="text-align: right;">11.735</td>
<td style="text-align: right;">11.151</td>
<td style="text-align: right;">12.516</td>
<td style="text-align: right;">2</td>
</tr>
<tr>
<td>近7天外推</td>
<td style="text-align: right;">13.964</td>
<td style="text-align: right;">13.030</td>
<td style="text-align: right;">15.066</td>
<td style="text-align: right;">0</td>
</tr>
</tbody>
</table></div>
<p>十店合并模型在13个周期里都比每店单独训练的MAE低，平均从10.616件降至10.325件，相对下降2.74%。因为训练和预测日期、特征及商品门店记录相同，这组对照直接回答了前面提出的跨门店信息问题。它比较的是一套合并模型和十套分店模型的整体方案，样本量与模型数量同时改变。</p>
<p>近期销量方法的比较给出了另一个结果：Croston-SBA在13期的整体MAE都高于近28天销量基准，近56天均值也只在2期胜出。因此，虽然数据中存在大量零销量，采用更长平均区间或销售间隔方法，在这组实验中仍然没有带来整体改善。</p>
<h3 id="52">5.2 原实验组合及其后续表现</h3>
<p>原实验根据前三个周期的平均MAE，在一组候选方案中选定75%的十店合并LightGBM与25%的近28天销量。组合希望同时利用树模型的多特征关系和简单基准的近期水平。选定方案后，原实验按照第四个28天周期评价。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/08_models.svg" target="_blank"><img alt="图10：原实验四次评价的逐期结果。每列对应明确的28天日期范围，点的位置表示该方法的MAE。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/08_models.svg" loading="lazy"></a><figcaption>图10：原实验四次评价的逐期结果。每列对应明确的28天日期范围，点的位置表示该方法的MAE。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>方法</th>
<th style="text-align: right;">2月1—28日</th>
<th style="text-align: right;">2月29日—3月27日</th>
<th style="text-align: right;">3月28日—4月24日</th>
<th style="text-align: right;">4月25日—5月22日</th>
</tr>
</thead>
<tbody>
<tr>
<td>近28天销量</td>
<td style="text-align: right;">11.603</td>
<td style="text-align: right;">11.363</td>
<td style="text-align: right;">11.081</td>
<td style="text-align: right;">11.329</td>
</tr>
<tr>
<td>近56天均值</td>
<td style="text-align: right;">12.247</td>
<td style="text-align: right;">11.938</td>
<td style="text-align: right;">11.319</td>
<td style="text-align: right;">11.487</td>
</tr>
<tr>
<td>近7天外推</td>
<td style="text-align: right;">14.221</td>
<td style="text-align: right;">13.755</td>
<td style="text-align: right;">14.377</td>
<td style="text-align: right;">13.775</td>
</tr>
<tr>
<td>Croston-SBA</td>
<td style="text-align: right;">13.329</td>
<td style="text-align: right;">12.313</td>
<td style="text-align: right;">12.438</td>
<td style="text-align: right;">11.430</td>
</tr>
<tr>
<td>十店合并LightGBM</td>
<td style="text-align: right;">11.222</td>
<td style="text-align: right;">10.663</td>
<td style="text-align: right;">10.112</td>
<td style="text-align: right;">10.167</td>
</tr>
<tr>
<td>每店单独LightGBM</td>
<td style="text-align: right;">11.508</td>
<td style="text-align: right;">11.203</td>
<td style="text-align: right;">10.516</td>
<td style="text-align: right;">10.416</td>
</tr>
<tr>
<td>两种树模型各占一半</td>
<td style="text-align: right;">11.205</td>
<td style="text-align: right;">10.687</td>
<td style="text-align: right;">10.141</td>
<td style="text-align: right;">10.131</td>
</tr>
<tr>
<td>75%树模型＋25%近28天销量</td>
<td style="text-align: right;">11.024</td>
<td style="text-align: right;">10.552</td>
<td style="text-align: right;">10.035</td>
<td style="text-align: right;">10.208</td>
</tr>
</tbody>
</table></div>
<p>4月25日至5月22日，组合MAE从近28天基准的11.329件降到10.208件，相对改善9.90%。同一期十店合并模型为10.167件，两个树模型各占一半为10.131件。三种方案都优于近期基准，后两种树模型方案的误差略低于原来选定的组合。</p>
<p>年度比较另外记录了组合随评价结果更新的过程：先积累四个已完成周期的结果，再从第五期开始，根据之前的误差选择下一期权重。随后九期平均MAE为10.274件，同期近28天基准为11.374件，九期都低于基准。这个过程展示了按既有结果更新方案的做法，详细权重保留在<a href="../assets/blog/m5-demand-planning/reports/research-rebuild-20261211/annual-backtests/forward_blend.csv">逐期组合记录</a>中。</p>
<h3 id="53">5.3 损失函数和日历特征的对照</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/09_ablation.svg" target="_blank"><img alt="图11：三次指定日期上的损失函数与特征移除实验。左图比较特征组，右图比较损失函数，纵轴均从零起算。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/09_ablation.svg" loading="lazy"></a><figcaption>图11：三次指定日期上的损失函数与特征移除实验。左图比较特征组，右图比较损失函数，纵轴均从零起算。 · 点击查看矢量原图</figcaption></figure>
<p>对照实验使用2016年2月1日至4月24日的三个评价周期，保持训练日期、特征和树参数一致。Tweedie <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>、Poisson和平方误差的三期平均MAE分别为10.666、10.706和10.829件。在这组配置下，Tweedie的三期平均误差较低。</p>
<p>接着比较Tweedie参数，<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.3</mn></mrow></math>的平均MAE为10.663件，与<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>相差约0.003件。分期看，<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.3</mn></mrow></math>在前两期较好，<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>在第三期较好。两者的排序随日期改变，因此原方案继续保留<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>，完整参数比较放在附录。</p>
<p>日历特征的作用也由对照结果决定。去掉事件和SNAP六个字段后，三期平均MAE从10.666件变为10.648件，前两期改善、第三期变差。去掉全部时间与日历字段后为10.667件，和完整模型基本相同。周末销量较高、节日与销量同期出现，属于数据描述。这些对照只衡量字段对预测误差的贡献，不估计节日或福利政策带来的因果影响。</p>
<h3 id="54">5.4 不同门店和销量规模的误差</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/10_groups.svg" target="_blank"><img alt="图12：最后一次评价中各门店及频率组的误差件数、样本量与相对降幅。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/10_groups.svg" loading="lazy"></a><figcaption>图12：最后一次评价中各门店及频率组的误差件数、样本量与相对降幅。 · 点击查看矢量原图</figcaption></figure>
<p>总体MAE汇总了30,490条序列，我还想知道改善落在哪些商品上。先按门店查看，再按原方案使用的零销量频率组查看。频率组固定取2015年2月1日至2016年1月31日的零销量比例，按不超过1/3、超过1/3但不超过2/3、超过2/3分为低、中、高三档。这样，每次比较中的组员保持一致。</p>
<p>另外，把预测前最近28天累计销量分为0件、1—7件、8—28件、29—84件和85件及以上，检查近期销量规模与误差的关系。7、28和84件分别约为每4天1件、每天1件和每天3件。相同销量留在同一组，各组人数由数据决定。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/11_volume.svg" target="_blank"><img alt="图13：按近期销量实际区间划分的MAE与平均偏差。分类使用预测前数据，误差使用随后28天记录。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/11_volume.svg" loading="lazy"></a><figcaption>图13：按近期销量实际区间划分的MAE与平均偏差。分类使用预测前数据，误差使用随后28天记录。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>预测前近28天销量</th>
<th style="text-align: right;">序列数</th>
<th style="text-align: right;">基准MAE</th>
<th style="text-align: right;">组合MAE</th>
<th style="text-align: right;">基准偏差</th>
<th style="text-align: right;">组合偏差</th>
</tr>
</thead>
<tbody>
<tr>
<td>0件</td>
<td style="text-align: right;">1,587</td>
<td style="text-align: right;">18.893</td>
<td style="text-align: right;">16.345</td>
<td style="text-align: right;">-18.893</td>
<td style="text-align: right;">-14.334</td>
</tr>
<tr>
<td>1—7件</td>
<td style="text-align: right;">6,801</td>
<td style="text-align: right;">3.992</td>
<td style="text-align: right;">3.410</td>
<td style="text-align: right;">-2.593</td>
<td style="text-align: right;">-1.428</td>
</tr>
<tr>
<td>8—28件</td>
<td style="text-align: right;">11,771</td>
<td style="text-align: right;">6.097</td>
<td style="text-align: right;">5.469</td>
<td style="text-align: right;">-1.207</td>
<td style="text-align: right;">-0.843</td>
</tr>
<tr>
<td>29—84件</td>
<td style="text-align: right;">7,257</td>
<td style="text-align: right;">12.375</td>
<td style="text-align: right;">11.267</td>
<td style="text-align: right;">-0.116</td>
<td style="text-align: right;">-0.680</td>
</tr>
<tr>
<td>85件及以上</td>
<td style="text-align: right;">3,074</td>
<td style="text-align: right;">41.224</td>
<td style="text-align: right;">37.724</td>
<td style="text-align: right;">4.727</td>
<td style="text-align: right;">-0.516</td>
</tr>
</tbody>
</table></div>
<p>最近28天为零的1,587条序列，其近28天基准预测为零，之后28天的平均实际销量为18.893件，因此该组的MAE也正好是18.893件。组合预测把MAE降到16.345件，但误差仍然较大。对计划而言，这组应该单独核对，因为单靠近期28天销量会看不到过去一个月以前的销售记录。</p>
<p>这些商品是按近期销量选出的，随后回升也可能包含普通波动。计划人员可以据此找到需要核对的记录，再结合商品上架、促销和库存状态解释具体原因。</p>
<h2 id="6">6. 从预测误差计算单周期库存</h2>
<h3 id="61">6.1 缺货和剩余的成本权衡</h3>
<p>点预测给出预计销量，备货数量还要考虑实际销量偏离预测时缺货和剩余分别有多大代价。设周期开始时可用库存为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>S</mi></mrow></math>、实际需求为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>D</mi></mrow></math>、少备一件的成本为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>c</mi><mi>u</mi></msub></mrow></math>、多备一件的成本为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>c</mi><mi>o</mi></msub></mrow></math>，则情景成本为：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mi>C</mi><mo stretchy="false">&#x00028;</mo><mi>S</mi><mo>&#x0002C;</mo><mi>D</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><msub><mi>c</mi><mi>u</mi></msub><mo stretchy="false">&#x00028;</mo><mi>D</mi><mo>&#x02212;</mo><mi>S</mi><msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002B;</mo></msub><mo>&#x0002B;</mo><msub><mi>c</mi><mi>o</mi></msub><mo stretchy="false">&#x00028;</mo><mi>S</mi><mo>&#x02212;</mo><mi>D</mi><msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002B;</mo></msub><mo>&#x0002C;</mo><mspace width="2em" /><mo stretchy="false">&#x00028;</mo><mi>x</mi><msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002B;</mo></msub><mo>&#x0003D;</mo><mo>max</mo><mo stretchy="false">&#x00028;</mo><mi>x</mi><mo>&#x0002C;</mo><mn>0</mn><mo stretchy="false">&#x00029;</mo><mo>&#x0002E;</mo></mrow></math><span class="eqno">(7)</span></div>
<p>库存增加一件，在需求超过库存时少缺一件，在需求低于库存时多剩一件。设需求分布函数为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>F</mi></mrow></math>，两者的边际期望成本相等时，有<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>c</mi><mi>u</mi></msub><mo stretchy="false">[</mo><mn>1</mn><mo>&#x02212;</mo><mi>F</mi><mo stretchy="false">&#x00028;</mo><mi>S</mi><mo stretchy="false">&#x00029;</mo><mo stretchy="false">]</mo><mo>&#x0003D;</mo><msub><mi>c</mi><mi>o</mi></msub><mi>F</mi><mo stretchy="false">&#x00028;</mo><mi>S</mi><mo stretchy="false">&#x00029;</mo></mrow></math>，于是连续分布下的最优目标满足：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mi>F</mi><mo stretchy="false">&#x00028;</mo><msup><mi>S</mi><mo>&#x0002A;</mo></msup><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><mfrac><mrow><msub><mi>c</mi><mi>u</mi></msub></mrow><mrow><msub><mi>c</mi><mi>u</mi></msub><mo>&#x0002B;</mo><msub><mi>c</mi><mi>o</mi></msub></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(8)</span></div>
<p>实际销量是整数时，取累计概率首次达到该比例的库存件数。这里假设少备一件的成本是多备一件的9倍，因此目标为90%分位数。代入这个假设后，可以得到一套明确的备货数量，再用实际销量计算它的短缺、剩余和覆盖率。成本用统一的假设单位计量。</p>
<h3 id="62">6.2 组内误差换算成目标库存</h3>
<p>有了90%的目标，还需要估计预测可能低估多少。原实验汇总2016年2月1日至4月24日三次预测的误差，再给新的预测补上余量。</p>
<p>直接把所有商品的件数误差放在一起，大销量商品容易主导分位数。我采用一个可比较的误差尺度：先计算实际量减预测量，再除以预测量加1的<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B2;</mi></mrow></math>次方。正值表示低估，加1使零预测也可以计算：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>r</mi><mi>i</mi></msub><mo>&#x0003D;</mo><mfrac><mrow><msub><mi>D</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub></mrow><mrow><mo stretchy="false">&#x00028;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x0002B;</mo><mn>1</mn><msup><mo stretchy="false">&#x00029;</mo><mrow><mi>&#x003B2;</mi></mrow></msup></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(9)</span></div>
<p>主方案取<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B2;</mi><mo>&#x0003D;</mo><mn>0.5</mn></mrow></math>，即平方根缩放。接着按三个品类和第5.4节定义的零销量频率三组交叉，得到九组误差。这样做的动机是让销售规模和频率接近的记录共同提供校准依据。</p>
<p>组内缩放后的误差需要具有一定可比性，才能把它们的经验分位数换算给其他商品。第6.3节比较分组和缩放方式，第6.4节检查各组覆盖。这里先取组内误差的90%经验分位数<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>q</mi><mi>g</mi></msub></mrow></math>，再乘回预测规模、加到预测量上，得到整数目标库存：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>S</mi><mi>i</mi></msub><mo>&#x0003D;</mo><mrow><mo stretchy="true" fence="true" form="prefix">&#x02308;</mo><mo>max</mo><mrow><mo stretchy="true" fence="true" form="prefix">&#x00028;</mo><mn>0</mn><mo>&#x0002C;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x0002B;</mo><msub><mi>q</mi><mrow><mi>g</mi><mo stretchy="false">&#x00028;</mo><mi>i</mi><mo stretchy="false">&#x00029;</mo></mrow></msub><mo stretchy="false">&#x00028;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x0002B;</mo><mn>1</mn><msup><mo stretchy="false">&#x00029;</mo><mrow><mn>0.5</mn></mrow></msup><mo stretchy="true" fence="true" form="postfix">&#x00029;</mo></mrow><mo stretchy="true" fence="true" form="postfix">&#x02309;</mo></mrow><mo>&#x0002E;</mo></mrow></math><span class="eqno">(10)</span></div>
<p>算出<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>S</mi><mi>i</mi></msub></mrow></math>之后，还要扣除手头已有的库存，才知道需要再补多少。原模拟把期初库存设为最近28天销量的一半并向上取整，在途和欠单设为零，并假设新补货在周期开始前全部可用。计算过程为：</p>
<pre><code class="language-python">opening_stock = ceil(recent28_sales / 2)
target_stock = ceil(max(0, forecast28 + q90 * sqrt(forecast28 + 1)))
order_qty = max(0, target_stock - opening_stock)
</code></pre>
<p>例如预测量为99件，组内误差分位数为2，则目标库存为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mn>99</mn><mo>&#x0002B;</mo><mn>2</mn><msqrt><mrow><mn>100</mn></mrow></msqrt><mo>&#x0003D;</mo><mn>119</mn></mrow></math>件。手头已有40件时，建议补79件。手头已有130件时，下单量为零，可用库存仍是130件。目标库存、已有库存和净补货量因此分别记录。</p>
<p>至于这批新货能否赶上某一天的用料，还要接入每批供应的可用日期，第7节继续处理这一问题。</p>
<h3 id="63">6.3 按时间顺序检验误差余量</h3>
<p>前面采用平方根缩放和频率三组，接下来检查这两项设定是否有用。我把2016年的三个28天周期依次分工：2月1—28日选择预测方案，2月29日—3月27日计算误差分位数，3月28日—4月24日计算库存结果。分位数在评价开始之前算好，最后一期实际销量只用来评分。</p>
<p>与原方案在三个周期上同时选择预测和校准误差相比，这项补充把二者分开，便于单独观察校准方式。方案比较仍沿用前面固定的树参数。</p>
<p>第一期选出的预测是50%近28天销量，加50%合并与分店树模型的等权平均。随后保持这套预测不变，比较只按品类校准和按品类与频率交叉校准，同时比较<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B2;</mi><mo>&#x0003D;</mo><mn>0</mn><mo>&#x0002C;</mo><mn>0.5</mn><mo>&#x0002C;</mo><mn>1</mn></mrow></math>三种误差尺度。表中的周期覆盖率表示可用库存覆盖实际28天销量的序列比例，结果如下：</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>误差分组</th>
<th style="text-align: right;">β</th>
<th style="text-align: right;">周期覆盖率</th>
<th style="text-align: right;">短缺件数</th>
<th style="text-align: right;">剩余件数</th>
<th style="text-align: right;">9∶1情景成本</th>
</tr>
</thead>
<tbody>
<tr>
<td>仅按品类</td>
<td style="text-align: right;">0</td>
<td style="text-align: right;">90.59%</td>
<td style="text-align: right;">63,624</td>
<td style="text-align: right;">478,581</td>
<td style="text-align: right;">1,051,197</td>
</tr>
<tr>
<td>仅按品类</td>
<td style="text-align: right;">0.5</td>
<td style="text-align: right;">91.33%</td>
<td style="text-align: right;">45,557</td>
<td style="text-align: right;">518,613</td>
<td style="text-align: right;">928,626</td>
</tr>
<tr>
<td>仅按品类</td>
<td style="text-align: right;">1</td>
<td style="text-align: right;">92.20%</td>
<td style="text-align: right;">25,544</td>
<td style="text-align: right;">916,082</td>
<td style="text-align: right;">1,145,978</td>
</tr>
<tr>
<td>品类与频率三组</td>
<td style="text-align: right;">0</td>
<td style="text-align: right;">91.09%</td>
<td style="text-align: right;">53,947</td>
<td style="text-align: right;">490,318</td>
<td style="text-align: right;">975,841</td>
</tr>
<tr>
<td>品类与频率三组</td>
<td style="text-align: right;">0.5</td>
<td style="text-align: right;">91.36%</td>
<td style="text-align: right;">44,592</td>
<td style="text-align: right;">522,500</td>
<td style="text-align: right;">923,828</td>
</tr>
<tr>
<td>品类与频率三组</td>
<td style="text-align: right;">1</td>
<td style="text-align: right;">91.50%</td>
<td style="text-align: right;">35,375</td>
<td style="text-align: right;">693,068</td>
<td style="text-align: right;">1,011,443</td>
</tr>
</tbody>
</table></div>
<p>在这一个评价周期内，按品类和频率组校准、<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B2;</mi><mo>&#x0003D;</mo><mn>0.5</mn></mrow></math>的情景成本为923,828，比只按品类校准低4,798，约0.52%。频率分组少缺965件，同时多剩3,887件。按9∶1成本计价后，这次比较的缺货减少抵过剩余增加。它支持把三组频率作为候选校准方法，收益幅度则是这一个向前检验的结果。</p>
<h3 id="64">6.4 原单周期方案的库存结果</h3>
<p>原实验对近期销量基准和预测组合各自使用其历史误差计算库存余量，再采用相同的期初库存、到货假设和成本比例比较。图14列出最后一个原实验周期的短缺、剩余及9∶1成本。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/13_inventory.svg" target="_blank"><img alt="图14：最后一次评价的短缺、剩余与9:1情景成本。两套方案采用相同库存和成本条件，各自使用相应预测与误差校准。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/13_inventory.svg" loading="lazy"></a><figcaption>图14：最后一次评价的短缺、剩余与9:1情景成本。两套方案采用相同库存和成本条件，各自使用相应预测与误差校准。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>指标</th>
<th style="text-align: right;">近28天销量基准</th>
<th style="text-align: right;">75%树模型＋25%近28天销量</th>
</tr>
</thead>
<tbody>
<tr>
<td>建议补货量（件）</td>
<td style="text-align: right;">1,191,888</td>
<td style="text-align: right;">1,075,621</td>
</tr>
<tr>
<td>周期内短缺（件）</td>
<td style="text-align: right;">67,320</td>
<td style="text-align: right;">58,046</td>
</tr>
<tr>
<td>周期末剩余（件）</td>
<td style="text-align: right;">626,582</td>
<td style="text-align: right;">501,041</td>
</tr>
<tr>
<td>周期覆盖率</td>
<td style="text-align: right;">91.39%</td>
<td style="text-align: right;">91.76%</td>
</tr>
<tr>
<td>单位成本比9∶1下的情景成本</td>
<td style="text-align: right;">1,232,462</td>
<td style="text-align: right;">1,023,455</td>
</tr>
</tbody>
</table></div>
<p>情景成本按<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mn>9</mn><mo>&#x000D7;</mo></mrow></math>短缺件数<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mo>&#x0002B;</mo></mrow></math>剩余件数计算。基准为1,232,462，组合为1,023,455，相对下降16.96%。两套方案各自使用预测和历史误差校准库存，因此这项差异评价的是完整备货方案。前面的9.90%则评价预测量的MAE。</p>
<p>库存数量固定后，也可以换一个成本比例重新计价。若希望在新的成本比例下重新确定备货量，则需先改变目标分位数，再计算库存。本文的主要库存比较采用9∶1设定。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/12_coverage.svg" target="_blank"><img alt="图15：组合方案的分组库存覆盖。虚线为9:1成本假设对应的90%目标分位数，每组标注序列数量。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/12_coverage.svg" loading="lazy"></a><figcaption>图15：组合方案的分组库存覆盖。虚线为9:1成本假设对应的90%目标分位数，每组标注序列数量。 · 点击查看矢量原图</figcaption></figure>
<p>周期覆盖率是库存足以满足28天累计销量的序列数，占全部序列数的比例。总体为91.76%，食品低零销量组为88.61%，近期28天零销量的1,587条序列为69.63%。分组之后可以看到，近期零销量组在预测改善后仍有较大的库存缺口，值得继续核对它们的需求和供应情况。</p>
<h2 id="7">7. 订单到货时间与维修履约</h2>
<p>回到开头等待维修的顾客。前面的库存计算解决了一段时间里准备多少的问题，顾客关心的却是约定那天能否修好手机。因此，我再用一笔模拟摄像头需求，把补货建议、订单、到货和实际领用连起来。这个案例单独设定需求和供应日期，便于逐笔核对数量变化。</p>
<p>摄像头预测需求为130件，另留10件误差余量，期初可用40件，因此建议下单<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mn>130</mn><mo>&#x0002B;</mo><mn>10</mn><mo>&#x02212;</mo><mn>40</mn><mo>&#x0003D;</mo><mn>100</mn></mrow></math>件。计划员将建议录入<code>PO-001/1</code>后，先核对物料编码、需求号、数量、单位和需求时间。草稿中的物料编码有误，复核时退回，改正后再模拟下达。</p>
<p>首批到货60件，其中50件验收合格、10件待检，另有40件尚未交付。此时仓库原有40件加上50件合格品，共有90件可用。周四领用50件后还剩40件，周五16:00有70件维修需求，所以周五需求日前还差30件。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>时间</th>
<th>供应或需求发生的事</th>
<th>当时可用量与缺口</th>
<th>后续处理</th>
</tr>
</thead>
<tbody>
<tr>
<td>周四17:00</td>
<td>周五维修需求70件</td>
<td>可用40件，缺30件</td>
<td>按需求日申请调拨30件</td>
</tr>
<tr>
<td>周五08:00</td>
<td>区域仓承诺09:00调入30件</td>
<td>货尚未验收，缺口仍在</td>
<td>跟踪发运和到仓</td>
</tr>
<tr>
<td>周五09:00</td>
<td>调拨30件验收合格</td>
<td>可用量达到70件</td>
<td>等待维修领用</td>
</tr>
<tr>
<td>周五16:00</td>
<td>按维修需求发出70件</td>
<td>需求按时足量履约</td>
<td>核对发出凭证</td>
</tr>
<tr>
<td>周五17:00</td>
<td>需求、物料、数量与凭证匹配</td>
<td>确认已履约</td>
<td>关闭这笔需求异常</td>
</tr>
</tbody>
</table></div>
<p>调拨补上了维修需求，采购订单仍有40件未交、10件待检。日报继续跟踪这两项状态，直到采购交付和验收完成。</p>
<p>如果调拨也延期，周五先发出手上的40件，剩下30件形成欠单。下周一09:00，采购余货40件到达，待检10件也通过验收。程序先用新增可用库存补欠单，发出剩下30件。这笔需求最终履约，但周五至周一的65小时延误仍记在记录中。按时履约和最终补齐是两个结果，日报分别保留。</p>
<p>这条过程把几个容易混在一起的数字分开了：供应商尚未交40件，已送达但待检10件，需求日前缺30件，实际发出70件。供应承诺用于安排后续跟进，验收合格后才计入可用库存，实际发出才确认需求已履约。</p>
<p>预测差异和交付缺口也分开跟进。预测差异清单比较新预测与近28天销量，当差异同时达到10件和基准的50%时提示核对，共444条。交付缺口则按需求时间、库存和供应日期计算。两张清单分别服务于预测复核与订单处理。</p>
<h2 id="8">8. 结论</h2>
<p>这项研究先从销售记录出发，再把预测结果接到库存和订单。日销量中的零值占67.82%，28天累计销量中的零值占29.31%。只统计首次价格记录之后的日记录时，零值比例降至59.52%。这几个数说明，观察尺度和记录范围会影响我们对销售频率的判断。</p>
<p>连续364天的13次历史比较中，十店合并LightGBM每期都优于分店模型，平均MAE低2.74%。近28天销量基准每期都优于Croston-SBA。原实验的后续28天评价中，既定组合MAE比近28天基准低9.90%。但同一期还有两种树模型方案得到更低MAE。</p>
<p>在9∶1的单周期成本假设下，组合预测与对应误差校准形成的备货方案，情景成本比基准方案低16.96%。总体周期覆盖率为91.76%，近期28天零销量组为69.63%。这一差别把下一步要核对的商品群体具体指出来：它们需要更细的销售状态、库存和供应记录。</p>
<p>最后回到开头那位等待手机的顾客。维修计划不只要知道一段时间里预计使用多少配件，还要确认订单哪天到、哪天验收可用，以及需求是否按时领走。模拟案例中，周五调拨成功使70件需求按时发出。调拨延期时，需求在下周一补齐，65小时延误仍保留。预测给出准备数量，订单和库存记录则决定这批货能否赶上维修。</p>
<h2 id="_1">附录：参数比较与复核资料</h2>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/14_parameters.svg" target="_blank"><img alt="图16：Croston平滑系数与Tweedie方差幂的逐期比较。每条线对应一个明确的评价日期，纵轴从零起算。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/14_parameters.svg" loading="lazy"></a><figcaption>图16：Croston平滑系数与Tweedie方差幂的逐期比较。每条线对应一个明确的评价日期，纵轴从零起算。 · 点击查看矢量原图</figcaption></figure>
<p>Croston-SBA的<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B1;</mi></mrow></math>和Tweedie方差幂<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi></mrow></math>都用原实验前三个已完成周期比较。下表给出三期平均MAE，说明主方案参数的选择背景。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th style="text-align: right;">Croston-SBA α</th>
<th style="text-align: right;">三期平均MAE（件）</th>
</tr>
</thead>
<tbody>
<tr>
<td style="text-align: right;">0.05</td>
<td style="text-align: right;">12.886</td>
</tr>
<tr>
<td style="text-align: right;">0.10</td>
<td style="text-align: right;">12.693</td>
</tr>
<tr>
<td style="text-align: right;">0.20</td>
<td style="text-align: right;">13.329</td>
</tr>
<tr>
<td style="text-align: right;">0.30</td>
<td style="text-align: right;">14.258</td>
</tr>
<tr>
<td style="text-align: right;">0.50</td>
<td style="text-align: right;">16.102</td>
</tr>
<tr>
<td style="text-align: right;">1.00</td>
<td style="text-align: right;">21.662</td>
</tr>
</tbody>
</table></div>
<div class="table-wrap"><table>
<thead>
<tr>
<th style="text-align: right;">Tweedie方差幂p</th>
<th style="text-align: right;">三期平均MAE（件）</th>
</tr>
</thead>
<tbody>
<tr>
<td style="text-align: right;">1.1</td>
<td style="text-align: right;">10.666</td>
</tr>
<tr>
<td style="text-align: right;">1.3</td>
<td style="text-align: right;">10.663</td>
</tr>
<tr>
<td style="text-align: right;">1.5</td>
<td style="text-align: right;">10.681</td>
</tr>
<tr>
<td style="text-align: right;">1.7</td>
<td style="text-align: right;">10.740</td>
</tr>
<tr>
<td style="text-align: right;">1.9</td>
<td style="text-align: right;">10.875</td>
</tr>
</tbody>
</table></div>
<p><math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.3</mn></mrow></math>与<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>的平均MAE相差约0.003件，前两期前者较低，第三期后者较低。原方案保留<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>，这些参数对照单独记录，便于查看各期差异。</p>
<p>数据来源：<a href="https://www.kaggle.com/competitions/m5-forecasting-accuracy">Kaggle M5 Forecasting</a>、<a href="https://github.com/Mcompetitions/M5-methods">M5方法资料</a>、<a href="https://github.com/Nixtla/m5-forecasts/tree/main/datasets">公开数据镜像</a>。需要复核描述统计时，可查<a href="../assets/blog/m5-demand-planning/reports/research-rebuild-20261211/full_period_checks.json">全日期范围核对</a>、<a href="../assets/blog/m5-demand-planning/reports/research-rebuild-20261211/full_frequency_continuous.csv">销售频率分布</a>、<a href="../assets/blog/m5-demand-planning/reports/research-rebuild-20261211/full_target_distribution.csv">完整目标分布</a>、<a href="../assets/blog/m5-demand-planning/reports/research-rebuild-20261211/full_zero_by_date.csv">逐日零值变化</a>、<a href="../assets/blog/m5-demand-planning/reports/research-rebuild-20261211/annual-backtests/dates.csv">13期评价日期</a>和<a href="../assets/blog/m5-demand-planning/reports/research-rebuild-20261211/annual-backtests/metrics.csv">逐期模型结果</a>。</p>
</div>

---
title: M5多门店销量预测与备货决策
date: 2026-12-15
draft: false
slug: m5-demand-planning
description: 五组商品的预测误差都下降了，为什么销量最高的一组反而多缺了1,921件？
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
<li><a href="#24">2.4 连续四周没有销售的商品在随后四周的表现</a></li>
<li><a href="#25">2.5 销量集中与门店记录</a></li>
<li><a href="#26">2.6 星期差异与长期变化</a></li>
</ul>
</li>
<li><a href="#3">3. 训练样本与评价安排</a><ul>
<li><a href="#31">3.1 预测误差的计算</a></li>
<li><a href="#32">3.2 训练样本与评价日期</a></li>
<li><a href="#33-364">3.3 连续364天的历史评价</a></li>
</ul>
</li>
<li><a href="#4">4. 预测方法与模型设定</a><ul>
<li><a href="#41-28">4.1 预测日前28天销量基准和间歇销售方法</a></li>
<li><a href="#42-34">4.2 梯度提升树与34项输入</a></li>
<li><a href="#43">4.3 目标函数和参数比较</a></li>
</ul>
</li>
<li><a href="#5">5. 预测结果</a><ul>
<li><a href="#51">5.1 十家门店共用一个模型与各店独立建模的误差比较</a></li>
<li><a href="#52">5.2 组合预测的依据与权重搜索</a></li>
<li><a href="#53">5.3 固定权重后的预测结果</a></li>
<li><a href="#54-snap">5.4 损失函数、节日和SNAP变量的比较</a></li>
<li><a href="#55">5.5 不同门店和销量规模的误差</a></li>
</ul>
</li>
<li><a href="#6">6. 预测结果与单周期备货</a><ul>
<li><a href="#61">6.1 备货数量与缺货、剩余成本</a></li>
<li><a href="#62">6.2 预测误差与目标库存</a></li>
<li><a href="#63">6.3 分组与误差缩放的时间顺序比较</a></li>
<li><a href="#64">6.4 两套备货方案的比较结果</a></li>
<li><a href="#65">6.5 高销量商品的预测误差与缺货量</a></li>
</ul>
</li>
<li><a href="#7">7. 从门店销量到维修备件计划</a></li>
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
<p>M5记录沃尔玛零售商品的实际销量。我先预测每个商品在每家门店未来28天会卖出多少，再把实际销量作为需求量，比较不同预测方法对应的备货结果。库存数量、补货到货时点和单位成本在第6节明确设定。</p>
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
<th style="text-align: right;">跨过1/3或2/3分界的序列数</th>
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
<p>全部历史中，首次价格记录之后的零值比例从67.82%降至59.52%，相差约8.3个百分点。最近365天的比例从58.82%变为58.76%。早期记录范围明显抬高了全期零值比例，对末段一年影响很小。后文把这类日记录称作“未观察到销售”，用于描述销售表中的实际观测。</p>
<h3 id="23">2.3 销售频率和连续无销售时间</h3>
<p>回到最简单的预测办法：把预测日前28天累计销量直接作为下一周期的预测。如果过去四周没有销售，下一周期预测也会是零。我想先弄清楚，这样的零预测会遇到哪些销售过程。因此，接下来同时观察零销量出现的频率和连续持续时间。</p>
<p>下图将每条序列完整1,969天中的零销量比例按10个百分点分组，再比较各组最长连续无销售天数的中位数和四分位范围。横轴分组是为了读图，底层的零值比例仍然保留连续数值。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/03_frequency.svg" target="_blank"><img alt="图4：全体序列的销售频率分布与连续零销量统计。左侧柱形表示序列数量，右侧点线表示各频率区间内的中位数，阴影表示中间50%的序列范围。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/03_frequency.svg" loading="lazy"></a><figcaption>图4：全体序列的销售频率分布与连续零销量统计。左侧柱形表示序列数量，右侧点线表示各频率区间内的中位数，阴影表示中间50%的序列范围。 · 点击查看矢量原图</figcaption></figure>
<p>零销量比例越高，最长连续无销售期通常越长，但同一频率区间内也有较大差别。例如，零销量占90%至100%的序列，最长无销售期中位数为900天。这些记录中既有长期少卖的商品，也可能包含早期记录范围造成的零值。</p>
<p>一年中有一半的日子没有销量，可能是隔天卖一次，也可能是连续半年没卖。对下一次备货来说，我更关心最近一次销售离现在有多远。尤其是前28天一件也没卖时，照搬上个月的销量，下一期的销量预测就会是零。这里先看这种预测会漏掉多少销售，等算出预测误差后，再讨论需要额外备多少。</p>
<h3 id="24">2.4 连续四周没有销售的商品在随后四周的表现</h3>
<p>接着，我选取2016年2月1—28日、2月29日—3月27日和3月28日—4月24日这三段已经结束的28天记录。站在每段开始之前，先找出预测日前28天累计销量为零的商品门店组合，再查看这批商品随后卖了多少。这三个日期区间也是原预测实验中用于比较方案的评价期，后面会继续跟踪相同记录的预测误差。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>后续28天</th>
<th style="text-align: right;">预测日前28天累计销量为零序列</th>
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
<p>这三个评价期中，预测日前28天累计销量为零的序列有48.46%至55.58%又出现正销量。也就是说，如果完全照搬最近28天的销量，约一半这类序列会在下一周期出现低估。这给后面的预测比较提供了一个具体问题：加入更长的销售历史和最近一次销售时间，能否改善这些零预测？</p>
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
<p>上面的描述性结果把研究问题收敛到几个可以计算的比较：预测日前28天累计销量为零之后，较长历史或间歇销售方法能不能减少误差。利用多家门店共同训练，是否好于各店分别训练。时间与日期信息、不同损失函数分别带来什么结果。预测误差又怎样影响单周期的短缺和剩余。下面所有预测方法都在相同的商品门店组合、相同28天目标和按日期划分的评价区间上比较。</p>
<h3 id="31">3.1 预测误差的计算</h3>
<p>对每条商品门店序列，我先计算28天预测量与实际累计销量之差，再取绝对值。所有序列的绝对误差等权平均，得到平均绝对误差（MAE）：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mo>MAE</mo><mo>&#x0003D;</mo><mfrac><mrow><mn>1</mn></mrow><mrow><mi>N</mi></mrow></mfrac><munderover><mo>&#x02211;</mo><mrow><mi>i</mi><mo>&#x0003D;</mo><mn>1</mn></mrow><mrow><mi>N</mi></mrow></munderover><mo stretchy="false">&#x0007C;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>D</mi><mi>i</mi></msub><mo stretchy="false">&#x0007C;</mo><mo>&#x0002E;</mo></mrow></math><span class="eqno">(2)</span></div>
<p>每次评价包含30,490条序列。MAE为10件，意思是每条商品门店序列的28天预测与实际销量平均相差10件。为了看整体高估还是低估，我还计算预测减实际的平均偏差：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mo>Bias</mo><mo>&#x0003D;</mo><mfrac><mrow><mn>1</mn></mrow><mrow><mi>N</mi></mrow></mfrac><munderover><mo>&#x02211;</mo><mrow><mi>i</mi><mo>&#x0003D;</mo><mn>1</mn></mrow><mrow><mi>N</mi></mrow></munderover><mo stretchy="false">&#x00028;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>D</mi><mi>i</mi></msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002E;</mo></mrow></math><span class="eqno">(3)</span></div>
<p>偏差为负表示预测偏低，为正表示预测偏高。总MAE可能被销量规模较大的序列带动，所以后面再按门店、销售频率和预测日前28天累计销量区间拆开观察。本文使用商品门店层面的28天MAE。M5官方竞赛使用每日、分层加权的WRMSSE，两者不能直接当作同一个竞赛分数。</p>
<h3 id="32">3.2 训练样本与评价日期</h3>
<p>先看一个具体预测日期。假设现在是2016年1月31日，下一步要预测2月1—28日的销量。训练所用的每一行，对应某个商品、某家门店和一个过去的预测日期：该日期之前的销量形成输入，随后28天已经发生的销量形成标签。</p>
<p>程序向前每隔14天取一次样本，共取27个日期，覆盖364天的历史状态。最后一次取样的28天标签在2016年1月31日结束，所以训练使用的销量已经全部发生。30,490条序列各取27次，共得到823,230行训练样本。相邻标签重叠14天，样本间存在时间相关性。两种LightGBM训练方式采用相同的取样日期。</p>
<p>这次拟合的训练标签零值比例为11.20%，对应28天累计销量的中位数为14件，换算成日均标签为0.5件。它与全日期统计中的29.31%零值比例不同，原因是训练样本取自较晚的一段历史，并且每隔14天取样。理解模型输入和标签时，要以这一实际训练范围为准。</p>
<p>我把2016年4月25日设为备货日，评估随后四周的销售情况。为了给模型预测和前28天销量分配权重，我先比较两者在备货日前连续三个周期的预测误差。第5.2节再考察把这段历史延长到四至六个周期的影响。</p>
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
<p>表中前三行涵盖2016年2月1日至4月24日，共84天。每期都有30,490条预测，合在一起可以估计组合权重，也可以观察各类商品的预测误差。修订权重前，我已经看过4月25日至5月22日的销量。本文保留这段日期，便于对照两次计算的结果。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/01_time.svg" target="_blank"><img alt="图8：原实验的训练标签日期与四次评价日期。每次训练使用此前已结束的销量区间，随后28天用于比较预测。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/01_time.svg" loading="lazy"></a><figcaption>图8：原实验的训练标签日期与四次评价日期。每次训练使用此前已结束的销量区间，随后28天用于比较预测。 · 点击查看矢量原图</figcaption></figure>
<h3 id="33-364">3.3 连续364天的历史评价</h3>
<p>2月至4月的销售情况能代表其他季节吗？我将起点提前到2015年4月27日，按28天一段连续预测到2016年4月24日。13段正好覆盖52周，最后三段与上表重合。各期模型沿用同一套参数，每次重新截取当时已有的销量并训练。这样就可以逐期比较两种训练方式在不同季节的表现。</p>
<h2 id="4">4. 预测方法与模型设定</h2>
<h3 id="41-28">4.1 预测日前28天销量基准和间歇销售方法</h3>
<p>我先设一个容易复算的基准：把预测日之前连续28天的累计销量，直接作为未来28天的预测值。下文称它为“前28天销量基准”。近56天累计销量除以2，近7天累计销量乘4，则分别检查较长平均期和最近一周外推到四周的结果。</p>
<p>考虑到许多序列中间有很长的零销量间隔，我把Croston-SBA也纳入比较。它分别平滑“有销量时卖出多少”和“两次有销量之间隔几天”。若第<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>k</mi></mrow></math>次正销量为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>z</mi><mi>k</mi></msub></mrow></math>，它与上次正销量的间隔为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>a</mi><mi>k</mi></msub></mrow></math>，指数平滑更新为：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mover><mi>z</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub><mo>&#x0003D;</mo><mo stretchy="false">&#x00028;</mo><mn>1</mn><mo>&#x02212;</mo><mi>&#x003B1;</mi><mo stretchy="false">&#x00029;</mo><msub><mover><mi>z</mi><mo>&#x0005E;</mo></mover><mrow><mi>k</mi><mo>&#x02212;</mo><mn>1</mn></mrow></msub><mo>&#x0002B;</mo><mi>&#x003B1;</mi><msub><mi>z</mi><mi>k</mi></msub><mo>&#x0002C;</mo><mspace width="2em" /><msub><mover><mi>a</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub><mo>&#x0003D;</mo><mo stretchy="false">&#x00028;</mo><mn>1</mn><mo>&#x02212;</mo><mi>&#x003B1;</mi><mo stretchy="false">&#x00029;</mo><msub><mover><mi>a</mi><mo>&#x0005E;</mo></mover><mrow><mi>k</mi><mo>&#x02212;</mo><mn>1</mn></mrow></msub><mo>&#x0002B;</mo><mi>&#x003B1;</mi><msub><mi>a</mi><mi>k</mi></msub><mo>&#x0002E;</mo></mrow></math><span class="eqno">(4)</span></div>
<p>数量估计除以间隔估计得到每日销量，再乘28得到周期预测。SBA对结果乘以<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mn>1</mn><mo>&#x02212;</mo><mi>&#x003B1;</mi><mo>&#x0002F;</mo><mn>2</mn></mrow></math>作偏差修正：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msup><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mrow><mrow><mi mathvariant="normal">S</mi><mi mathvariant="normal">B</mi><mi mathvariant="normal">A</mi></mrow></mrow></msup><mo>&#x0003D;</mo><mn>28</mn><mrow><mo stretchy="true" fence="true" form="prefix">&#x00028;</mo><mn>1</mn><mo>&#x02212;</mo><mfrac><mrow><mi>&#x003B1;</mi></mrow><mrow><mn>2</mn></mrow></mfrac><mo stretchy="true" fence="true" form="postfix">&#x00029;</mo></mrow><mfrac><mrow><msub><mover><mi>z</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub></mrow><mrow><msub><mover><mi>a</mi><mo>&#x0005E;</mo></mover><mi>k</mi></msub></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(5)</span></div>
<p>每次预测前，程序读取过去365天，在第一次正销量处初始化数量和间隔，后续出现正销量时更新这两个估计。全年都为零的序列预测为零。主实验预设<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B1;</mi><mo>&#x0003D;</mo><mn>0.1</mn></mrow></math>，即新观测在每次更新中占10%。在2016年2月1日至4月24日的三次预测中，0.1的平均MAE在六个候选值中最低，具体结果放在附录。</p>
<h3 id="42-34">4.2 梯度提升树与34项输入</h3>
<p>前28天销量基准只看一个总量。LightGBM梯度提升树则可以同时参考销量水平、波动、销售间隔、商品类别、门店和日期信息。输入均按商品门店序列构造，共34项。这里的日期变量具体包括预测起始日的月份、年份、星期和时间位置，以及未来28天内的节日和SNAP标记天数：</p>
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
<td>去年同期28天均值、距上次销售的天数（上限112天）</td>
<td style="text-align: right;">2</td>
</tr>
<tr>
<td>日期、节日与SNAP</td>
<td>起始月份、年份、星期、时间位置、未来28天内有事件的天数、四类事件各自的天数、SNAP标记天数</td>
<td style="text-align: right;">10</td>
</tr>
</tbody>
</table></div>
<p>销量特征使用截至信息截止日的记录。标签取随后28天累计销量除以28，使训练目标位于日均尺度。模型输出乘回28，才成为一周期的预测件数：</p>
<pre><code class="language-python">history28 = sales[:, t-28:t]
feature_mean28 = history28.mean(axis=1)
label_mean28 = sales[:, t:t+28].mean(axis=1)
prediction28 = model.predict(features_at_t) * 28
</code></pre>
<p>类别标识交给LightGBM作为类别变量。预测未来28天时，日期、节日安排和SNAP标记已经公布，因此可以计算这个预测期内对应的天数。零值比例、最近销售间隔等特征则由过去销量计算。训练代码还把信息截止日之后的销量替换成异常大数，再次计算历史变量，检查模型输入未受未来销量影响。</p>
<h3 id="43">4.3 目标函数和参数比较</h3>
<p>每个训练标签是28天累计量除以28，包含零值和正值。Tweedie目标在方差幂<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi></mrow></math>位于1和2之间时，可以描述带有零值和右偏正值的非负响应，因此适合作为候选损失。模型以<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003BC;</mi><mo>&#x0003D;</mo><msup><mi>e</mi><mi>f</mi></msup></mrow></math>表示条件均值，单条观测损失省略常数后写作：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mi>&#x02113;</mi><mo stretchy="false">&#x00028;</mo><mi>z</mi><mo>&#x0002C;</mo><mi>&#x003BC;</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><mfrac><mrow><msup><mi>&#x003BC;</mi><mrow><mn>2</mn><mo>&#x02212;</mo><mi>p</mi></mrow></msup></mrow><mrow><mn>2</mn><mo>&#x02212;</mo><mi>p</mi></mrow></mfrac><mo>&#x02212;</mo><mfrac><mrow><mi>z</mi><msup><mi>&#x003BC;</mi><mrow><mn>1</mn><mo>&#x02212;</mo><mi>p</mi></mrow></msup></mrow><mrow><mn>1</mn><mo>&#x02212;</mo><mi>p</mi></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(6)</span></div>
<p>主实验预设<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>，后续再比较<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn><mo>&#x0002C;</mo><mn>1.3</mn><mo>&#x0002C;</mo><mn>1.5</mn><mo>&#x0002C;</mo><mn>1.7</mn><mo>&#x0002C;</mo><mn>1.9</mn></mrow></math>，以及Poisson和平方误差目标。这里使用Tweedie作为均值拟合损失，模型的标签仍由整数销量除以28得到。损失函数是否合适，最终看相同日期、相同输入条件下的预测误差。</p>
<p>Tweedie、Poisson和平方误差主要拟合条件均值，MAE的理论最优点预测则对应条件中位数。实验统一计算MAE，直接比较这些候选模型在28天件数上的偏差。库存部分还会进一步考虑多备与少备的成本差异。</p>
<h2 id="5">5. 预测结果</h2>
<h3 id="51">5.1 十家门店共用一个模型与各店独立建模的误差比较</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/16_annual.svg" target="_blank"><img alt="图9：连续13次28天预测的平均绝对误差。横轴标明目标区间的结束日期，每条线对应同一种方法。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/16_annual.svg" loading="lazy"></a><figcaption>图9：连续13次28天预测的平均绝对误差。横轴标明目标区间的结束日期，每条线对应同一种方法。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>方法</th>
<th style="text-align: right;">13期平均MAE</th>
<th style="text-align: right;">最低</th>
<th style="text-align: right;">最高</th>
<th style="text-align: right;">胜过前28天销量基准的期数</th>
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
<td>前28天销量</td>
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
<p>前28天销量基准与其他方法的比较还有一个结果：Croston-SBA在13期的MAE都高于前28天销量基准，近56天均值也只在2期胜出。因此，虽然数据中存在大量零销量，采用更长平均区间或销售间隔方法，在这组实验中仍然没有带来整体改善。</p>
<h3 id="52">5.2 组合预测的依据与权重搜索</h3>
<p>前28天销量基准只需要最近一个周期的记录，LightGBM则同时参考销量均值、波动、销售间隔和商品门店等变量。我想进一步比较：保留模型预测的同时，加入一部分最近实际销量，能否减少预测误差？</p>
<p>这里采用组合预测（forecast combination）的思路。设树模型预测为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>a</mi><mi>i</mi></msub></mrow></math>，预测日前28天累计销量为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>b</mi><mi>i</mi></msub></mrow></math>，用权重<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>w</mi></mrow></math>计算两者的加权平均：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo stretchy="false">&#x00028;</mo><mi>w</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><mi>w</mi><msub><mi>a</mi><mi>i</mi></msub><mo>&#x0002B;</mo><mo stretchy="false">&#x00028;</mo><mn>1</mn><mo>&#x02212;</mo><mi>w</mi><mo stretchy="false">&#x00029;</mo><msub><mi>b</mi><mi>i</mi></msub><mo>&#x0002C;</mo><mspace width="2em" /><mn>0</mn><mo>&#x02264;</mo><mi>w</mi><mo>&#x02264;</mo><mn>1</mn><mo>&#x0002E;</mo></mrow></math><span class="eqno">(7)</span></div>
<p>当两种方法一项高估、一项低估时，加权平均可能抵消部分误差。两者都高估或都低估时，组合预测位于它们之间。这两种方法的有符号误差相关系数为0.802，约13.04%的记录出现相反方向的误差。我据此比较组合的MAE，检验这种差异能否改善整体预测。</p>
<p>我把2016年2月1日至4月24日的91,470条预测放在一起，从0到1每隔0.01取一个权重，分别计算101组预测的MAE。每期都有30,490条记录，三期等权平均与合在一起计算的结果一致。表中也列出了只按0.25的间隔搜索时找到的最低值。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>方法</th>
<th>LightGBM权重</th>
<th>三期平均MAE（件）</th>
</tr>
</thead>
<tbody>
<tr>
<td>过去28天销量</td>
<td>0</td>
<td>11.348945</td>
</tr>
<tr>
<td>仅LightGBM</td>
<td>1</td>
<td>10.665756</td>
</tr>
<tr>
<td>步长0.25</td>
<td>0.75</td>
<td>10.536781</td>
</tr>
<tr>
<td>步长0.01</td>
<td>0.71</td>
<td>10.534454</td>
</tr>
<tr>
<td>加权中位数精确解</td>
<td>0.712302</td>
<td>10.534448</td>
</tr>
</tbody>
</table></div>
<p>我还利用MAE关于权重的凸性核对搜索结果。对<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>a</mi><mi>i</mi></msub><mo>&#x02260;</mo><msub><mi>b</mi><mi>i</mi></msub></mrow></math>的记录，令<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>t</mi><mi>i</mi></msub><mo>&#x0003D;</mo><mo stretchy="false">&#x00028;</mo><msub><mi>D</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>b</mi><mi>i</mi></msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002F;</mo><mo stretchy="false">&#x00028;</mo><msub><mi>a</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>b</mi><mi>i</mi></msub><mo stretchy="false">&#x00029;</mo></mrow></math>，则绝对误差可以写为：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mo stretchy="false">&#x0007C;</mo><msub><mi>D</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>b</mi><mi>i</mi></msub><mo>&#x02212;</mo><mi>w</mi><mo stretchy="false">&#x00028;</mo><msub><mi>a</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>b</mi><mi>i</mi></msub><mo stretchy="false">&#x00029;</mo><mo stretchy="false">&#x0007C;</mo><mo>&#x0003D;</mo><mo stretchy="false">&#x0007C;</mo><msub><mi>a</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>b</mi><mi>i</mi></msub><mo stretchy="false">&#x0007C;</mo><mspace width="0.167em" /><mo stretchy="false">&#x0007C;</mo><msub><mi>t</mi><mi>i</mi></msub><mo>&#x02212;</mo><mi>w</mi><mo stretchy="false">&#x0007C;</mo><mo>&#x0002E;</mo></mrow></math><span class="eqno">(8)</span></div>
<p>因此，固定两组预测后，使MAE最小的权重可以通过<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>t</mi><mi>i</mi></msub></mrow></math>的加权中位数求得，每条记录的权重为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mo stretchy="false">&#x0007C;</mo><msub><mi>a</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>b</mi><mi>i</mi></msub><mo stretchy="false">&#x0007C;</mo></mrow></math>，最后把解限制在0至1之间。两种预测相同的记录不影响权重选择。精确解为0.712302，0.01步长搜索得到0.71，两者的MAE相差约0.000006件。我采用0.71作为后续预测和库存计算的统一权重。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/weight_search.svg" target="_blank"><img alt="图10：组合权重搜索：左图比较三个区间及其平均MAE，右图显示权重变化带来的误差增量。" src="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/weight_search.svg" loading="lazy"></a><figcaption>图10：组合权重搜索：左图比较三个区间及其平均MAE，右图显示权重变化带来的误差增量。 · 点击查看矢量原图</figcaption></figure>
<p>如果每四周重新选一次权重，参考多久的预测记录比较合适？我从第七期开始做比较。第七期开始时已经有六期预测，可以分别取最近三、四、五、六期选权重，再预测同一批商品在接下来四周的销量。接着往后推四周，重新选权重，直到第十三期。这样四种做法都在2015年10月12日至2016年4月24日的同七个周期接受评价。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>选权重时参考的历史长度</th>
<th style="text-align: right;">七次选出的模型权重范围</th>
<th style="text-align: right;">随后一期的MAE均值（件）</th>
</tr>
</thead>
<tbody>
<tr>
<td>3期，84天</td>
<td style="text-align: right;">0.75–0.94</td>
<td style="text-align: right;">10.2438</td>
</tr>
<tr>
<td>4期，112天</td>
<td style="text-align: right;">0.77–0.91</td>
<td style="text-align: right;">10.2455</td>
</tr>
<tr>
<td>5期，140天</td>
<td style="text-align: right;">0.78–0.90</td>
<td style="text-align: right;">10.2478</td>
</tr>
<tr>
<td>6期，168天</td>
<td style="text-align: right;">0.83–0.90</td>
<td style="text-align: right;">10.2462</td>
</tr>
</tbody>
</table></div>
<p>参考的历史从三期增加到六期，权重的变化范围缩小了，四种做法的平均误差却相差不到0.005件。就这七次预测而言，延长参考时间对平均误差影响很小。表中的最后一次预测开始于3月28日。到了4月25日，3月28日至4月24日的实际销量也已经知道了，按最近三期重新计算，模型权重为0.71。</p>
<h3 id="53">5.3 固定权重后的预测结果</h3>
<p>选定0.71后，模型预测与前28天实际销量分别占71%和29%。下表使用相同的商品门店记录比较各方法。前三列同时参与了权重选择，最后一列用于评价固定后的方案。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>方法</th>
<th>2月1—28日</th>
<th>2月29日—3月27日</th>
<th>3月28日—4月24日</th>
<th>4月25日—5月22日</th>
</tr>
</thead>
<tbody>
<tr>
<td>前28天销量基准</td>
<td>11.603</td>
<td>11.363</td>
<td>11.081</td>
<td>11.329</td>
</tr>
<tr>
<td>近56天均值</td>
<td>12.247</td>
<td>11.938</td>
<td>11.319</td>
<td>11.487</td>
</tr>
<tr>
<td>近7天外推</td>
<td>14.221</td>
<td>13.755</td>
<td>14.377</td>
<td>13.775</td>
</tr>
<tr>
<td>Croston-SBA</td>
<td>13.329</td>
<td>12.313</td>
<td>12.438</td>
<td>11.430</td>
</tr>
<tr>
<td>十店数据共同建模</td>
<td>11.222</td>
<td>10.663</td>
<td>10.112</td>
<td>10.167</td>
</tr>
<tr>
<td>每家门店分别建模</td>
<td>11.508</td>
<td>11.203</td>
<td>10.516</td>
<td>10.416</td>
</tr>
<tr>
<td>两种树模型等权平均</td>
<td>11.205</td>
<td>10.687</td>
<td>10.141</td>
<td>10.131</td>
</tr>
<tr>
<td>71%模型＋29%前28天销量</td>
<td>11.010</td>
<td>10.550</td>
<td>10.043</td>
<td>10.232</td>
</tr>
</tbody>
</table></div>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/models.svg" target="_blank"><img alt="图11：各方法在相同28天区间的平均绝对误差，组合预测使用固定0.71权重。" src="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/models.svg" loading="lazy"></a><figcaption>图11：各方法在相同28天区间的平均绝对误差，组合预测使用固定0.71权重。 · 点击查看矢量原图</figcaption></figure>
<p>2016年4月25日至5月22日，前28天销量基准的MAE为11.329件，组合预测为10.232件，下降9.69%。同一区间，单独使用十店共同训练模型的MAE为10.167件，两种树模型等权平均为10.131件，均低于组合预测。</p>
<p>从权重0.75细化为0.71后，前三个区间的平均MAE由10.536781件降至10.534454件，但4月25日至5月22日的MAE由10.207903件升至10.231800件。细化搜索更准确地找到了已观察记录上的最优权重，后一个区间却略有退步。因此，我保留按前三个区间选出的0.71，并把这种差异作为权重稳定性的观察结果。</p>
<h3 id="54-snap">5.4 损失函数、节日和SNAP变量的比较</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/revised/ablation.svg" target="_blank"><img alt="图12：三个28天评价期上的损失函数与输入变量对照。左图比较特征组，右图比较损失函数，纵轴均从零起算。" src="../assets/blog/m5-demand-planning/reports/blog/assets/revised/ablation.svg" loading="lazy"></a><figcaption>图12：三个28天评价期上的损失函数与输入变量对照。左图比较特征组，右图比较损失函数，纵轴均从零起算。 · 点击查看矢量原图</figcaption></figure>
<p>对照实验使用2016年2月1日至4月24日的三个评价周期，保持训练日期、特征和树参数一致。Tweedie <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>、Poisson和平方误差的三期平均MAE分别为10.666、10.706和10.829件。在这组配置下，Tweedie的三期平均误差较低。</p>
<p>接着比较Tweedie参数，<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.3</mn></mrow></math>的平均MAE为10.663件，与<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>相差约0.003件。分期看，<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.3</mn></mrow></math>在前两期较好，<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>在第三期较好。两者的排序随日期改变，因此原方案继续保留<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi><mo>&#x0003D;</mo><mn>1.1</mn></mrow></math>，完整参数比较放在附录。</p>
<p>我另外比较了两种输入变量删减方案。第一种移除节日和SNAP的六个变量，三个28天评价期的平均MAE由10.666件变为10.648件，前两期下降，第三期上升。第二种移除表中“日期、节日与SNAP”一行的全部十个变量，平均MAE为10.667件，与完整模型接近。这些结果表明，在本次28天累计销量预测中，两组变量的加入均未带来稳定的误差下降。</p>
<h3 id="55">5.5 不同门店和销量规模的误差</h3>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/groups.svg" target="_blank"><img alt="图13：最后一次评价中各门店及频率组的误差件数与样本量。" src="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/groups.svg" loading="lazy"></a><figcaption>图13：最后一次评价中各门店及频率组的误差件数与样本量。 · 点击查看矢量原图</figcaption></figure>
<p>总体MAE汇总了30,490条序列，我还想知道改善落在哪些商品上。先按门店查看，再按原方案使用的零销量频率组查看。频率组固定取2015年2月1日至2016年1月31日的零销量比例，按不超过1/3、超过1/3但不超过2/3、超过2/3分为低、中、高三档。这样，每次比较中的组员保持一致。</p>
<p>第2.4节里有一批商品连续四周没有销售，基准预测自然为零。我把它们单列，再按销量规模划分其余记录。28天卖出7件、28件和84件，分别相当于平均每四天卖一件、每天卖一件和每天卖三件。这样划分便于解释各组的日均销量，也让销量相同的记录留在同一组。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/volume.svg" target="_blank"><img alt="图14：按预测日前28天累计销量分组，比较两种预测的平均绝对误差和平均偏差。" src="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/volume.svg" loading="lazy"></a><figcaption>图14：按预测日前28天累计销量分组，比较两种预测的平均绝对误差和平均偏差。 · 点击查看矢量原图</figcaption></figure>
<div class="table-wrap"><table>
<thead>
<tr>
<th>预测日前28天累计销量</th>
<th>序列数</th>
<th>基准MAE</th>
<th>组合MAE</th>
<th>基准偏差</th>
<th>组合偏差</th>
</tr>
</thead>
<tbody>
<tr>
<td>0件</td>
<td>1,587</td>
<td>18.893</td>
<td>16.442</td>
<td>-18.893</td>
<td>-14.577</td>
</tr>
<tr>
<td>1—7件</td>
<td>6,801</td>
<td>3.992</td>
<td>3.428</td>
<td>-2.593</td>
<td>-1.491</td>
</tr>
<tr>
<td>8—28件</td>
<td>11,771</td>
<td>6.097</td>
<td>5.484</td>
<td>-1.207</td>
<td>-0.863</td>
</tr>
<tr>
<td>29—84件</td>
<td>7,257</td>
<td>12.375</td>
<td>11.291</td>
<td>-0.116</td>
<td>-0.650</td>
</tr>
<tr>
<td>85件及以上</td>
<td>3,074</td>
<td>41.224</td>
<td>37.757</td>
<td>4.727</td>
<td>-0.237</td>
</tr>
</tbody>
</table></div>
<p>在前四周没有销量的1,587条序列中，有1,246条随后卖出了商品。基准预测全部为零，所以这一组的MAE正好等于随后四周的平均销量，即18.893件。组合预测把误差降到了16.442件。至于销量回升来自正常波动、重新上架还是到货恢复，仍需对照上架和库存记录。</p>
<p>另一组也值得留意。前四周至少卖出85件的商品，平均绝对误差从41.224件降至37.757件，平均偏差却从高估4.727件变为低估0.237件。高估和低估在平均偏差里可以互相抵消，但一家店剩下来的货，未必能及时送到另一家缺货的店。接下来我按商品和门店逐条计算缺货与剩余，再分别求和。</p>
<h2 id="6">6. 预测结果与单周期备货</h2>
<h3 id="61">6.1 备货数量与缺货、剩余成本</h3>
<p>预测给出预计销量，计划人员还要决定准备多少库存。若直接按预测量备货，实际销量高于预测时会缺货，低于预测时则会剩余。为了比较这两种后果，我把前28天销量基准和0.71权重组合预测分别转成一套备货方案，在相同库存假设下计算缺货量和期末剩余量。</p>
<p>这里采用单周期库存模型的思路，也称报童模型（newsvendor model）。设周期开始时可用库存为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>A</mi></mrow></math>，实际需求为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>D</mi></mrow></math>，缺一件的成本为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>c</mi><mi>u</mi></msub></mrow></math>，期末多剩一件的成本为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>c</mi><mi>o</mi></msub></mrow></math>。本次以实际销量作为需求量，成本函数为：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mi>C</mi><mo stretchy="false">&#x00028;</mo><mi>A</mi><mo>&#x0002C;</mo><mi>D</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><msub><mi>c</mi><mi>u</mi></msub><mo stretchy="false">&#x00028;</mo><mi>D</mi><mo>&#x02212;</mo><mi>A</mi><msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002B;</mo></msub><mo>&#x0002B;</mo><msub><mi>c</mi><mi>o</mi></msub><mo stretchy="false">&#x00028;</mo><mi>A</mi><mo>&#x02212;</mo><mi>D</mi><msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002B;</mo></msub><mo>&#x0002C;</mo><mspace width="2em" /><mo stretchy="false">&#x00028;</mo><mi>x</mi><msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002B;</mo></msub><mo>&#x0003D;</mo><mo>max</mo><mo stretchy="false">&#x00028;</mo><mi>x</mi><mo>&#x0002C;</mo><mn>0</mn><mo stretchy="false">&#x00029;</mo><mo>&#x0002E;</mo></mrow></math><span class="eqno">(9)</span></div>
<p>多准备一件库存，在需求大于库存时少缺一件，在需求小于或等于库存时多剩一件。若需求分布函数为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>F</mi></mrow></math>，两者边际期望成本相等时有<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>c</mi><mi>u</mi></msub><mo stretchy="false">[</mo><mn>1</mn><mo>&#x02212;</mo><mi>F</mi><mo stretchy="false">&#x00028;</mo><mi>A</mi><mo stretchy="false">&#x00029;</mo><mo stretchy="false">]</mo><mo>&#x0003D;</mo><msub><mi>c</mi><mi>o</mi></msub><mi>F</mi><mo stretchy="false">&#x00028;</mo><mi>A</mi><mo stretchy="false">&#x00029;</mo></mrow></math>，于是连续分布下的最优库存满足：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mi>F</mi><mo stretchy="false">&#x00028;</mo><msup><mi>A</mi><mo>&#x0002A;</mo></msup><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><mfrac><mrow><msub><mi>c</mi><mi>u</mi></msub></mrow><mrow><msub><mi>c</mi><mi>u</mi></msub><mo>&#x0002B;</mo><msub><mi>c</mi><mi>o</mi></msub></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(10)</span></div>
<p>本次假设缺一件的成本为剩一件的9倍，对应目标分位数为90%。整数需求采用累计概率首次达到该比例的库存件数。9∶1是用于研究成本权衡的情景设定，M5销量表没有提供企业实际缺货与库存成本。</p>
<h3 id="62">6.2 预测误差与目标库存</h3>
<p>确定90%的目标分位数后，还需要估计实际销量可能超过预测多少。基准方法和组合预测的误差不同，所以我分别用2016年2月1日至4月24日的历史误差计算备货余量。</p>
<p>不同商品的销量相差较大，直接汇总件数误差容易让大销量商品决定余量。我先将实际销量减去预测值，再按预测规模缩放：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>r</mi><mi>i</mi></msub><mo>&#x0003D;</mo><mfrac><mrow><msub><mi>D</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub></mrow><mrow><mo stretchy="false">&#x00028;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x0002B;</mo><mn>1</mn><msup><mo stretchy="false">&#x00029;</mo><mrow><mi>&#x003B2;</mi></mrow></msup></mrow></mfrac><mo>&#x0002E;</mo></mrow></math><span class="eqno">(11)</span></div>
<p>正误差表示低估，加1使预测为零时也能计算。为了让销量较高的商品有更大的绝对余量，又避免余量与销量等比例增加，主方案采用<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B2;</mi><mo>&#x0003D;</mo><mn>0.5</mn></mrow></math>，即平方根缩放，并按三个品类与第5.5节定义的三档零销量频率交叉分成九组。每条序列只有三次误差，单独估计尾部分位数很容易受一次大误差影响。分组后，销售频率相近、品类相同的商品可以共同提供误差样本。三档按比例区间等宽划分，便于与只按品类计算的结果对照。该方法假设组内缩放后的误差具有一定可比性，第6.3节再比较分组和缩放方式。</p>
<p>对每组取缩放误差的90%经验分位数<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>q</mi><mi>g</mi></msub></mrow></math>，再换回件数并加到预测量上，得到目标库存<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>S</mi><mi>i</mi></msub></mrow></math>：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>S</mi><mi>i</mi></msub><mo>&#x0003D;</mo><mrow><mo stretchy="true" fence="true" form="prefix">&#x02308;</mo><mo>max</mo><mrow><mo stretchy="true" fence="true" form="prefix">&#x00028;</mo><mn>0</mn><mo>&#x0002C;</mo><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x0002B;</mo><msub><mi>q</mi><mrow><mi>g</mi><mo stretchy="false">&#x00028;</mo><mi>i</mi><mo stretchy="false">&#x00029;</mo></mrow></msub><msqrt><mrow><msub><mover><mi>D</mi><mo>&#x0005E;</mo></mover><mi>i</mi></msub><mo>&#x0002B;</mo><mn>1</mn></mrow></msqrt><mo stretchy="true" fence="true" form="postfix">&#x00029;</mo></mrow><mo stretchy="true" fence="true" form="postfix">&#x02309;</mo></mrow><mo>&#x0002E;</mo></mrow></math><span class="eqno">(12)</span></div>
<p>M5未提供门店期初库存。我把期初库存<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>I</mi><mi>i</mi></msub></mrow></math>设为预测日前28天累计销量的一半并向上取整，在途和欠单设为零，假设本次补货在周期开始前全部可用。净补货量<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>Q</mi><mi>i</mi></msub></mrow></math>和周期可用库存<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>A</mi><mi>i</mi></msub></mrow></math>为：</p>
<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>Q</mi><mi>i</mi></msub><mo>&#x0003D;</mo><mo>max</mo><mo stretchy="false">&#x00028;</mo><mn>0</mn><mo>&#x0002C;</mo><msub><mi>S</mi><mi>i</mi></msub><mo>&#x02212;</mo><msub><mi>I</mi><mi>i</mi></msub><mo stretchy="false">&#x00029;</mo><mo>&#x0002C;</mo><mspace width="2em" /><msub><mi>A</mi><mi>i</mi></msub><mo>&#x0003D;</mo><msub><mi>I</mi><mi>i</mi></msub><mo>&#x0002B;</mo><msub><mi>Q</mi><mi>i</mi></msub><mo>&#x0002E;</mo></mrow></math><span class="eqno">(13)</span></div>
<p>例如预测为99件，组内误差分位数为2，目标库存为<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mn>99</mn><mo>&#x0002B;</mo><mn>2</mn><msqrt><mrow><mn>100</mn></mrow></msqrt><mo>&#x0003D;</mo><mn>119</mn></mrow></math>件。已有40件时，需要补79件。已有130件时，无须补货，周期可用库存仍是130件。</p>
<pre><code class="language-python">target_stock = ceil(max(0, forecast28 + q90 * sqrt(forecast28 + 1)))
order_qty = max(0, target_stock - opening_stock)
available_stock = opening_stock + order_qty
</code></pre>
<p>计算补货量时只使用预测、已确定的误差分位数和期初库存。随后按商品编码与门店编码连接实际销量，计算缺货和剩余。这样，每条建议可以追溯到对应商品，评价数据的排列顺序也不会改变补货数量。</p>
<h3 id="63">6.3 分组与误差缩放的时间顺序比较</h3>
<p>我将三个28天区间依次用于选择权重、校准误差和评价库存：2月1—28日以0.01步长选出0.62权重，2月29日—3月27日计算误差分位数，3月28日—4月24日计算备货结果。所有候选校准方法使用相同的十店共同训练模型和0.62权重，改变的只有分组与误差缩放方式。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>误差分组</th>
<th>β</th>
<th>周期无短缺比例</th>
<th>缺货量（件）</th>
<th>剩余量（件）</th>
<th>9∶1合计成本</th>
</tr>
</thead>
<tbody>
<tr>
<td>仅按品类</td>
<td>0</td>
<td>90.69%</td>
<td>63,019</td>
<td>476,563</td>
<td>1,043,734</td>
</tr>
<tr>
<td>仅按品类</td>
<td>0.5</td>
<td>91.24%</td>
<td>45,861</td>
<td>501,780</td>
<td>914,529</td>
</tr>
<tr>
<td>仅按品类</td>
<td>1</td>
<td>92.12%</td>
<td>25,394</td>
<td>859,037</td>
<td>1,087,583</td>
</tr>
<tr>
<td>品类与频率三组</td>
<td>0</td>
<td>91.02%</td>
<td>53,534</td>
<td>487,053</td>
<td>968,859</td>
</tr>
<tr>
<td>品类与频率三组</td>
<td>0.5</td>
<td>91.26%</td>
<td>44,509</td>
<td>508,436</td>
<td>909,017</td>
</tr>
<tr>
<td>品类与频率三组</td>
<td>1</td>
<td>91.43%</td>
<td>34,514</td>
<td>660,397</td>
<td>971,023</td>
</tr>
</tbody>
</table></div>
<p>在这个28天区间内，按品类与频率分组、采用平方根缩放的成本为909,017，低于仅按品类校准的914,529，下降0.60%。频率分组方案少缺1,352件，多剩6,656件。在9∶1计价下，减少缺货带来的成本下降超过了剩余增加带来的成本上升。</p>
<h3 id="64">6.4 两套备货方案的比较结果</h3>
<p>完整方案采用0.71组合权重，并分别使用基准和组合预测在2月1日至4月24日的误差校准库存。评价区间为2016年4月25日至5月22日。两套方案的期初库存和到货假设相同，结果如下：</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>指标</th>
<th>前28天销量基准备货方案</th>
<th>71%模型组合备货方案</th>
</tr>
</thead>
<tbody>
<tr>
<td>净补货量（件）</td>
<td>1,191,888</td>
<td>1,078,685</td>
</tr>
<tr>
<td>缺货量（件）</td>
<td>67,320</td>
<td>58,241</td>
</tr>
<tr>
<td>期末剩余量（件）</td>
<td>626,582</td>
<td>504,300</td>
</tr>
<tr>
<td>周期无短缺序列占比</td>
<td>91.39%</td>
<td>91.75%</td>
</tr>
<tr>
<td>9∶1合计模拟成本</td>
<td>1,232,462</td>
<td>1,028,469</td>
</tr>
</tbody>
</table></div>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/inventory.svg" target="_blank"><img alt="图15：基准与组合预测两套备货方案的缺货量、剩余量和合计模拟成本。" src="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/inventory.svg" loading="lazy"></a><figcaption>图15：基准与组合预测两套备货方案的缺货量、剩余量和合计模拟成本。 · 点击查看矢量原图</figcaption></figure>
<p>组合方案对6,346条记录增加了补货，对21,925条记录减少了补货，其余2,219条保持不变。合计少补113,203件，缺货减少9,079件，期末剩余减少122,282件。三个数字可以对账。少剩的122,282件中，113,203件来自少补货，另外9,079件对应原来未能满足的需求。</p>
<p>每少缺一件按9个成本单位计算，每少剩一件按1个单位计算。两项合计减少203,993个单位，占基准成本的16.55%。两套方案各自依据历史误差确定备货余量，这个降幅包含预测量和余量两项变化。</p>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/coverage.svg" target="_blank"><img alt="图16：组合方案在各品类、销售频率和预测日前28天销量组中的库存覆盖。" src="../assets/blog/m5-demand-planning/reports/blog/assets/revised_dec15/coverage.svg" loading="lazy"></a><figcaption>图16：组合方案在各品类、销售频率和预测日前28天销量组中的库存覆盖。 · 点击查看矢量原图</figcaption></figure>
<p>组合方案有91.75%的商品—门店序列备货充足。食品中零销量日占比不超过三分之一的那一组，覆盖率为88.54%。前28天没有销售的1,587条序列中，只有69.12%备货充足。90%是成本假设给出的目标分位数，各组实际覆盖率还要逐一核对。</p>
<h3 id="65">6.5 高销量商品的预测误差与缺货量</h3>
<p>第5.5节中，五组商品的平均绝对误差都下降了。按同样的五组统计缺货件数，结果却有所不同。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th>预测日前28天累计销量</th>
<th style="text-align: right;">基准备货短缺（件）</th>
<th style="text-align: right;">组合备货短缺（件）</th>
<th style="text-align: right;">变化（件）</th>
</tr>
</thead>
<tbody>
<tr>
<td>0件</td>
<td style="text-align: right;">25,594</td>
<td style="text-align: right;">19,156</td>
<td style="text-align: right;">−6,438</td>
</tr>
<tr>
<td>1—7件</td>
<td style="text-align: right;">6,969</td>
<td style="text-align: right;">5,047</td>
<td style="text-align: right;">−1,922</td>
</tr>
<tr>
<td>8—28件</td>
<td style="text-align: right;">7,307</td>
<td style="text-align: right;">6,040</td>
<td style="text-align: right;">−1,267</td>
</tr>
<tr>
<td>29—84件</td>
<td style="text-align: right;">9,767</td>
<td style="text-align: right;">8,394</td>
<td style="text-align: right;">−1,373</td>
</tr>
<tr>
<td>85件及以上</td>
<td style="text-align: right;">17,683</td>
<td style="text-align: right;">19,604</td>
<td style="text-align: right;">+1,921</td>
</tr>
</tbody>
</table></div>
<p>在前28天销量达到85件的3,074条记录中，有288条比基准多缺了5,588件，另有127条少缺了3,667件，其余记录的缺货量没有变化。两者相抵，这组多缺了1,921件。</p>
<p>我从中找出缺货增量最大的一条。CA_3门店的商品 <code>FOODS_3_090</code> 在前四周卖了3,090件。十店共用的模型预测下一期会卖出约2,667件，组合预测约为2,790件。按各自的历史误差加上余量后，基准方案准备3,324件，组合方案准备2,987件。后来这家店实际卖出了3,357件。两套方案在模拟中分别缺33件和370件。</p>
<p>这一组少补了42,243件，期末少剩40,322件。按9∶1计算，少剩的库存抵消了额外缺货的成本，组内总成本仍下降23,033个单位。若某种零件短缺一天就会耽误整台设备交付，我会先查这类零件在需求日前能否补齐，再决定能否接受这笔取舍。</p>
<h2 id="7">7. 从门店销量到维修备件计划</h2>
<p>回到开头。假如你进店的那天，店里没有那枚前置摄像头，店员说这个月备的货已经够了。你大概还会追问一句，分给我这台手机的那一件，什么时候能到？</p>
<p>这也是我在算完备货量以后最想查的一项信息。十家门店共用一个模型，13次预测的平均绝对误差都低于各店独立建模。可到了具体的备货决策，即使五组商品的预测误差都下降了，销量最高的那一组仍然多缺了1,921件。</p>
<p>M5记录了每天卖出去的商品。要把这套方法用于维修门店，我会先按机型和物料编码核对工单，确认需要哪一种配件、哪天要用。再查门店可用库存，以及在途配件最早能在什么时候验收。如果那枚摄像头两天后才能用，今天的维修就还差一件。这时值得先查的是附近门店有没有适配的现货，能否在约定的取机时间前调到店里。</p>
<h2 id="_1">附录：参数比较与复核资料</h2>
<figure><a href="../assets/blog/m5-demand-planning/reports/blog/assets/research/14_parameters.svg" target="_blank"><img alt="图17：Croston平滑系数与Tweedie方差幂的逐期比较。每条线对应一个明确的评价日期，纵轴从零起算。" src="../assets/blog/m5-demand-planning/reports/blog/assets/research/14_parameters.svg" loading="lazy"></a><figcaption>图17：Croston平滑系数与Tweedie方差幂的逐期比较。每条线对应一个明确的评价日期，纵轴从零起算。 · 点击查看矢量原图</figcaption></figure>
<p>Croston-SBA的<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B1;</mi></mrow></math>和Tweedie方差幂<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>p</mi></mrow></math>都用2016年2月1日至4月24日的三个周期比较。下表给出这三期的平均MAE，说明主方案参数的选择背景。</p>
<div class="table-wrap"><table>
<thead>
<tr>
<th style="text-align: right;">Croston-SBA α</th>
<th style="text-align: right;">这三期的平均MAE（件）</th>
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
<th style="text-align: right;">这三期的平均MAE（件）</th>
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
<p>组合预测的思路参见 <a href="https://otexts.com/fpp3/combinations.html">Forecasting: Principles and Practice，第13.4节</a>。本次权重按MAE选择，搜索与精确解见<a href="../assets/blog/m5-demand-planning/reports/blend-weight-refinement-20261212/weight_comparison.csv">权重比较表</a>。不同历史窗口长度在七个共同预测日期上的逐项结果见<a href="../assets/blog/m5-demand-planning/reports/application-portfolio-20261215/weight-history.csv">窗口敏感度数据</a>。<a href="../assets/blog/m5-demand-planning/reports/application-portfolio-20261215/stock-by-volume.csv">分组备货明细</a>、<a href="../assets/blog/m5-demand-planning/reports/revised-study-20261212/model_by_date.csv">预测误差表</a>、<a href="../assets/blog/m5-demand-planning/reports/revised-study-20261212/planning_summary.csv">库存汇总表</a>和<a href="../assets/blog/m5-demand-planning/reports/revised-study-20261212/forward_calibration.csv">误差校准对照</a>可用于复算正文结果。</p>
</div>

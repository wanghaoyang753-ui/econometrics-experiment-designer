const form = document.querySelector("#designForm");
const result = document.querySelector("#result");
const emptyState = document.querySelector("#emptyState");
const resetBtn = document.querySelector("#resetBtn");
const copyBtn = document.querySelector("#copyBtn");
const downloadBtn = document.querySelector("#downloadBtn");

let latestMarkdown = "";

const labels = {
  sampleType: {
    panel: "面板数据",
    cross: "截面数据",
    timeseries: "时间序列",
    experiment: "实验 / 随机试验",
    repeated: "重复截面"
  },
  outcomeType: {
    continuous: "连续变量",
    binary: "二元变量",
    count: "计数变量",
    ordered: "有序分类",
    share: "比例 / 份额"
  },
  designType: {
    observational: "观察性研究",
    policy: "政策评估",
    mechanism: "机制检验",
    heterogeneity: "异质性分析",
    prediction: "预测 / 解释并重"
  },
  identification: {
    unknown: "尚不确定",
    did: "处理组-对照组 + 政策前后",
    iv: "可用工具变量",
    rdd: "存在明确阈值",
    psm: "可观测特征较完整",
    random: "随机分配"
  },
  econometricIssue: {
    unclear: "尚不确定",
    endogeneity: "内生性 / 反向因果",
    selection: "样本选择偏误",
    censored: "截断 / 受限因变量",
    "panel-choice": "面板模型选择",
    clustered: "组内相关 / 聚类样本",
    power: "实验功效 / 样本量"
  },
  estimand: {
    ate: "平均处理效应 ATE",
    att: "处理组平均处理效应 ATT",
    late: "局部平均处理效应 LATE",
    association: "条件相关关系",
    prediction: "预测准确性"
  }
};

function getValue(id) {
  return document.querySelector(`#${id}`).value.trim();
}

function getSelect(id) {
  const value = getValue(id);
  return { value, label: labels[id][value] };
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function li(items) {
  return items.map(item => `<li>${escapeHtml(item)}</li>`).join("");
}

function mdList(items) {
  return items.map(item => `- ${item}`).join("\n");
}

function inferModel(input) {
  const { sampleType, outcomeType, identification, designType, econometricIssue, estimand } = input;
  const models = [];

  if (identification.value === "did" || (designType.value === "policy" && sampleType.value !== "timeseries")) {
    models.push({
      name: "双重差分 DID / 多期 DID",
      reason: "适合处理政策冲击、试点推广或准自然实验，能够比较处理组与对照组在政策前后的变化差异。",
      formula: "Y_it = α + β Treat_i × Post_t + γX_it + μ_i + λ_t + ε_it"
    });
  }

  if (identification.value === "iv") {
    models.push({
      name: "工具变量法 2SLS",
      reason: "适合核心解释变量可能与遗漏变量、反向因果或测量误差相关，且存在满足相关性与外生性的工具变量。",
      formula: "第一阶段：D_it = πZ_it + γX_it + μ_i + λ_t + ν_it；第二阶段：Y_it = βD_hat_it + γX_it + μ_i + λ_t + ε_it"
    });
  }

  if (econometricIssue.value === "endogeneity" && identification.value !== "iv") {
    models.push({
      name: "内生性诊断 + IV 候选方案",
      reason: "课程中强调遗漏变量、同时性和测量误差会导致 OLS 不一致；若能找到只影响处理变量、不直接影响结果变量的工具变量，应转向 IV/2SLS。",
      formula: "先检验：Cov(D_i, ε_i) ≠ 0 的理论风险；再估计：D_i = πZ_i + γX_i + ν_i，Y_i = βD_hat_i + γX_i + ε_i"
    });
  }

  if (identification.value === "rdd") {
    models.push({
      name: "断点回归 RDD",
      reason: "适合处理规则由明确阈值决定的制度场景，重点估计阈值附近样本的局部平均处理效应。",
      formula: "Y_i = α + τD_i + f(R_i - c) + γX_i + ε_i"
    });
  }

  if (identification.value === "random" || sampleType.value === "experiment") {
    models.push({
      name: "随机实验均值差 / ANCOVA",
      reason: "适合随机分配处理的实验数据，可直接估计处理效应，并用基线变量提高精度。",
      formula: "Y_i,end = α + τTreatment_i + ρY_i,base + γX_i + ε_i"
    });
  }

  if (identification.value === "psm") {
    models.push({
      name: "倾向得分匹配 PSM + 回归调整",
      reason: "适合处理组与对照组可在可观测特征上匹配的观察性研究，可降低样本选择偏差。",
      formula: "P(Treat_i=1|X_i)=Λ(X_i)；在匹配样本中估计 Y_i = α + βTreat_i + γX_i + ε_i"
    });
  }

  if (econometricIssue.value === "selection") {
    models.push({
      name: "Heckman 两阶段选择模型",
      reason: "适合样本是否被观察到并非随机的情形，例如只观察到就业者工资、发生贸易的国家对或参与项目者结果。",
      formula: "选择方程：S_i* = Z_iδ + u_i；结果方程：Y_i = X_iβ + ρσλ_i + ε_i"
    });
    models.push({
      name: "内生转换回归 ESR",
      reason: "适合处理组与对照组不仅选择进入状态不同，而且结果方程本身也可能不同的非实验研究。",
      formula: "Regime 1: Y_1i = X_1iβ_1 + ε_1i；Regime 0: Y_0i = X_0iβ_0 + ε_0i；Selection: T_i* = Z_iγ + u_i"
    });
  }

  if (econometricIssue.value === "censored") {
    models.push({
      name: "Tobit / 截断回归",
      reason: "适合因变量被上限或下限限制的情况，例如支出、工时、消费额在零点堆积或被截断。",
      formula: "Y_i* = X_iβ + ε_i；Y_i = max(0, Y_i*)"
    });
  }

  if (econometricIssue.value === "panel-choice" && sampleType.value === "panel") {
    models.push({
      name: "Pooled OLS vs FE vs RE 面板模型选择",
      reason: "课程要求先比较混合回归、固定效应和随机效应；用 Chow/F 检验、Breusch-Pagan LM 和 Hausman 检验决定模型。",
      formula: "FE: Y_it = βX_it + μ_i + ε_it；RE: Y_it = βX_it + a_i + ε_it, a_i ⟂ X_it"
    });
  }

  if (econometricIssue.value === "power" || sampleType.value === "experiment") {
    models.push({
      name: "Power Estimation / 样本量设计",
      reason: "适合随机实验或政策试点前的设计阶段，用预期效应、显著性水平、功效和组内相关决定所需样本量。",
      formula: "所需样本量取决于 α、1-β、最小可检测效应 MDE、结果变量方差和聚类设计效应"
    });
  }

  if (sampleType.value === "panel" && models.length === 0) {
    models.push({
      name: "双向固定效应模型",
      reason: "适合面板数据的基准估计，可控制不随时间变化的个体差异和共同时间冲击。",
      formula: "Y_it = α + βD_it + γX_it + μ_i + λ_t + ε_it"
    });
  }

  if (sampleType.value === "cross" && models.length === 0) {
    models.push({
      name: "多元回归 / 条件均值模型",
      reason: "适合截面样本的基准相关性检验，重点依赖控制变量、匹配或工具变量增强识别可信度。",
      formula: "Y_i = α + βD_i + γX_i + ε_i"
    });
  }

  if (sampleType.value === "repeated" && models.length === 0) {
    models.push({
      name: "重复截面 DID / 分组时间固定效应",
      reason: "适合不同年份抽取不同个体、但可以定义处理组和政策时点的样本。",
      formula: "Y_igt = α + βTreat_g × Post_t + γX_igt + δ_g + λ_t + ε_igt"
    });
  }

  if (sampleType.value === "timeseries") {
    models.push({
      name: "时间序列回归 / ARDL / VAR",
      reason: "适合宏观或单对象长期序列，需先处理平稳性、趋势项、滞后结构和共同冲击。",
      formula: "Y_t = α + βD_t + Σρ_kY_t-k + Σθ_kD_t-k + γX_t + ε_t"
    });
  }

  if (outcomeType.value === "binary") {
    models.push({
      name: "Logit / Probit / 线性概率模型 LPM",
      reason: "因变量为二元选择时，Logit/Probit适合概率解释；LPM便于加入高维固定效应和解释边际效应。",
      formula: "Pr(Y_i=1)=Λ(α + βD_i + γX_i)"
    });
  }

  if (estimand.value === "late") {
    models.push({
      name: "LATE 框架",
      reason: "当工具变量或阈值只改变部分个体的处理状态时，估计对象通常是服从者的局部平均处理效应，而不是总体 ATE。",
      formula: "LATE = E[Y(1)-Y(0) | Complier]"
    });
  }

  if (outcomeType.value === "count") {
    models.push({
      name: "Poisson / 负二项回归",
      reason: "因变量为次数、数量或事件发生数时，应处理非负整数分布和过度离散问题。",
      formula: "E(Y_i|X_i)=exp(α + βD_i + γX_i)"
    });
  }

  if (outcomeType.value === "ordered") {
    models.push({
      name: "Ordered Logit / Ordered Probit",
      reason: "因变量为满意度、等级评价等有序分类时，应保留等级顺序信息。",
      formula: "Y_i* = α + βD_i + γX_i + ε_i"
    });
  }

  if (outcomeType.value === "share") {
    models.push({
      name: "Fractional Logit / Beta 回归",
      reason: "因变量为 0 到 1 之间的比例时，可避免线性模型预测值越界。",
      formula: "E(Y_i|X_i)=G(α + βD_i + γX_i)"
    });
  }

  return models;
}

function buildHypotheses(input) {
  const d = input.treatment || "核心解释变量";
  const y = input.outcome || "被解释变量";
  const hypotheses = [
    `H1：${d} 会显著影响 ${y}，方向由理论机制决定并在基准回归中检验。`,
    `H2：在加入控制变量、固定效应和聚类稳健标准误后，${d} 对 ${y} 的估计结果仍保持统计与经济意义。`
  ];

  if (input.designType.value === "mechanism") {
    hypotheses.push(`H3：${d} 通过中介渠道影响 ${y}，可用机制变量的分步回归或结构化路径检验验证。`);
  }

  if (input.designType.value === "heterogeneity") {
    hypotheses.push(`H3：${d} 对 ${y} 的影响在不同地区、群体、行业或初始条件下存在异质性。`);
  }

  if (input.designType.value === "policy" || input.identification.value === "did") {
    hypotheses.push("H3：若政策冲击具有因果解释，处理组与对照组在政策前应满足平行趋势。");
  }

  return hypotheses;
}

function buildSteps(input, models) {
  const steps = [
    "明确理论链条：说明核心解释变量为何会影响因变量，并区分直接效应、机制效应和异质性效应。",
    "清洗样本：统一时间、地区或个体标识，处理缺失值、异常值、重复观测和变量口径变化。",
    "构造变量：定义因变量、核心解释变量、控制变量、机制变量和分组变量，给出计算公式与数据来源。",
    `先做描述性统计：报告样本量、均值、标准差、分位数，并比较关键变量在不同组别或时期的差异。`,
    `估计基准模型：优先使用“${models[0].name}”，逐步加入控制变量和固定效应，观察系数稳定性。`,
    "设置标准误：面板或地区政策研究通常按个体、地区或政策实施层级聚类；截面样本至少报告稳健标准误。",
    "解释系数：同时报告统计显著性、经济显著性和量级含义，避免只讨论星号。"
  ];

  if (input.identification.value === "did" || input.designType.value === "policy") {
    steps.push("做事件研究：绘制政策前后的动态效应，重点检查政策前系数是否接近 0。");
    steps.push("处理多期 DID 风险：若政策分批实施，考虑 Callaway-Sant'Anna、Sun-Abraham 或堆叠 DID。");
  }

  if (input.identification.value === "iv") {
    steps.push("验证工具变量：报告第一阶段 F 值、相关性证据，并用制度背景论证排除限制。");
  }

  if (input.identification.value === "rdd") {
    steps.push("验证断点设计：检查阈值附近协变量连续性、操纵检验、带宽敏感性和多项式阶数选择。");
  }

  if (input.econometricIssue.value === "selection") {
    steps.push("建立选择方程：说明样本进入机制，选择至少一个影响进入样本但不直接影响结果的排除变量。");
    steps.push("报告选择修正项：在 Heckman 模型中解释 inverse Mills ratio 是否显著，并比较修正前后的核心系数。");
  }

  if (input.econometricIssue.value === "panel-choice" && input.sampleType.value === "panel") {
    steps.push("先估计 Pooled OLS、FE 和 RE，再用 F/Chow、Breusch-Pagan LM 和 Hausman 检验决定基准模型。");
  }

  if (input.econometricIssue.value === "power" || input.sampleType.value === "experiment") {
    steps.push("在正式估计前做功效分析：设定显著性水平、目标功效、最小可检测效应、组内相关和预期失访率。");
  }

  return steps;
}

function buildAssumptions(input) {
  const assumptions = [
    "OLS 基础假设：线性参数、随机抽样、无完全共线性、零条件均值；若只做推断，还要处理异方差和误差相关。",
    "因果解释必须先说明反事实：没有处理时处理组会如何变化，不能只依赖回归显著性。",
    "控制变量应来自理论和识别逻辑，避免把处理后的变量当作普通控制变量。"
  ];

  if (input.sampleType.value === "panel") {
    assumptions.push("固定效应依赖 within variation；时间不变变量的系数不能在个体固定效应模型中直接估计。");
    assumptions.push("随机效应要求不可观测个体效应与解释变量不相关；该假设通常需要 Hausman 检验和理论支持。");
  }

  if (input.identification.value === "did" || input.designType.value === "policy") {
    assumptions.push("DID 的核心假设是平行趋势，且政策实施不能由政策前结果趋势内生决定。");
  }

  if (input.identification.value === "iv" || input.econometricIssue.value === "endogeneity") {
    assumptions.push("IV 需要相关性、排除限制和单调性；弱工具变量会让 2SLS 估计偏误和置信区间失真。");
  }

  if (input.identification.value === "psm") {
    assumptions.push("PSM 依赖可观测选择假设和共同支撑；匹配后必须检查协变量平衡。");
  }

  if (input.identification.value === "rdd") {
    assumptions.push("RDD 依赖阈值附近个体无法精确操纵运行变量，并要求潜在结果在阈值处连续。");
  }

  if (input.econometricIssue.value === "selection") {
    assumptions.push("Heckman/ESR 依赖选择方程设定和排除变量质量；没有可信排除变量时识别主要来自分布假设。");
  }

  return assumptions;
}

function buildDiagnostics(input) {
  const diagnostics = [
    "报告相关性矩阵和方差膨胀因子 VIF，检查多重共线性。",
    "检查异方差和误差相关；根据数据层级选择稳健或聚类稳健标准误。",
    "检查异常值和高杠杆点，说明是否缩尾或剔除。"
  ];

  if (input.sampleType.value === "panel") {
    diagnostics.push("面板模型前：做 Pooled vs FE 的 F/Chow 检验、Pooled vs RE 的 Breusch-Pagan LM 检验、RE vs FE 的 Hausman 检验。");
    diagnostics.push("面板模型后：报告组内 R2、个体效应占比 rho，并检查序列相关和截面相关。");
  }

  if (input.outcomeType.value === "binary") {
    diagnostics.push("二元因变量：报告边际效应、预测概率和分类表现，不直接把 Logit/Probit 系数当概率变化解释。");
  }

  if (input.outcomeType.value === "count") {
    diagnostics.push("计数因变量：比较 Poisson 与负二项，检查过度离散和过多零值。");
  }

  if (input.econometricIssue.value === "censored") {
    diagnostics.push("受限因变量：区分 censoring 与 truncation；若零值是真实选择结果，不应机械套用 Tobit。");
  }

  if (input.identification.value === "iv" || input.econometricIssue.value === "endogeneity") {
    diagnostics.push("IV：报告第一阶段 F 值、弱工具变量诊断、过度识别检验，并单独论证排除限制。");
  }

  if (input.identification.value === "psm") {
    diagnostics.push("PSM：报告匹配前后标准化差异、共同支撑图，并比较最近邻、半径和核匹配结果。");
  }

  if (input.econometricIssue.value === "power" || input.sampleType.value === "experiment") {
    diagnostics.push("Power estimation：明确 alpha、power、MDE、方差、组内相关 ICC、聚类数量和失访率。");
  }

  return diagnostics;
}

function buildRobustness(input) {
  const checks = [
    "替换因变量或核心解释变量口径。",
    "改变控制变量集合和固定效应层级。",
    "对连续变量进行缩尾、取对数或标准化后重新估计。",
    "剔除特殊年份、特殊地区或极端样本。",
    "使用不同聚类层级或 bootstrap 标准误。"
  ];

  if (input.sampleType.value === "panel") {
    checks.push("加入个体线性趋势或地区时间趋势。");
  }

  if (input.designType.value === "policy" || input.identification.value === "did") {
    checks.push("安慰剂检验：伪政策时间、伪处理组或随机置换处理状态。");
    checks.push("平行趋势检验与动态效应图。");
  }

  if (input.outcomeType.value !== "continuous") {
    checks.push("用线性模型和非线性模型相互验证结论方向。");
  }

  if (input.econometricIssue.value === "selection") {
    checks.push("比较未修正 OLS、Heckman 两阶段和替代选择方程设定。");
    checks.push("替换排除变量或改变样本进入规则，检查选择修正结果是否稳定。");
  }

  if (input.identification.value === "psm") {
    checks.push("更换匹配算法，并限制在共同支撑样本内重新估计。");
  }

  if (input.identification.value === "iv" || input.econometricIssue.value === "endogeneity") {
    checks.push("使用替代工具变量、弱工具变量稳健推断或缩小样本验证 IV 结果。");
  }

  return checks;
}

function buildRisks(input) {
  const risks = [];

  if (input.identification.value === "unknown") {
    risks.push("当前识别基础尚不明确，结论更接近相关性；需要进一步寻找政策冲击、工具变量、阈值规则或更强的控制策略。");
  }

  if (input.sampleType.value === "cross") {
    risks.push("截面数据难以控制不可观测个体差异，必须重点讨论遗漏变量和反向因果。");
  }

  if (input.designType.value === "mechanism") {
    risks.push("机制检验通常不是严格因果分解，写作中应避免把中介回归直接表述为已完全证明传导路径。");
  }

  if (input.outcomeType.value === "binary" || input.outcomeType.value === "share") {
    risks.push("非线性模型中的系数不能直接当作概率变化解释，应报告边际效应或预测概率变化。");
  }

  if (input.econometricIssue.value === "endogeneity" && input.identification.value !== "iv") {
    risks.push("你已标记内生性问题，但尚未给出明确识别来源；仅加入更多控制变量通常不能解决反向因果或遗漏变量偏误。");
  }

  if (input.econometricIssue.value === "selection") {
    risks.push("选择模型对排除变量和分布假设敏感；如果选择方程没有可信的外生变量，结果需要更谨慎表述。");
  }

  if (input.econometricIssue.value === "power") {
    risks.push("若样本量或聚类数量不足，非显著结果可能只是功效不足，而不是不存在经济效应。");
  }

  if (risks.length === 0) {
    risks.push("主要风险在于样本选择、变量测量误差和识别假设是否足够可信。");
  }

  return risks;
}

function buildWritingOutline(input) {
  const d = input.treatment || "核心解释变量";
  const y = input.outcome || "被解释变量";
  return [
    `研究设计：说明为什么选择 ${d} 解释 ${y}，以及识别策略如何对应研究问题。`,
    "数据与变量：报告样本来源、筛选规则、变量定义、描述性统计和相关性矩阵。",
    "基准结果：从最简模型到完整模型逐列展示，解释核心系数的经济含义。",
    "模型选择与诊断：按课程逻辑报告 OLS 假设、FE/RE 选择、标准误处理和内生性诊断。",
    "识别检验：围绕平行趋势、工具变量有效性、断点连续性、匹配平衡性或选择修正项展开。",
    "机制与异质性：只有在理论上有清晰路径时展开，避免机械堆砌分组回归。",
    "稳健性检验：按变量替换、样本调整、模型替代和标准误处理组织。"
  ];
}

function collectInput() {
  return {
    question: getValue("question"),
    treatment: getValue("treatment"),
    outcome: getValue("outcome"),
    sample: getValue("sample"),
    controls: getValue("controls"),
    sampleType: getSelect("sampleType"),
    outcomeType: getSelect("outcomeType"),
    designType: getSelect("designType"),
    identification: getSelect("identification"),
    econometricIssue: getSelect("econometricIssue"),
    estimand: getSelect("estimand")
  };
}

function buildPlan(input) {
  const models = inferModel(input);
  const hypotheses = buildHypotheses(input);
  const steps = buildSteps(input, models);
  const assumptions = buildAssumptions(input);
  const diagnostics = buildDiagnostics(input);
  const robustness = buildRobustness(input);
  const risks = buildRisks(input);
  const outline = buildWritingOutline(input);

  return { models, hypotheses, steps, assumptions, diagnostics, robustness, risks, outline };
}

function renderPlan(input, plan) {
  const modelCards = plan.models.map(model => `
    <div class="model-card">
      <strong>${escapeHtml(model.name)}</strong>
      <p>${escapeHtml(model.reason)}</p>
      <div class="formula">${escapeHtml(model.formula)}</div>
    </div>
  `).join("");

  result.innerHTML = `
    <section>
      <h3>一、研究设定摘要</h3>
      <ul>
        ${li([
          `研究问题：${input.question || "未填写，建议先用一句话明确 X 是否影响 Y。 "}`,
          `核心解释变量 / 政策冲击：${input.treatment || "未填写"}`,
          `被解释变量：${input.outcome || "未填写"}`,
          `样本：${input.sample || input.sampleType.label}`,
          `设计类型：${input.designType.label}；识别基础：${input.identification.label}`,
          `核心计量问题：${input.econometricIssue.label}；估计目标：${input.estimand.label}`,
          `控制变量与限制：${input.controls || "未填写"}`
        ])}
      </ul>
    </section>

    <section>
      <h3>二、可检验假设</h3>
      <ul>${li(plan.hypotheses)}</ul>
    </section>

    <section>
      <h3>三、优先模型与备选模型</h3>
      ${modelCards}
    </section>

    <section>
      <h3>四、操作步骤</h3>
      <ol>${li(plan.steps)}</ol>
    </section>

    <section>
      <h3>五、识别假设与适用边界</h3>
      <ul>${li(plan.assumptions)}</ul>
    </section>

    <section>
      <h3>六、诊断检验</h3>
      <ul>${li(plan.diagnostics)}</ul>
    </section>

    <section>
      <h3>七、稳健性检验</h3>
      <ul>${li(plan.robustness)}</ul>
    </section>

    <section>
      <h3>八、论文写作结构</h3>
      <ul>${li(plan.outline)}</ul>
    </section>

    <section>
      <h3>九、风险提示</h3>
      <ul>${plan.risks.map(item => `<li><span class="risk">${escapeHtml(item)}</span></li>`).join("")}</ul>
    </section>
  `;
}

function toMarkdown(input, plan) {
  const modelText = plan.models.map(model => [
    `### ${model.name}`,
    model.reason,
    "",
    `\`${model.formula}\``
  ].join("\n")).join("\n\n");

  return [
    "# 计量实验方案",
    "",
    "## 一、研究设定摘要",
    mdList([
      `研究问题：${input.question || "未填写"}`,
      `核心解释变量 / 政策冲击：${input.treatment || "未填写"}`,
      `被解释变量：${input.outcome || "未填写"}`,
      `样本：${input.sample || input.sampleType.label}`,
      `设计类型：${input.designType.label}`,
      `识别基础：${input.identification.label}`,
      `核心计量问题：${input.econometricIssue.label}`,
      `估计目标：${input.estimand.label}`,
      `控制变量与限制：${input.controls || "未填写"}`
    ]),
    "",
    "## 二、可检验假设",
    mdList(plan.hypotheses),
    "",
    "## 三、优先模型与备选模型",
    modelText,
    "",
    "## 四、操作步骤",
    plan.steps.map((item, index) => `${index + 1}. ${item}`).join("\n"),
    "",
    "## 五、识别假设与适用边界",
    mdList(plan.assumptions),
    "",
    "## 六、诊断检验",
    mdList(plan.diagnostics),
    "",
    "## 七、稳健性检验",
    mdList(plan.robustness),
    "",
    "## 八、论文写作结构",
    mdList(plan.outline),
    "",
    "## 九、风险提示",
    mdList(plan.risks)
  ].join("\n");
}

function generate(event) {
  event.preventDefault();
  const input = collectInput();
  const plan = buildPlan(input);
  latestMarkdown = toMarkdown(input, plan);
  renderPlan(input, plan);
  emptyState.classList.add("hidden");
  result.classList.remove("hidden");
}

function resetForm() {
  form.reset();
  latestMarkdown = "";
  result.innerHTML = "";
  result.classList.add("hidden");
  emptyState.classList.remove("hidden");
}

async function copyResult() {
  if (!latestMarkdown) return;
  await navigator.clipboard.writeText(latestMarkdown);
  copyBtn.textContent = "✓";
  setTimeout(() => {
    copyBtn.textContent = "⧉";
  }, 1100);
}

function downloadMarkdown() {
  if (!latestMarkdown) return;
  const blob = new Blob([latestMarkdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "计量实验方案.md";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

form.addEventListener("submit", generate);
resetBtn.addEventListener("click", resetForm);
copyBtn.addEventListener("click", copyResult);
downloadBtn.addEventListener("click", downloadMarkdown);

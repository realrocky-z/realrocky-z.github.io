// ============================================
// 个人主页配置文件 —— 只改这个文件即可
// ============================================

var CONFIG = {

    // ---- 基本信息 ----
    name: "Ruihong Zhong",
    bio: "Student at Beijing Normal University, majoring in applied statistics. Interested in statistics, data science, deep learning and new technologies. Passionate about learning and sharing knowledge. Hobbies include reading, music, anime, and exploring new technologies. Research Fields: Bayesian Computation, MCMC",

    // ---- 头像（放到 assets/ 文件夹） ----
    avatar: "assets/avatar.png",

    // ---- 经历（按时间倒序） ----
    experience: [
        { year: "Prospective", desc: "Master's student in Statistics, School of Data Science and Engineering, Beijing Normal University"},
        { year: "2023 — Now", desc: "Department of Statistics, Beijing Normal University" },
        { year: "2020 — 2023", desc: "Shenzhen Middle School" }
    ],

    // ---- 社交链接 ----
    links: [
        { type: "github",    href: "https://github.com/realrocky-z",  label: "GitHub" },
        { type: "email",     href: "realrocky0103@outlook.com", label: "Email" },
        { type: "phone",     href: "tel:+86xxxxxxxxxxx",  label: "+86 xxx-xxxx-xxxx" }
    ],

    // ---- Learning 页面：笔记 ----
    notes: [
        {
            title: "Deep Learning Course Notes",
            desc:  "Lecture notes covering neural networks(including DNNs, CNNs, Residual Networks etc.), Optimization techniques in DL, Transformers and generative models(GANs, VAEs, Diffusion Models).",
            tags:  ["Deep Learning", "AI"],
            file:  "files/dl_final.pdf",
            image: "assets/dl.png"
        },
        {
            title: "Research Report on Simplex Method",
            desc:  "Convex Optimization Course Report",
            tags:  ["Convex Optimization", "Computational Mathematics"],
            file:  "files/Research Report on the Simplex Method(20241207 by Rocky).pdf",
            image: "assets/simplex.png"
        },
        {
            title: "Bayesian Statistics Course Notes",
            desc:  "Lecture notes covering Bayesian inference, prior and posterior distributions, conjugate priors, parameter estimation & hypothesis testing, Bayesian model selection and basic Bayesian computation methods.",
            tags:  ["Bayesian Statistics"],
            file:  "files/bayes_stat_course_note_by_rocky.pdf",
            image: "assets/bayesian.png"
        },
        {
            title: "Linear Regression and Causal Inference Notes",
            desc:  "Lecture notes covering simple and multiple linear regression, finite- and large-sample settings, parameter estimation, hypothesis testing, prediction, and model evaluation. They introduce causal inference methods such as propensity score matching and regression discontinuity, and prepare students for residual diagnostics, variable selection, generalized linear models, and panel-data analysis in business and economic statistics.",
            tags:  ["Econometrics", "Linear Regression", "Causal Inference"],
            file:  "files/linear_regression_and_causal_inference.pdf",
            image: "assets/doc-placeholder.svg"
        }
    ],

    // ---- Learning 页面：辅导 ----
    tutoring: [
        {
            title: "Statistical Learning — Final Review",
            desc:  "Review slides and practice problems for the Statistical Learning. ",
            tags:  ["2025 Fall"],
            file:  "files/review session1.pdf",
            image: "assets/review session1.png"
        },
        {
            title: "Statistical Computing — Final Review",
            desc:  "Review slides and practice problems for the Statistical Computing.",
            tags:  ["2026 Spring"],
            file:  "files/review session2.pdf",
            image: "assets/review session2.png"
        }
    ],

    // ---- Work 页面 ----
    work: [
        // 国潮项目已于 2026-11-14 下线，待叙述重写后再上线
        // {
        //     title: "Guochao IP Merchandise Segmentation",
        //     desc:  "National market research competition. Stratified sampling across three Guangzhou districts, four cleaning rules, then K-means segmentation and SEM on six perceived-value dimensions. 451 distributed, 447 returned, 429 valid.",
        //     tags:  ["Sampling", "K-means", "SEM"],
        //     image: "assets/work-guochao.png",
        //     link:  "files/work/guochao-onepager.pdf"
        // },
        {
            title: "Brief2BI",
            desc: "Turn a business question into reviewable SQL, interactive charts and an evidence-backed report. Connect a local project to your agent via MCP.",
            tags: ["Agent", "SQL", "ECharts", "Python", "MCP"],
            image: "assets/work-quagent-logo.svg",
            pdf: "files/work/quagent-onepage.pdf?v=241",
            lab: "https://realrocky-z.github.io/brief2bi/work/quagent/",
            github: "https://github.com/realrocky-z/brief2bi",
            link: "https://realrocky-z.github.io/brief2bi/brief2bi.zip"
        }
        // Subsidy Abuse Analysis — Method Demo 已撤下展示入口，保留原文件。
    ],

    // ---- Blog 页面 ----
    // 文章放在 blog/*.md（YAML 头部），构建时自动生成文章页和列表。

};

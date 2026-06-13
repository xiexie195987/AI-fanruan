const app = document.querySelector("#app");
const savedState = (()=>{ try{return JSON.parse(localStorage.getItem("zhirong-demo-state")||"{}")}catch{return {}} })();
const state = { role: "admin", page: "dashboard", tab: "", loggedIn: false, drawer: null, returnTo: null, evidenceAgent: "教学诊断员", evidenceContext: "", selectedCourse:"分析化学", courseQuery:"", courseStatus:"全部课程", confirmed:savedState.confirmed||{}, processed:savedState.processed||{}, repaired:!!savedState.repaired, repairedIssues:savedState.repairedIssues||{}, studentSynced:!!savedState.studentSynced, permissionRequests:savedState.permissionRequests||0, createdTasks:(savedState.createdTasks||[]).map(x=>({...x,role:x.role||"teacher",course:x.course||"分析化学"})), createdTickets:(savedState.createdTickets||[]).map(x=>({...x,visibleRoles:x.visibleRoles||[x.role||"admin"]})), activityLog:savedState.activityLog||[], pendingTickets:savedState.pendingTickets||0, connectedPlatforms:(savedState.connectedPlatforms||[]).map(x=>typeof x==="string"?{name:x,role:"admin"}:{...x,course:x.course||(x.role==="teacher"?"分析化学":"")}) };
if(state.repaired&&!Object.keys(state.repairedIssues).length) state.repairedIssues["external-account"]=true;
function persistState(){ localStorage.setItem("zhirong-demo-state",JSON.stringify({confirmed:state.confirmed,processed:state.processed,repaired:state.repaired,repairedIssues:state.repairedIssues,studentSynced:state.studentSynced,permissionRequests:state.permissionRequests,createdTasks:state.createdTasks,createdTickets:state.createdTickets,activityLog:state.activityLog,pendingTickets:state.pendingTickets,connectedPlatforms:state.connectedPlatforms})); }
function logAction(action,target,result="已完成"){ state.activityLog.unshift({time:new Date().toLocaleString(),role:roles[state.role].label,user:roles[state.role].user,action,target,result});state.activityLog=state.activityLog.slice(0,30);persistState(); }
function downloadText(filename,text,type="text/plain;charset=utf-8"){ const blob=new Blob(["\ufeff",text],{type});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),500); }
function csv(rows){ return rows.map(row=>row.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(",")).join("\r\n"); }
function h(value){ return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch])); }
function refId(prefix){ const d=new Date(),stamp=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("");return `${prefix}-${stamp}-${String(Math.floor(Math.random()*900)+100)}`; }
const qualityIssues = {
  "student-id":{title:"学生学号缺失",detail:"23 条记录 · 3 个教学班",fixed:"23 条学号记录已完成二次匹配",finding:"雨课堂记录缺少学号，但姓名与教务系统记录一致。",suggestion:"使用手机号与统一身份认证账号进行二次匹配，并人工复核冲突记录。"},
  "external-account":{title:"外部账号未绑定",detail:"14 名学生 · 雨课堂",fixed:"账号绑定记录已重新同步",finding:"14 名学生尚未绑定雨课堂外部账号。",suggestion:"发送账号绑定提醒，完成后重新同步测验记录。"},
  "course-code":{title:"课程编码不一致",detail:"8 门课程",fixed:"8 门课程编码映射已更新",finding:"外部平台课程编码与教务系统课程编码不一致。",suggestion:"按课程名称、教师与教学班复核映射关系后更新编码。"},
  "class-count":{title:"教学班人数差异",detail:"5 个教学班",fixed:"5 个教学班名单已重新校验",finding:"外部平台名单与教务系统教学班人数存在差异。",suggestion:"以教务系统名单为基准，复核退选、转班和外部账号绑定记录。"}
};
function issueFixed(key){ return !!state.repairedIssues[key]; }
function rainFixed(){ return state.repaired || issueFixed("external-account"); }
function platformView(platform){
  if(platform.name!=="雨课堂"||!rainFixed()) return platform;
  return {...platform,status:"正常",tone:"",sync:`今天 ${updateTime()}`,rate:"99.8%"};
}
function platformAt(index,name=""){ const base=platforms[index]||{name:name||"已关联平台",type:"自定义接入",status:"正常",tone:"",sync:`今天 ${updateTime()}`,data:"首次同步完成",rate:"100%"};return platformView(base); }
function unresolvedPlatformCount(){ return rainFixed()?0:1; }
function syncSuccessRate(){ return rainFixed()?"99.8%":"98.6%"; }
function abnormalCourseCount(){ return rainFixed()?22:23; }
function roleTickets(){ return state.createdTickets.filter(x=>x.visibleRoles.includes(state.role)); }
function roleConnectedPlatforms(){ return state.connectedPlatforms.filter(x=>x.role===state.role&&(state.role!=="teacher"||x.course===state.selectedCourse)); }
function courseTasks(){ return state.createdTasks.filter(x=>x.role===state.role&&(state.role!=="teacher"||x.course===state.selectedCourse)); }
function activeCourse(){ return courses.find(c=>c.name===state.selectedCourse)||courses[0]; }
function courseView(course){ return course.name==="分析化学"&&rainFixed()?{...course,status:"运行正常",health:90}:course; }
function courseName(){ return state.role==="admin"?"分析化学":activeCourse().name; }
function adaptCourseEvidence(ev){
  if(state.role==="admin"||courseName()==="分析化学") return ev;
  const replace=value=>typeof value==="string"?value.replaceAll("分析化学",courseName()):value;
  return {...ev,object:replace(ev.object),process:replace(ev.process),finding:replace(ev.finding),suggestion:replace(ev.suggestion),sources:ev.sources.map(x=>x.map(replace))};
}

const roles = {
  admin: {
    label: "教务端", user: "陈老师", subtitle: "西安交通大学 · 2025-2026学年第二学期",
    nav: [["dashboard","教务驾驶舱"],["platforms","平台与数据"],["teaching","教学运行"],["quality","质量监测"],["users","用户与权限"],["agents","AI运行中心"],["tickets","诊断与工单"]]
  },
  teacher: {
    label: "教师端", user: "王老师", subtitle: "西安交通大学 · 分析化学课程组 · 第6教学周",
    nav: [["dashboard","教师工作台"],["courses","我的课程"],["agents","AI教学团队"],["tickets","待办中心"]]
  },
  student: {
    label: "学生端", user: "李明", subtitle: "应用化学 · 化学2301班 · 第6教学周",
    nav: [["dashboard","学习工作台"],["courses","我的课程"],["tasks","任务中心"],["learning","学习报告"],["agents","AI学习团队"],["tickets","消息通知"]]
  }
};

const platforms = [
  {name:"教务系统", type:"校内系统", status:"正常", tone:"", sync:"今天 10:31", data:"18,632 名用户", rate:"99.9%"},
  {name:"中国大学MOOC", type:"在线课程平台", status:"正常", tone:"", sync:"今天 10:28", data:"286 门课程", rate:"99.2%"},
  {name:"雨课堂", type:"课堂教学工具", status:"部分异常", tone:"warn", sync:"今天 10:28", data:"28,642 条", rate:"94.2%"},
  {name:"实验教学平台", type:"实验教学平台", status:"正常", tone:"", sync:"今天 10:18", data:"186 个实验", rate:"98.8%"},
  {name:"统一身份认证", type:"身份认证", status:"正常", tone:"", sync:"实时", data:"20,104 个账号", rate:"99.9%"},
  {name:"学习通", type:"在线课程平台", status:"授权即将到期", tone:"warn", sync:"昨天 23:00", data:"72 门课程", rate:"97.4%"}
];
const courses = [
  {name:"分析化学", teacher:"王老师", classes:"化学2301、化学2302", students:86, week:"第6周", health:82, risk:12, status:"课堂互动数据延迟"},
  {name:"仪器分析", teacher:"王老师", classes:"化学2303", students:52, week:"第8周", health:94, risk:3, status:"运行正常"},
  {name:"无机化学", teacher:"李老师", classes:"化学2401、化学2402", students:64, week:"第4周", health:76, risk:9, status:"实验平台未连接"}
];
const adminCourses = [
  ...courses,
  {name:"大学物理",teacher:"张老师",classes:"物理2401、物理2402",students:112,week:"第7周",health:91,risk:4,status:"运行正常"},
  {name:"高等数学",teacher:"赵老师",classes:"工科2401-2404",students:196,week:"第8周",health:88,risk:8,status:"运行正常"},
  {name:"工程制图",teacher:"刘老师",classes:"机械2401、机械2402",students:98,week:"第6周",health:69,risk:21,status:"任务完成率偏低"}
];
const agents = [
  ["课程规划师","课程结构与资源建设专家","发现 36 门课程存在资源缺口"],
  ["教学编排师","混合式教学路径设计专家","建议增加实验前安全测试"],
  ["学习督导员","学习过程运行监测顾问","12 名学生连续两周任务拖延"],
  ["实验导师","实验教学与安全分析专家","7 组实验数据存在明显偏差"],
  ["学情分析师","跨平台学情与质量分析专家","SERS 知识点掌握度偏低"],
  ["教学诊断员","教学流程技术支持工程师","雨课堂测验同步缺少 14 人数据"]
];
const agentEvidence = {
  "课程规划师": {object:"《分析化学》第三章课程结构与资源覆盖", sources:[["教学大纲","第三章包含 4 个知识点与 6 项教学目标"],["中国大学MOOC","已关联 8 个视频，SERS 课后练习缺失"],["雨课堂","存在“光谱分析原理”PPT，尚未关联章节"],["实验教学平台","2 个实验项目已关联知识点"]], process:"解析大纲 → 对齐章节与知识点 → 盘点跨平台资源 → 检查资源缺口", finding:"SERS 增强机制缺少课后练习，雨课堂 PPT 尚未归入第三章。", suggestion:"自动关联雨课堂 PPT，并生成 3 道课后巩固练习。"},
  "教学编排师": {object:"《分析化学》第三章连续教学路径", sources:[["课程教学计划","本周目标为理解 SERS 机制并完成实验预习"],["任务时间表","实验操作安排在周五 14:00"],["实验教学平台","安全测试当前未设置为前置任务"],["学生任务负荷","周四晚间任务预计用时达到 75 分钟"]], process:"读取教学目标 → 检查四阶段路径 → 校验前置关系 → 分析任务量与时间冲突", finding:"实验操作前缺少强制安全测试，周四任务负荷偏高。", suggestion:"增加安全测试前置条件，并将分层练习调整至周五晚间。"},
  "学习督导员": {object:"任务拖延学生与今日学习顺序", sources:[["任务截止时间","实验安全测试将在 3 小时后截止"],["任务完成进度","21 人未完成实验预习，8 人连续两周拖延"],["预计用时","安全测试剩余用时约 12 分钟"],["历史提醒结果","重点提醒完成率高于普通提醒 18%"]], process:"汇总任务 → 计算紧急度 → 识别持续拖延 → 生成分层提醒方案", finding:"8 名学生存在持续拖延风险，实验安全测试最为紧急。", suggestion:"先发送重点提醒与学习计划，再持续追踪完成结果。"},
  "实验导师": {object:"SERS 基底制备与检测实验数据", sources:[["实验数据","第 3、5、8 组结果偏离均值超过 20%"],["实验记录","相关组样品浓度填写不一致"],["仪器日志","第 5 组检测时间晚于计划 12 分钟"],["安全测试","通过率为 68%，低于目标值"]], process:"检查预习与安全测试 → 对比实验数据 → 核验参数与仪器日志 → 生成复核清单", finding:"7 组数据存在明显偏差，主要与样品浓度和检测时间有关。", suggestion:"向相关学生提供参数复核清单，由教师重点检查第 3、5、8 组。"},
  "学情分析师": {object:"SERS 增强机制知识掌握情况", sources:[["MOOC 视频","完成率 86%"],["雨课堂互动","参与率 91%"],["随堂测验","正确率 54%"],["实验操作","通过率 61%"],["课后作业","正确率 57%"]], process:"汇聚跨平台证据 → 对齐知识点 → 比较学习行为与结果 → 识别薄弱群体", finding:"18 名学生完成了视频学习，但在测验、实验和作业中出现相似错误。", suggestion:"先复习电磁增强机制，再完成基础、应用、实验迁移三层练习。"},
  "教学诊断员": {object:"雨课堂测验数据同步异常", sources:[["教务系统","教学班应有 86 名学生"],["雨课堂","最新测验仅有 72 名学生记录"],["统一身份认证","14 名学生未绑定雨课堂账号"],["接口日志","10:28 同步完成，14 条记录无法匹配"]], process:"核验平台授权 → 比对教学班名单 → 检查账号绑定 → 分析接口日志", finding:"14 名学生外部账号未绑定，导致测验记录无法匹配。", suggestion:"发送账号绑定提醒，完成后重新同步；批量通知需人工审核。"}
};
const contextualEvidence = {
  "admin:dashboard:学情分析师": {object:"西安交通大学本周全校教学运行趋势",sources:[["全校任务数据","本周任务完成率较上周下降 3.2%"],["学院维度","下降主要集中在理学院与机械学院"],["课程类型","实验实践课程下降幅度最大"],["学习督导记录","相关课程提醒后完成率回升不足"]],process:"汇总全校数据 → 按学院与课程类型对比 → 定位下降来源 → 评估干预效果",finding:"理工类实验课程是本周完成率下降的主要来源，涉及 18 门课程。",suggestion:"通知相关学院核查实验任务安排，并生成学院级质量分析报告。"},
  "admin:platforms:教学诊断员": {object:"学校级平台接入、同步任务与数据质量",sources:[["接口日志","雨课堂测验同步出现 14 条身份匹配失败"],["统一身份认证","14 个外部账号未绑定"],["同步任务","今日平台同步成功率 98.6%"],["字段映射","23 条雨课堂记录缺少学号"]],process:"检查接口授权 → 分析同步任务 → 校验字段映射 → 比对统一身份",finding:"平台接口正常，异常集中在外部账号绑定与学号字段缺失。",suggestion:"预览身份二次匹配结果，经教务审核后批量修复。"},
  "admin:teaching:教学诊断员": {object:"全校教学运行中的课程、教学班与数据异常",sources:[["教学运行监测","当前存在 23 门异常课程"],["教学班校验","5 个教学班存在人数差异"],["平台同步","雨课堂测验数据缺少 14 人"],["历史工单","同类问题平均处理时长 2.4 小时"]],process:"汇总运行异常 → 按严重度排序 → 识别共同原因 → 关联历史处置记录",finding:"当前高优先级异常集中在名单差异和平台账号绑定。",suggestion:"教务先处理影响范围最大的雨课堂身份匹配问题，再验证课程运行状态。"},
  "admin:quality:学情分析师": {object:"西安交通大学学院与课程质量趋势",sources:[["课程健康度","全校平均 86.4 分，18 门课程低于阈值"],["学院质量数据","机械学院健康度 78 分"],["任务完成数据","机械学院按时完成率连续两周下降"],["实验运行数据","3 门实验课程安全测试通过率低于 70%"]],process:"计算课程健康度 → 比较学院趋势 → 定位低分环节 → 识别风险课程",finding:"机械学院工程制图与实验实践课程需重点关注。",suggestion:"生成学院质量专题报告，并通知学院教学负责人复核。"},
  "admin:course:教学编排师": {object:"《分析化学》教学路径完整性与学校质量要求",sources:[["课程任务结构","课前、课中、实验、课后四阶段"],["实验平台","实验操作前未设置安全测试前置条件"],["学校质量规则","实验安全测试必须在操作前完成"],["任务分布","周四晚间任务负荷偏高"]],process:"检查路径完整度 → 校验学校规则 → 分析任务分布 → 评估影响范围",finding:"课程路径未满足实验安全前置规则，且任务时间分布不均。",suggestion:"通知课程负责人调整路径；教务端仅监测与督办，不直接修改教学设计。"},
  "admin:course:实验导师": {object:"《分析化学》实验课程校级运行质量",sources:[["实验预习数据","课程预习完成率 76%"],["安全测试","课程通过率 68%，低于学校阈值"],["实验数据提交","提交率 92%"],["学校安全规则","实验前安全测试目标通过率不低于 90%"]],process:"读取课程实验指标 → 对照学校安全阈值 → 检查影响教学班 → 生成督办建议",finding:"该课程安全测试通过率低于学校要求，影响两个教学班。",suggestion:"通知学院与课程负责人复核安全教学内容，并持续监测整改结果。"},
  "admin:course:教学诊断员": {object:"《分析化学》课程级数据异常记录",sources:[["雨课堂","测验缺少 14 名学生记录"],["MOOC","历史进度延迟已修复"],["实验平台","历史名单差异已修复"],["工单系统","当前存在 1 项未解决异常"]],process:"汇总课程历史异常 → 核验处理结果 → 检查未解决事项 → 评估影响",finding:"当前仅雨课堂测验缺失问题未解决，影响完整学情记录。",suggestion:"由教务审核批量绑定提醒，完成后验证重新同步结果。"},
  "teacher:dashboard:教学诊断员": {object:"王老师《分析化学》课堂互动数据同步",sources:[["雨课堂","最新课堂互动数据延迟"],["教学班名单","化学2301、2302 共 86 人"],["测验记录","暂缺 14 名学生记录"],["同步日志","最近同步时间今天 10:28"]],process:"检查本课程平台连接 → 比对教学班名单 → 核验测验记录 → 查看同步日志",finding:"雨课堂同步延迟导致 14 名学生测验记录暂未汇入。",suggestion:"提醒学生完成账号绑定后，教师重新同步本课程数据。"},
  "teacher:platforms:教学诊断员": {object:"王老师《分析化学》关联平台与课程数据同步",sources:[["课程关联","已关联教务系统、MOOC、雨课堂和实验平台"],["雨课堂","课堂互动同步成功率 94.2%"],["教学班名单","课程应有 86 名学生"],["同步日志","14 条记录因账号未绑定失败"]],process:"检查课程平台关联 → 校验同步内容 → 比对教学班名单 → 查看失败记录",finding:"仅雨课堂课堂互动数据存在延迟，其他课程数据正常。",suggestion:"王老师向 14 名学生发送绑定提醒，完成后重新同步。"},
  "teacher:course:教学编排师": {object:"王老师《分析化学》第三章教学路径",sources:[["本周教学目标","理解 SERS 增强机制并完成实验预习"],["当前教学路径","MOOC、课堂互动、实验与课后练习"],["实验安排","周五 14:00 开始实验操作"],["任务负荷","周四晚间预计用时 75 分钟"]],process:"读取教学目标 → 检查任务前后关系 → 校验实验安排 → 分析学生任务负荷",finding:"实验前缺少安全测试前置条件，周四任务负荷偏高。",suggestion:"教师确认后增加安全测试，并调整分层练习发布时间。"},
  "teacher:design:教学编排师": {object:"《分析化学》待发布教学设计方案",sources:[["教学路径草稿","四个教学阶段共 9 项任务"],["课程目标","第三章包含 3 项本周目标"],["平台可用性","MOOC、雨课堂与实验平台均已连接"],["学生负荷预测","路径预计总用时 146 分钟"]],process:"检查目标覆盖 → 校验平台跳转 → 验证前置条件 → 预测学生任务负荷",finding:"安全测试前置关系尚未设置，发布后将影响 86 名学生。",suggestion:"在发布预览中补充前置条件并调整截止时间。"},
  "teacher:experiment:实验导师": {object:"王老师《分析化学》实验教学运行",sources:[["实验安全测试","8 名学生尚未通过"],["实验分组","第 3、5、8 组需要重点检查"],["数据提交","7 组数据存在明显偏差"],["实验指导书","规定样品浓度与检测时间范围"]],process:"检查学生实验准备 → 对比小组数据 → 核验实验参数 → 生成教师检查清单",finding:"部分学生未通过安全测试，7 组数据需教师现场复核。",suggestion:"王老师检查重点小组，并向未通过学生发送安全复习清单。"},
  "teacher:diagnosis:教学诊断员": {object:"王老师《分析化学》课程访问与同步问题",sources:[["课程关联","四个平台均已关联"],["任务发布","第三章任务已发布至正确教学班"],["雨课堂同步","14 名学生记录无法匹配"],["账号绑定","相关学生尚未绑定雨课堂账号"]],process:"检查课程关联 → 核验任务发布 → 比对名单 → 查看账号绑定与同步日志",finding:"课程配置正确，异常来自学生外部账号未绑定。",suggestion:"教师发送绑定提醒，学生完成后重新同步本课程记录。"},
  "teacher:resources:课程规划师": {object:"《分析化学》跨平台课程资源汇聚",sources:[["雨课堂","光谱分析原理 PPT 尚未关联章节"],["中国大学MOOC","24 个视频已同步"],["实验教学平台","6 个实验项目已同步"],["课程章节树","第三章包含 4 个知识点"]],process:"盘点外部资源 → 匹配章节与知识点 → 检查未关联资源 → 生成关联建议",finding:"雨课堂中的光谱分析原理 PPT 尚未关联到第三章。",suggestion:"教师预览后将 PPT 关联至第三章光谱分析方法。"},
  "teacher:learning:学情分析师": {object:"《分析化学》86 名学生的 SERS 知识掌握情况",sources:[["MOOC视频","班级完成率 86%"],["雨课堂互动","班级参与率 91%"],["随堂测验","班级正确率 54%"],["实验操作","班级通过率 61%"],["课后作业","班级正确率 57%"]],process:"汇聚班级跨平台证据 → 对齐 SERS 知识点 → 识别相似错误 → 筛选目标学生",finding:"18 名学生在测验、实验和作业中出现相似错误。",suggestion:"教师预览并发布三层练习，学习督导员持续追踪完成结果。"},
  "teacher:course:学情分析师": {object:"《分析化学》课程详情中的班级学情表现",sources:[["MOOC视频","班级完成率 86%"],["课堂参与","班级参与率 91%"],["随堂测验","SERS 正确率 54%"],["风险学生","12 人，其中重点关注 4 人"]],process:"汇总本课程学习表现 → 定位薄弱知识点 → 识别风险学生 → 生成教师干预建议",finding:"SERS 增强机制为当前主要薄弱知识点，12 名学生需要关注。",suggestion:"王老师查看目标学生名单并预览分层练习方案。"},
  "student:dashboard:学习督导员": {object:"李明今天的个人学习任务顺序",sources:[["个人任务截止时间","实验安全测试将在 3 小时后截止"],["个人任务进度","安全测试完成 40%，MOOC 视频完成 60%"],["预计用时","三项任务合计约 45 分钟"],["前置关系","安全测试需在实验预习前完成"]],process:"读取李明个人任务 → 计算紧急度与预计用时 → 检查前置关系 → 生成今日顺序",finding:"实验安全测试最紧急，且是后续实验学习的前置任务。",suggestion:"李明先完成安全测试，再继续 MOOC 视频，最后完成分层练习。"},
  "student:course:学习督导员": {object:"李明《分析化学》第三章个人学习路径",sources:[["个人课程进度","课程进度 42%，本周完成率 78%"],["实验安全测试","个人完成度 40%"],["前置知识","拉曼散射原理掌握不稳定"],["本周目标","理解 SERS 机制并完成实验预习"]],process:"检查李明本周目标 → 对比个人完成进度 → 校验前置知识 → 推荐下一步行动",finding:"李明需要先巩固拉曼散射原理并完成实验安全测试。",suggestion:"先进行 5 分钟前置知识复习，再继续安全测试与实验预习。"},
  "student:content:课程规划师": {object:"李明正在学习的第三章课程内容与资源",sources:[["课程章节结构","第三章包含 4 个知识点"],["中国大学MOOC","已关联 SERS 视频与字幕"],["雨课堂","已关联课堂 PPT 与回顾"],["实验教学平台","已关联实验指导书"],["个人学习状态","SERS 增强机制需要巩固"]],process:"按章节组织资源 → 对齐知识点 → 检查资源来源 → 结合李明掌握状态排序",finding:"当前资源完整；李明应优先使用 SERS 视频与课堂 PPT 复习。",suggestion:"按推荐顺序打开资源，不代替学生完成练习或总结。"},
  "student:experiment:实验导师": {object:"李明的 SERS 实验学习与个人模拟数据",sources:[["个人安全测试","当前完成度 40%"],["实验指导书","要求检查样品浓度与检测时间"],["个人模拟数据","第三组数据明显偏离前两组"],["仪器参数记录","需由李明进一步核对"]],process:"检查个人预习 → 对比个人实验数据 → 提示可能原因 → 生成个人复核清单",finding:"李明录入的第三组数据存在偏差，但尚不能直接得出实验结论。",suggestion:"李明自行核对浓度、检测时间和仪器参数，并补充实验说明。"},
  "student:diagnosis:教学诊断员": {object:"李明的 MOOC 视频完成状态未同步问题",sources:[["中国大学MOOC","李明已完成第三章课程视频"],["智融课堂","当前仍显示未完成"],["个人同步记录","最新同步尚未包含该视频记录"],["成绩保护规则","重新同步不会修改原平台成绩"]],process:"检查个人任务记录 → 查看原平台完成状态 → 核验最近同步 → 评估重新同步影响",finding:"原平台已完成，智融课堂尚未取得最新个人学习记录。",suggestion:"李明点击重新同步；若仍失败，再提交个人问题反馈。"},
  "student:learning:学情分析师": {object:"李明个人的 SERS 增强机制掌握情况",sources:[["个人MOOC视频","完成度 100%"],["个人雨课堂互动","已参与"],["个人随堂测试","正确率 55%"],["个人实验操作","待完成"],["个人课后练习","正确率 60%"]],process:"分析李明个人学习证据 → 对齐错题与知识点 → 判断掌握状态 → 推荐个性化复习",finding:"李明已完成视频，但在课堂测验和课后练习中仍出现相似错误。",suggestion:"先复习电磁增强机制，再完成 3 道针对性练习。"},
  "student:mastery:学情分析师": {object:"李明在《分析化学》课程中的个人知识掌握状态",sources:[["个人知识地图","SERS 增强机制标记为需要巩固"],["个人随堂测试","正确率 55%"],["个人课后练习","正确率 60%"],["个人实验操作","尚未完成"]],process:"读取李明个人知识地图 → 分析个人错题 → 检查关联实验 → 推荐下一步复习",finding:"李明的 SERS 知识点仍需巩固，实验迁移能力尚待验证。",suggestion:"李明先完成针对性复习和 3 道练习，再进入实验操作。"},
  "student:qa:学情分析师": {object:"李明当前课程答疑所依据的课程资料",sources:[["第三章教学PPT","第 18 页：电磁增强机制"],["MOOC视频","3.2 节：SERS 增强机制"],["实验指导书","第 6 页：实验参数设置"],["李明错题记录","两道错题涉及增强机制辨析"]],process:"识别李明问题意图 → 匹配课程资料 → 结合个人错题 → 生成带出处的解释",finding:"李明的问题与电磁增强机制和实验参数理解相关。",suggestion:"提供解释与资料定位，不直接提供作业、测验或实验报告答案。"}
};
function evidenceKey(name) { const scoped=state.role!=="admin"&&["course","platforms","resources","design","teacher-tasks","course-tasks","experiment","learning","diagnosis","path","content","mastery","qa"].includes(state.page);return `${state.role}:${state.page}${state.tab?`:${state.tab}`:""}:${name}${scoped?`:course=${state.selectedCourse}`:""}`; }
function roleEvidence(name) {
  const base=agentEvidence[name]||agentEvidence["教学诊断员"];
  if(state.role==="student") return {...base, object:`李明个人学习过程中的${name}服务记录`, process:`读取李明个人课程与任务数据 → ${base.process} → 生成仅面向李明的建议`, finding:`针对李明个人：${base.finding}`, suggestion:`由李明自主选择执行：${base.suggestion}`};
  if(state.role==="admin") return {...base, object:`西安交通大学学校级${name}运行记录`, process:`汇总学校、学院与课程数据 → ${base.process} → 形成教务处置建议`, finding:`学校级监测发现：${base.finding}`, suggestion:`由教务审核后执行：${base.suggestion}`};
  return {...base, object:`王老师负责课程中的${name}工作记录`, process:`读取王老师负责课程数据 → ${base.process} → 形成课程级建议`, finding:`课程级分析发现：${base.finding}`, suggestion:`由王老师确认后执行：${base.suggestion}`};
}
function resolveEvidence(name,key) {
  const lookupKey=key.replace(/:course=[^:]+$/,"");
  const issueMatch=key.match(/:issue:([^:]+):/), issue=issueMatch&&qualityIssues[issueMatch[1]];
  if(issue) return adaptCourseEvidence({object:issue.title,sources:[["教务系统主数据",issue.detail],["外部平台记录","已完成字段与身份比对"],["统一身份认证","用于身份二次匹配与结果校验"],["操作记录",issueFixed(issueMatch[1])?"修复已执行并写入日志":"尚未执行修复"]],process:"校验教务系统主数据 → 比对外部平台记录 → 检查身份与字段映射 → 生成修复与复核方案",finding:issueFixed(issueMatch[1])?`${issue.fixed}，当前等待持续验证。`:issue.finding,suggestion:issueFixed(issueMatch[1])?"持续监测下一次同步结果。":issue.suggestion});
  const platformMatch=key.match(/:platform-check:([^:]+):/);
  if(platformMatch) return adaptCourseEvidence({object:`${platformMatch[1]}平台运行诊断`,sources:[["平台授权","授权有效"],["同步任务","最近同步任务执行成功"],["失败记录","当前失败记录 0 条"],["数据质量","未发现需要修复的问题"]],process:"检查平台授权 → 核验最近同步任务 → 检查失败记录 → 评估数据质量",finding:`${platformMatch[1]}当前运行正常，未发现需要执行修复的问题。`,suggestion:"保持当前配置并持续监测。"});
  const isRainContext=name==="教学诊断员"&&/^(admin:(platforms|teaching|course)|teacher:(dashboard|platforms|diagnosis|course))/.test(lookupKey);
  if(isRainContext&&rainFixed()) return adaptCourseEvidence({object:"雨课堂测验与课堂互动数据同步验证",sources:[["雨课堂","最新测验与互动记录已完整同步"],["教学班名单","86 名学生记录均已匹配"],["统一身份认证","相关外部账号绑定已完成"],["同步日志",`最近同步今天 ${updateTime()}，失败记录 0 条`]],process:"复核平台授权 → 比对教学班名单 → 验证账号绑定 → 检查最新同步日志",finding:"雨课堂同步异常已修复，当前未发现缺失或无法匹配记录。",suggestion:"持续监测下一次增量同步；如再次出现失败记录，再创建管理员工单。"});
  if(contextualEvidence[lookupKey]) return adaptCourseEvidence(contextualEvidence[lookupKey]);
  const noTab=lookupKey.replace(/:(overview|platforms|tasks|experiment|learning|issues|sync|quality):/,":");
  return adaptCourseEvidence(contextualEvidence[noTab] || roleEvidence(name));
}

function go(page, tab="") { state.page=page; state.tab=tab; state.drawer=null; render(); window.scrollTo(0,0); }
function rememberAndGo(page, tab="") { state.returnTo={page:state.page,tab:state.tab}; go(page,tab); }
function goBack() { const target=state.returnTo || {page:"dashboard",tab:""}; state.returnTo=null; go(target.page,target.tab); }
let toastTimer;
function toast(msg) { const el=document.querySelector("#toast"); clearTimeout(toastTimer); el.textContent=msg; el.classList.add("show"); toastTimer=setTimeout(()=>el.classList.remove("show"),2600); }
function status(text,tone="") { return `<span class="status ${tone}">${text}</span>`; }
function metric(label,value,trend,page,tab="") { return `<div class="metric" data-page="${page}" data-tab="${tab}"><div class="label">${label}</div><div class="value">${value}</div><div class="trend">${trend}</div></div>`; }
function head(title,desc,actions="") { return `<div class="page-head"><div><div class="eyebrow">${roles[state.role].label} · ${state.page==="dashboard"?"工作台":"业务页面"}</div><h1>${title}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`; }
function tabs(items, active) { return `<div class="tabs">${items.map(([id,label])=>`<button class="${active===id?"active":""}" data-tab-go="${id}">${label}</button>`).join("")}</div>`; }
function pendingCount(){ const processed=Object.keys(state.processed).filter(k=>k.startsWith(`${state.role}:tickets:`)&&!(rainFixed()&&k.endsWith(":0"))).length;return Math.max(0,(rainFixed()?3:4)+roleTickets().length-processed); }
function updateTime(){ return new Date().toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit",hour12:false}); }
function currentPageLabel(){
  if(state.page==="course") return courseName();
  const nav=[...roles[state.role].nav,["course","分析化学"],["platforms","平台与数据"],["resources","资源汇聚"],["design","教学设计"],["teacher-tasks","任务与课堂"],["course-tasks","任务与测验"],["experiment","实验学习"],["learning","学习报告"],["evidence","分析依据"]];
  return nav.find(x=>x[0]===state.page)?.[1]||"智融课堂";
}
function aiCard(name,text,actions=true) {
  const a=agents.find(x=>x[0]===name) || agents[5];
  const key=evidenceKey(a[0]), ev=resolveEvidence(a[0],key);
  const confirmed=!!state.confirmed[key];
  return `<div class="card ai-card" data-ai-key="${key}"><div class="ai-title"><div class="agent-icon">AI</div><div><strong>${a[0]} ${status(confirmed?"建议已确认":"方案已生成",confirmed?"":"info")}</strong><span>${a[1]}</span></div></div><div class="evidence">${text || a[2]}<br>数据来源：${ev.sources.map(x=>x[0]).join("、")}。</div>${actions?`<div class="actions"><button class="btn ghost" data-action="evidence" data-agent="${a[0]}" data-context="${key}">查看分析依据</button><button class="btn primary" data-action="confirm" ${confirmed?"disabled":""}>${confirmed?"已确认":"确认建议"}</button></div>`:""}</div>`;
}
function loginView() {
  const r=roles[state.role];
  app.innerHTML=`<div class="login">
    <section class="login-hero"><div class="brand"><div class="logo">融</div>智融课堂</div>
      <h1>连接多平台教学数据<br>贯通教学设计、实施与改进</h1>
      <div class="platform-map"><div class="platform-row">${["教务系统","中国大学MOOC","雨课堂","学习通","实验教学平台","统一身份认证"].map(x=>`<span class="platform-chip">${x}</span>`).join("")}</div><div class="map-arrow">↓ 数据汇聚与协同</div><div class="ai-layer">智融课堂 AI 教学协同层 · 六个专业智能体</div></div>
    </section>
    <section class="login-panel"><div class="login-card"><div class="brand"><div class="logo">融</div>智融课堂</div><h2>欢迎登录</h2><div class="small">统一入口，按身份进入专属工作空间</div>
      <div class="role-tabs">${Object.entries(roles).map(([k,v])=>`<button class="${state.role===k?"active":""}" data-role="${k}">${v.label}</button>`).join("")}</div>
      <label class="field">账号<input id="account" value="${state.role}" placeholder="${r.label}账号"></label>
      <label class="field">密码<input id="password" type="password" value="123456"></label>
      <label class="field">验证码<input id="captcha" value="ZR66"></label>
      <button class="btn primary" data-action="login">登录 ${r.label}</button>
      <button class="btn ghost" style="width:100%;margin-top:10px" data-action="sso">学校统一身份认证</button>
      <div class="demo-note">Demo 账号：${state.role}　密码：123456</div>
    </div></section></div>`;
}
function shell(content) {
  const r=roles[state.role];
  const contextSelector=state.role==="admin"?`<select id="context-filter"><option>全部学院</option><option>理学院</option><option>化工学院</option><option>机械学院</option></select>`:`<select id="context-filter">${(state.role==="teacher"?courses.filter(c=>c.teacher==="王老师"):courses).map(c=>`<option ${c.name===state.selectedCourse?"selected":""}>${c.name}</option>`).join("")}</select>`;
  const studentCourseNav = [["course","课程首页"],["path","学习路径"],["content","课程内容"],["course-tasks","任务与测验"],["experiment","实验学习"],["mastery","知识掌握"],["qa","课程答疑"],["diagnosis","学习诊断"]];
  const teacherCourseNav = [["course","课程概览"],["platforms","平台与数据"],["resources","资源汇聚"],["design","教学设计"],["teacher-tasks","任务与课堂"],["experiment","实验教学"],["learning","学生学情"],["diagnosis","课程诊断"]];
  const inStudentCourse = state.role==="student" && ["course","path","content","course-tasks","experiment","mastery","qa","diagnosis"].includes(state.page);
  const inTeacherCourse = state.role==="teacher" && ["course","platforms","resources","design","teacher-tasks","experiment","learning","diagnosis"].includes(state.page);
  const nav = inStudentCourse ? studentCourseNav : inTeacherCourse ? teacherCourseNav : r.nav;
  app.innerHTML=`<div class="shell"><aside class="sidebar"><div class="brand"><div class="logo">融</div>智融课堂</div><div class="side-role">${r.label} · AI教学协同平台</div>
    ${inStudentCourse||inTeacherCourse?`<button class="btn ghost" data-page="courses" style="margin:0 8px 12px;text-align:left">← 返回我的课程</button><div class="side-role">《${courseName()}》<br>${activeCourse().classes} · ${activeCourse().week}</div>`:""}
    <nav class="nav">${nav.map(([id,label])=>`<button class="${state.page===id?"active":""}" data-page="${id}">${label}</button>`).join("")}</nav>
    <div class="sidebar-bottom"><button data-action="help">帮助与反馈</button><button data-action="reset-demo">重置演示数据</button><button data-action="logout">退出登录</button></div></aside>
    <main class="main"><header class="topbar"><div class="top-context"><strong>${currentPageLabel()}</strong><span>${r.subtitle}</span></div><input id="global-search" class="search" placeholder="搜索课程、任务或工单（Ctrl+K）">${contextSelector}<button class="btn activity-btn" data-drawer="activity">操作记录</button><button class="btn todo-btn" data-page="tickets">待办 <b>${pendingCount()}</b></button><div class="user"><div class="avatar">${r.user[0]}</div><div><strong>${r.user}</strong><span>数据更新于今天 ${updateTime()}</span></div></div></header>
    <div class="content">${content}</div></main></div>${drawerView()}`;
}
function dashboard() {
  if(state.role==="admin") return head("教务驾驶舱","持续监测全校教学运行，优先处理高影响异常",`<button class="btn ghost" data-action="report">生成教学报告</button><button class="btn primary" data-page="tickets">处理紧急事项</button>`)
    +`<div class="grid metrics">${metric("本学期开课","1,286 门","较上学期 +4.8%","teaching")}${metric("活跃教师","846 人","本周活跃率 92%","users")}${metric("数据同步成功率",syncSuccessRate(),"今日已同步 326万条","platforms","sync")}${metric("异常课程",`${abnormalCourseCount()} 门`,rainFixed()?"其中严重异常 2 门":"其中严重异常 3 门","teaching","issues")}</div>`
    +`<div class="grid two-col"><div class="card"><div class="card-head"><h3>教学运行趋势</h3>${status("总体稳定")}</div><div class="chart">${[72,83,78,88,92,86,94].map((h,i)=>`<div class="bar" style="height:${h}%"><span>第${i+1}周</span></div>`).join("")}</div></div><div class="card"><div class="card-head"><h3>重点异常</h3><button class="btn ghost" data-page="tickets">全部工单</button></div><div class="list"><div class="list-item clickable" data-page="tickets"><div><strong>${rainFixed()?"雨课堂测验数据同步已恢复":"雨课堂测验数据同步不完整"}</strong><div class="small">${rainFixed()?"最新同步已完成，等待结果验证":"影响 12 门课程、486 名学生"}</div></div>${status(rainFixed()?"已修复":"严重",rainFixed()?"":"bad")}</div><div class="list-item clickable" data-page="teaching" data-tab="issues"><div><strong>36 门课程教学路径不完整</strong><div class="small">教学编排师 · 今天 09:40</div></div>${status("重要","warn")}</div><div class="list-item clickable" data-page="quality"><div><strong>实验安全测试通过率偏低</strong><div class="small">影响 3 门实验课程</div></div>${status("重要","warn")}</div></div></div></div>`
    +`<div class="grid two-col" style="margin-top:16px"><div class="card"><div class="card-head"><h3>平台运行状态</h3><button class="btn ghost" data-page="platforms">管理平台</button></div><div class="list">${platforms.slice(0,4).map((raw,i)=>{const p=platformView(raw);return `<div class="list-item clickable" data-drawer="platform" data-index="${i}"><div><strong>${p.name}</strong><div class="small">最近同步 ${p.sync}</div></div>${status(p.status,p.tone)}</div>`}).join("")}</div></div>${aiCard("学情分析师","本周全校任务完成率较上周下降 3.2%，下降主要集中在理工学院实验课程。")}</div>`;
  if(state.role==="teacher") return head("上午好，王老师","今天有 2 节课程、4 项待处理任务，AI 教学团队生成了 3 条新建议",`<button class="btn primary" data-page="courses">进入我的课程</button>`)
    +`<div class="grid metrics">${metric("今日课程","2 节","10:00 仪器分析","agenda")}${metric("待处理事项","4 项","2 项来自 AI 建议","tickets")}${metric("风险学生","12 人","《分析化学》重点关注","learning")}${metric("数据异常",rainFixed()?"0 项":"1 项",rainFixed()?"当前课程数据同步正常":"雨课堂同步延迟","platforms","quality")}</div>`
    +`<div class="grid two-col"><div class="card"><h3>今日教学安排</h3><div class="timeline">${[["08:30","检查《分析化学》课前任务"],["10:00","《仪器分析》线下课堂"],["14:00","《分析化学》实验教学"],["18:00","第三章作业截止"]].map(x=>`<div class="time"><b>${x[0]}</b><div>${x[1]}</div></div>`).join("")}</div></div>${aiCard("教学诊断员",rainFixed()?"雨课堂课堂互动数据已完成重新同步，86 名学生记录均已汇入。":"雨课堂课堂互动数据同步延迟，导致《分析化学》14 名学生的测验记录暂未汇入。")}</div>`
    +`<div class="card" style="margin-top:16px"><div class="card-head"><h3>我的课程概览</h3><button class="btn ghost" data-page="courses">全部课程</button></div><div class="grid courses">${courses.filter(c=>c.teacher==="王老师").map(courseCard).join("")}</div></div>`;
  return head("下午好，李同学","今天还有 3 项学习任务，其中 1 项将在 3 小时后截止",`<button class="btn primary" data-page="tasks">查看今日统一任务</button>`)
    +`<div class="grid metrics">${metric("今日待完成","3 项","预计共需 45 分钟","tasks")}${metric("即将截止","1 项","实验安全测试 · 3小时后","tasks")}${metric("本周完成率","78%","按时完成率提高 12%","learning")}${metric("需要巩固","2 个","SERS增强机制优先","mastery")}</div>`
    +`<div class="grid two-col"><div class="card"><div class="card-head"><h3>今日学习任务</h3><button class="btn ghost" data-action="plan">生成今日计划</button></div><div class="list">${[["分析化学｜实验安全测试","实验教学平台 · 3小时后截止 · 预计12分钟","40%","warn"],["仪器分析｜第二章课程视频","中国大学MOOC · 今天20:00截止 · 预计18分钟","60%","info"],["分析化学｜个性化分层练习","智融课堂 · 明天23:59截止 · 预计15分钟","未开始",""]].map(x=>`<div class="list-item clickable" data-action="external"><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div>${status(x[2],x[3])}</div>`).join("")}</div></div>${aiCard("学习督导员","根据截止时间和预计用时，建议先完成实验安全测试，再继续观看 MOOC 视频，最后完成分层练习。")}</div>`
    +`<div class="card" style="margin-top:16px"><div class="card-head"><h3>我的课程概览</h3><button class="btn ghost" data-page="courses">全部课程</button></div><div class="grid courses">${courses.map(courseCard).join("")}</div></div>`;
}
function courseCard(raw) { const c=courseView(raw);return `<div class="card course-card clickable" data-page="course" data-course="${c.name}"><div class="card-head"><h3>${c.name}</h3>${status(c.status,c.status==="运行正常"?"":"warn")}</div><div class="small">${c.teacher} · ${c.classes}</div><div class="course-meta"><span>学生<b>${c.students} 人</b></span><span>当前进度<b>${c.week}</b></span><span>健康度<b>${c.health} 分</b></span></div><div class="small">课程健康度</div><div class="progress"><i style="width:${c.health}%"></i></div></div>`; }
function platformActions(){
  if(state.role==="admin") return `<button class="btn ghost" data-action="test">测试连接</button><button class="btn primary" data-action="diagnose">启动诊断</button>`;
  if(state.role==="teacher") return `<button class="btn ghost" data-action="external">查看原平台</button><button class="btn primary" data-action="resync">重新同步课程数据</button>`;
  return `<button class="btn ghost" data-action="external">打开原平台任务</button><button class="btn primary" data-page="diagnosis">检查学习状态</button>`;
}
function agentDetailActions(agent,key){
  const context=state.drawer?.issue?`${state.role}:${state.page}:issue:${state.drawer.issue}:${agent}`:state.drawer?.readOnly&&state.drawer?.platformName?`${state.role}:${state.page}:platform-check:${state.drawer.platformName}:${agent}`:key;
  const evidence=`<button class="btn ghost" data-action="evidence" data-agent="${agent}" data-context="${context}">查看分析依据</button>`;
  const fixed=state.drawer?.issue?issueFixed(state.drawer.issue):state.repaired;
  if(state.role==="admin"&&state.drawer?.readOnly) return `${evidence}<button class="btn primary" data-action="close">诊断完成</button>`;
  if(state.role==="admin") return `${evidence}<button class="btn ghost" data-action="ticket">创建工单</button><button class="btn primary" data-action="resync" ${fixed?"disabled":""}>${fixed?"已修复":"执行修复"}</button>`;
  if(state.role==="teacher") return `${evidence}<button class="btn ghost" data-action="ticket">提交管理员工单</button><button class="btn primary" data-action="confirm" data-confirm-key="${key}" ${state.confirmed[key]?"disabled":""}>${state.confirmed[key]?"已确认":"确认课程建议"}</button>`;
  return `${evidence}<button class="btn ghost" data-action="help">提交问题反馈</button><button class="btn primary" data-action="confirm" data-confirm-key="${key}" ${state.confirmed[key]?"disabled":""}>${state.confirmed[key]?"已采纳":"采纳学习建议"}</button>`;
}
function platformsPage() {
  const tab=state.tab||"overview";
  const teacherContext=state.role==="teacher";
  const customPlatforms=roleConnectedPlatforms().map(x=>({name:x.name,type:teacherContext?"关联课程":"自定义接入",status:"正常",tone:"",sync:`今天 ${updateTime()}`,data:teacherContext?"1 门课程":"首次同步完成",rate:"100%"}));
  const visiblePlatforms=[...platforms.slice(0,teacherContext?4:6),...customPlatforms];
  const studentActions = `<button class="btn ghost" data-action="resync">重新同步学习状态</button><button class="btn primary" data-page="diagnosis">学习诊断</button>`;
  return head(state.role==="student"?"任务来源与同步":"平台与数据",state.role==="admin"?"统一管理学校级平台接入、同步任务与数据质量":state.role==="student"?"内容来源清晰可见，完成状态自动回流，无需配置平台接口":`《${courseName()}》关联平台、同步内容与数据状态`,state.role==="student"?studentActions:`<button class="btn ghost" data-action="sync-all">立即同步全部</button><button class="btn primary" data-drawer="add-platform">${teacherContext?"关联平台":"添加平台"}</button>`)
    +tabs([["overview","平台概览"],["sync","同步任务"],["quality","数据质量"]],tab)
    +(tab==="overview"?`<div class="grid metrics">${metric(teacherContext?"已关联平台":"已接入平台",`${visiblePlatforms.length} 个`,teacherContext?`正常运行 ${visiblePlatforms.length-unresolvedPlatformCount()} 个`:`正常运行 ${visiblePlatforms.length-unresolvedPlatformCount()-1} 个`,"platforms")}${metric("今日同步数据",teacherContext?"12,486 条":"326 万条",`成功率 ${syncSuccessRate()}`,"platforms","sync")}${metric("异常平台",`${unresolvedPlatformCount()} 个`,rainFixed()?"当前无同步异常":"雨课堂部分异常","platforms","quality")}${metric(teacherContext?"最近同步":"授权即将到期",teacherContext?`今天 ${rainFixed()?updateTime():"10:28"}`:"1 个",teacherContext?"课程数据已更新":"学习通剩余 7 天","platforms","overview")}</div><div class="grid platforms">${visiblePlatforms.map((raw,i)=>{const p=platformView(raw);return `<div class="card platform-card clickable" data-drawer="platform" data-index="${i}" data-platform-name="${h(p.name)}"><div class="card-head"><div class="icon">${p.name.slice(0,1)}</div>${status(p.status,p.tone)}</div><h3>${p.name}</h3><div class="small">${p.type} · ${state.role==="admin"?"REST API / OAuth 2.0":"由学校统一接入"}</div><div class="platform-meta"><span>最近同步<b>${p.sync}</b></span><span>同步成功率<b>${p.rate}</b></span><span>数据规模<b>${p.data}</b></span><span>操作<b>查看详情 →</b></span></div><div class="actions">${platformActions()}</div></div>`}).join("")}</div>`
    :tab==="sync"?syncTable():qualityView());
}
function syncTable() { return `<div class="card"><div class="card-head"><h3>跨平台同步任务</h3><button class="btn ghost" data-action="export">导出日志</button></div><div class="table-wrap"><table><thead><tr><th>同步任务</th><th>来源平台</th><th>数据类型</th><th>开始时间</th><th>成功 / 失败</th><th>状态</th><th>操作</th></tr></thead><tbody>${[["课堂测验增量同步","雨课堂","测验成绩",rainFixed()?updateTime():"10:28",rainFixed()?"2,160 / 0":"2,146 / 14",rainFixed()?"同步成功":"部分失败",rainFixed()?"":"warn","external-account"],["课程名单同步","教务系统","用户与教学班","10:20","18,632 / 0","同步成功","",""],["线上学习进度","中国大学MOOC","学习进度","10:10","8,462 / 0","同步成功","",""],["实验数据同步","实验教学平台","实验数据","09:48","1,282 / 0","同步成功","",""]].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td><td>${x[4]}</td><td>${status(x[5],x[6])}</td><td><a data-action="resync-task" data-sync-target="${x[1]}" ${x[7]?`data-issue="${x[7]}"`:""}>重新同步</a>　<a data-drawer="diagnosis" data-platform-name="${x[1]}" ${x[7]?`data-issue="${x[7]}" data-read-only="${rainFixed()}"`:'data-read-only="true"'}>查看详情</a></td></tr>`).join("")}</tbody></table></div></div>`; }
function qualityView() { const pending=Object.values(qualityIssues).filter((_,i)=>!issueFixed(Object.keys(qualityIssues)[i])).length;return `<div class="grid two-col"><div class="card"><h3>待处理数据问题</h3><div class="list">${Object.entries(qualityIssues).map(([key,x])=>`<div class="list-item clickable" data-drawer="diagnosis" data-issue="${key}"><div><strong>${x.title}</strong><div class="small">${issueFixed(key)?x.fixed:x.detail}</div></div>${status(issueFixed(key)?"已修复":"待处理",issueFixed(key)?"":"warn")}</div>`).join("")}</div>${aiCard("教学诊断员",pending?`当前仍有 ${pending} 类数据问题待处理，建议按影响范围逐项诊断与修复。`:"当前数据质量问题已全部修复，建议持续监测后续同步结果。")}</div>`; }
function coursesPage() {
  const source=(state.role==="teacher"?courses.filter(c=>c.teacher==="王老师"):courses).map(courseView);
  const filtered=source.filter(c=>(!state.courseQuery||`${c.name}${c.teacher}${c.classes}`.includes(state.courseQuery))&&(state.courseStatus==="全部课程"||(state.courseStatus==="进行中"&&c.status==="运行正常")||(state.courseStatus==="存在异常"&&c.status!=="运行正常")));
  return head("我的课程","选择具体课程，进入围绕课程组织的工作空间",`<button class="btn ghost" data-action="filter">筛选课程</button>`)
  +`<div class="toolbar"><input id="course-search" value="${h(state.courseQuery)}" placeholder="搜索课程名称、教师或教学班"><select id="course-status"><option ${state.courseStatus==="全部课程"?"selected":""}>全部课程</option><option ${state.courseStatus==="进行中"?"selected":""}>进行中</option><option ${state.courseStatus==="存在异常"?"selected":""}>存在异常</option></select><span class="small filter-count">显示 ${filtered.length} / ${source.length} 门课程</span></div><div class="grid courses">${filtered.map(courseCard).join("")||`<div class="empty card">未找到符合条件的课程，请调整搜索词或筛选条件。</div>`}</div>`;
}
function coursePage() {
  if(state.role==="student") { const selected=activeCourse();return head(selected.name,`${selected.teacher} · ${selected.classes} · ${selected.week}`,`<button class="btn ghost" data-page="learning">查看学习报告</button><button class="btn primary" data-page="path">继续学习</button>`)
    +`<div class="grid metrics">${metric("课程进度","42%","当前：第三章光谱分析方法","path")}${metric("本周完成率","78%","待完成任务 3 项","course-tasks")}${metric("知识掌握度","76%","SERS增强机制需巩固","mastery")}${metric("实验安排","周五 14:00","安全测试完成 40%","experiment")}</div>
    <div class="grid two-col"><div class="card"><h3>本周学习目标</h3><div class="list">${["理解 SERS 增强机制","掌握实验基本流程","完成实验安全测试","完成第三章课后练习"].map((x,i)=>`<div class="list-item"><div>${x}</div>${status(i<1?"已完成":"进行中",i<1?"":"info")}</div>`).join("")}</div><div class="card-head" style="margin-top:22px"><h3>当前学习路径</h3><button class="btn ghost" data-page="path">查看完整路径</button></div><div class="path">${["MOOC视频","预习测验","雨课堂活动","实验预习","实验操作","课后练习"].map((x,i)=>`<span>${x}</span>${i<5?"→":""}`).join("")}</div></div>${aiCard("学习督导员","建议先完成实验安全测试，再进入实验预习。前置知识“拉曼散射原理”掌握不稳定，可先进行 5 分钟复习。")}</div>`;}
  const tab=state.tab||"overview";
  const c=courseView(state.role==="admin"?courses[0]:activeCourse()); return head(c.name,`理学院 · ${c.teacher} · ${c.classes} · ${c.students}名学生`,state.role==="admin"?`<button class="btn ghost" data-page="teaching">返回教学运行</button><button class="btn primary" data-action="diagnose">启动课程诊断</button>`:`<button class="btn ghost" data-page="courses">返回我的课程</button><button class="btn primary" data-page="design">优化教学路径</button>`)
  +tabs([["overview","课程概览"],["platforms","平台关联"],["tasks","任务运行"],["experiment","实验教学"],["learning","学情表现"],["issues","异常记录"]],tab)
  +`<div class="grid metrics">${metric("课程健康度",`${c.health} 分`,"资源完整度 88%","course")}${metric("本周任务完成率","78%","低于目标 7%",state.role==="teacher"?"teacher-tasks":"tasks")}${metric("课堂参与率","91%","高于班级基线","learning")}${metric("风险学生",`${c.risk} 人`,"其中重点关注 4 人","learning")}</div>
  ${courseTabContent(tab)}`; }
function courseTabContent(tab) {
  if(tab==="platforms") return `<div class="grid platforms">${platforms.slice(0,4).map((raw,i)=>{const p=platformView(raw);return `<div class="card platform-card clickable" data-drawer="platform" data-index="${i}"><h3>${p.name}</h3><div class="small">关联《${courseName()}》· 最近同步 ${p.sync}</div><div class="platform-meta"><span>状态<b>${p.status}</b></span><span>同步成功率<b>${p.rate}</b></span></div></div>`}).join("")}</div>`;
  if(tab==="tasks") return taskTable(`《${courseName()}》任务运行`);
  if(tab==="experiment") return `<div class="grid two-col"><div class="card"><h3>实验项目运行</h3><div class="list">${[["SERS基底制备与检测","预习完成率 76% · 安全测试通过率 68%","warn"],["光谱数据采集与分析","数据提交率 92% · 报告提交率 81%",""]].map(x=>`<div class="list-item"><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div>${status(x[2]?"需关注":"正常",x[2])}</div>`).join("")}</div></div>${aiCard("实验导师","SERS 实验安全测试通过率低于目标，建议教师检查易错安全规范并发送复习清单。")}</div>`;
  if(tab==="learning") return learningPage(false);
  if(tab==="issues") return `<div class="grid two-col"><div class="card"><h3>课程异常记录</h3><div class="list">${[[rainFixed()?"雨课堂测验数据已完整同步":"雨课堂测验缺少14名学生数据",rainFixed()?`今天 ${updateTime()} · 已修复`:"今天 10:28 · 待处理",rainFixed()?"":"bad","external-account"],["MOOC进度同步延迟","昨天 16:20 · 已修复","",""],["实验平台名单差异","6月8日 · 已修复","",""]].map(x=>`<div class="list-item clickable" data-drawer="diagnosis" ${x[3]?`data-issue="${x[3]}"`:""}><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div>${status(x[1].includes("已修复")?"已修复":"待处理",x[2])}</div>`).join("")}</div></div>${aiCard("教学诊断员",rainFixed()?"雨课堂测验记录已完整同步，建议持续监测下一次增量同步。":"当前未解决异常会影响 14 名学生的完整学情记录，支持重新同步并创建管理员工单。")}</div>`;
  return `<div class="grid two-col"><div class="card"><h3>当前教学路径</h3><div class="small">第三章 光谱分析方法 · 本周目标：理解 SERS 增强机制并完成实验预习</div><div class="path" style="margin-top:18px">${["MOOC视频","预习测验","课堂讲授","雨课堂互动","实验预习","实验操作","课后练习"].map((x,i)=>`<span>${x}</span>${i<6?"→":""}`).join("")}</div><div class="card-head" style="margin-top:22px"><h3>平台连接摘要</h3><button class="btn ghost" data-page="platforms">管理连接</button></div><div class="list">${platforms.slice(0,4).map((raw,i)=>{const p=platformView(raw);return `<div class="list-item clickable" data-drawer="platform" data-index="${i}"><div>${p.name}</div>${status(p.status,p.tone)}</div>`}).join("")}</div></div>${aiCard("教学编排师","当前教学路径缺少实验前安全测试。建议在“实验预习”与“实验操作”之间增加安全检测任务。")}</div>`;
}
function studentCourseInner() {
  if(state.page==="path") return head("学习路径","教学编排师已将线上、课堂、实验与课后任务组织为连续路径",`<button class="btn primary" data-action="external">继续下一项任务</button>`)
    +`<div class="card"><div class="timeline">${[["课前学习","MOOC视频 · 中国大学MOOC · 已完成",""],["课前学习","预习测验 · 中国大学MOOC · 已同步",""],["课堂学习","雨课堂互动 · 雨课堂 · 已完成",""],["实验实践","实验安全测试 · 实验教学平台 · 40% · 3小时后截止","warn"],["实验实践","实验操作 · 实验教学平台 · 需先完成安全测试",""],["课后巩固","个性化分层练习 · 智融课堂 · 未开始",""]].map(x=>`<div class="time"><b>${x[0]}</b><div class="list-item clickable" data-action="external"><div>${x[1]}</div>${status(x[2]?"优先完成":"进入任务",x[2])}</div></div>`).join("")}</div></div>`;
  if(state.page==="content") return head("课程内容","第三章 光谱分析方法 · 内容按章节、知识点和平台来源统一组织")+`<div class="grid two-col"><div class="card"><h3>知识点目录</h3><div class="list">${["3.1 拉曼散射原理 · 已掌握","3.2 SERS增强机制 · 需要巩固","3.3 纳米基底制备 · 学习中","3.4 光谱数据分析 · 尚未开始"].map((x,i)=>`<div class="list-item clickable" data-page="mastery"><div>${x}</div>${status(i===1?"需要巩固":i===0?"已掌握":"学习中",i===1?"warn":i===0?"":"info")}</div>`).join("")}</div></div>${aiCard("课程规划师","已将 MOOC 视频、雨课堂讲义、实验指导书和智融课堂知识总结关联到当前知识点。")}</div>`;
  if(state.page==="course-tasks") return head("任务与测验",`《${courseName()}》课程内全部跨平台任务`,`<button class="btn ghost" data-page="course">返回课程首页</button>`)+taskTable(`《${courseName()}》任务与测验`);
  if(state.page==="experiment") return head("实验学习",`${courseName()}实验学习 · 周五 14:00 · 化学实验中心 302`,`<button class="btn primary" data-action="external">继续安全测试</button>`)+`<div class="grid two-col"><div class="card"><h3>实验流程</h3><div class="path">${["实验预习","安全检测","实验步骤","实验签到","数据记录","报告提交","实验复盘"].map((x,i)=>`<span>${x}</span>${i<6?"→":""}`).join("")}</div><div class="evidence">安全重点：佩戴护目镜；检查激光防护罩；样品浓度按指导书配置。安全测试当前完成 40%。</div><button class="btn ghost" data-action="data">录入模拟实验数据</button></div>${aiCard("实验导师","第三组数据与前两组差异较大。建议检查样品浓度、检测时间和仪器参数；我只提供排查思路，不会代写实验结论。")}</div>`;
  if(state.page==="mastery") return learningPage();
  if(state.page==="diagnosis") return head("学习诊断","教学诊断员帮助检查任务访问、账号绑定和学习状态同步问题",`<button class="btn primary" data-action="resync" ${state.studentSynced?"disabled":""}>${state.studentSynced?"学习记录已同步":"重新同步学习记录"}</button>`)+aiCard("教学诊断员",state.studentSynced?"MOOC 视频完成状态已同步，当前个人学习记录与原平台一致。":"你已完成 MOOC 视频，但智融课堂仍显示未完成。检查结果：MOOC 学习记录尚未完成最新同步；重新同步只更新任务状态，不会修改原平台成绩。");
  if(state.page==="qa") return head("课程学习助手","系统会根据问题自动匹配学习督导员、实验导师、学情分析师或教学诊断员")+`<div class="grid two-col"><div class="card"><h3>快捷问题</h3><div class="list">${["帮我总结本章重点","解释 SERS 增强机制","帮我安排今天的学习任务","帮我准备实验","为什么任务状态没有更新"].map(x=>`<div class="list-item clickable" data-action="ask"><div>${x}</div><button class="btn ghost">提问</button></div>`).join("")}</div></div>${aiCard("学情分析师","回答将参考《第三章教学PPT》第18页、MOOC视频3.2节和《实验指导书》第6页，并明确标注依据。")}</div>`;
  return genericPage();
}
function teachingPage() {
  const tab=state.tab||"courses";
  const courseList=`<div class="card"><div class="card-head"><h3>全校课程运行抽样列表</h3><span class="small">共 1,286 门，当前展示高关注与近期活跃课程</span></div><div class="grid courses">${adminCourses.map(courseCard).join("")}</div></div>`;
  const classes=`<div class="card"><div class="table-wrap"><table><thead><tr><th>教学班</th><th>课程</th><th>教师</th><th>学生人数</th><th>来源系统</th><th>最近同步</th><th>状态</th></tr></thead><tbody>${[["化学2301","分析化学","王老师","43","教务系统 / 雨课堂",rainFixed()?`今天 ${updateTime()}`:"今天 10:28",rainFixed()?"正常":"名单差异 7 人",rainFixed()?"":"warn"],["化学2302","分析化学","王老师","43","教务系统 / MOOC","今天 10:28","正常",""],["物理2401","大学物理","张老师","56","教务系统 / 学习通","今天 10:12","正常",""],["机械2401","工程制图","刘老师","49","教务系统 / 雨课堂","今天 09:58","任务完成率偏低","warn"]].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td><td>${x[4]}</td><td>${x[5]}</td><td>${status(x[6],x[7])}</td></tr>`).join("")}</tbody></table></div></div>`;
  return head("教学运行","汇聚全校 1,286 门课程、教学班、任务与实验教学运行状态",`<button class="btn primary" data-action="diagnose">启动全局诊断</button>`)+tabs([["courses","课程"],["classes","教学班"],["issues","运行异常"]],tab)+(tab==="issues"?qualityView():tab==="classes"?classes:courseList);
}
function taskTable(title="任务列表") { const rows=[["第三章预习视频","中国大学MOOC","86%","今天 20:00","正常",""],["SERS随堂测验","雨课堂",rainFixed()?"100%":"78%","已截止",rainFixed()?"已同步":"缺少14人",rainFixed()?"":"warn"],["实验安全测试","实验教学平台","68%","明天 14:00","正常",""],...courseTasks().map(x=>[x.name,x.platform,"0%",x.deadline,"待发布","info"])]; return `<div class="card"><div class="card-head"><h3>${title}</h3><span class="small">共 ${rows.length} 项任务</span></div><div class="table-wrap"><table><thead><tr><th>任务名称</th><th>来源平台</th><th>完成率</th><th>截止时间</th><th>同步状态</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${h(x[0])}</td><td>${h(x[1])}</td><td>${h(x[2])}</td><td>${h(x[3])}</td><td>${status(h(x[4]),x[5])}</td></tr>`).join("")}</tbody></table></div></div>`; }
function learningPage(withHead=true) { return (withHead?head(state.role==="student"?"学习画像":"学生学情","基于跨平台证据链识别知识薄弱点与风险学生",`<button class="btn ghost" data-action="report">生成分析报告</button><button class="btn primary" data-action="practice">生成分层练习</button>`):"")
  +`<div class="grid metrics">${metric("MOOC视频完成率","86%","班级均值 82%","learning")}${metric("课堂参与率","91%","本周 +3%","learning")}${metric("测验正确率","54%","需重点提升","learning")}${metric("实验操作通过率","61%","7 组数据异常","learning")}</div><div class="grid two-col"><div class="card"><h3>SERS 增强机制 · 跨平台证据链</h3><div class="list">${[["MOOC视频完成率","86%"],["雨课堂互动参与率","91%"],["随堂测验正确率","54%"],["实验操作通过率","61%"],["课后作业正确率","57%"]].map(x=>`<div class="list-item"><div>${x[0]}</div><strong>${x[1]}</strong></div>`).join("")}</div></div>${aiCard("学情分析师","SERS 增强机制掌握度偏低。测验、实验和作业数据相互印证，建议为 18 名目标学生生成分层练习。")}</div>`; }
function agentsPage() { return head(state.role==="admin"?"AI运行中心":state.role==="student"?"AI学习团队":"AI教学团队","六个专业智能体围绕同一课程数据协同工作",`<button class="btn ghost" data-page="collaboration">查看协作记录</button>`)+`<div class="grid agents">${agents.map((a,i)=>`<div class="card agent-card clickable" data-drawer="agent" data-index="${i}"><div class="ai-title"><div class="agent-icon">AI</div><div><strong>${a[0]}</strong><span>${a[1]}</span></div></div><div class="evidence">${i===5&&rainFixed()?"雨课堂同步修复已验证，当前未发现失败记录":a[2]}</div><div class="card-head"><span class="small">今日处理 ${12+i*7} 次</span>${status(i===5&&rainFixed()?"运行正常":i===5?"诊断中":"持续监测中",i===5&&rainFixed()?"":"info")}</div></div>`).join("")}</div>`; }
function genericPage() {
  if(state.page==="design") return head("教学设计",`围绕《${courseName()}》编排课前、课中、实验与课后连续教学路径`,`<button class="btn ghost" data-action="save-design">保存草稿</button><button class="btn primary" data-action="publish-design">发布教学路径</button>`)
    +`<div class="grid two-col"><div class="card"><h3>教学路径画布</h3>${[["课前学习","MOOC 视频 → 预习测验","中国大学MOOC"],["课中教学","课堂讲授 → 雨课堂互动 → 随堂测试","雨课堂"],["实验实践","实验预习 → 安全测试 → 实验操作","实验教学平台"],["课后巩固","分层练习 → 学习反思","智融课堂"]].map(x=>`<div class="list-item" style="margin-bottom:10px"><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div>${status(x[2],"info")}</div>`).join("")}</div>${aiCard("教学编排师","设计检查发现实验实践阶段需明确安全测试的前置条件；发布前将预览对学生的影响。")}</div>`;
  if(state.page==="teacher-tasks") return head("任务与课堂",`监测《${courseName()}》已发布任务、课堂活动与学生完成情况`,`<button class="btn ghost" data-action="remind">预览提醒</button><button class="btn primary" data-action="create-task">创建任务</button>`)+taskTable("已发布任务与课堂活动");
  if(state.page==="agenda") return head("今日课程","王老师今日共有 2 节课程安排",`<button class="btn ghost" data-page="dashboard">返回工作台</button>`)
    +`<div class="grid two-col"><div class="card"><h3>今日教学安排</h3><div class="timeline"><div class="time"><b>10:00</b><div class="list-item clickable" data-page="course" data-course="仪器分析"><div><strong>《仪器分析》线下课堂</strong><div class="small">理科楼 204 · 化学2303 · 52人</div></div>${status("待开始","info")}</div></div><div class="time"><b>14:00</b><div class="list-item clickable" data-page="experiment" data-course="分析化学"><div><strong>《分析化学》实验教学</strong><div class="small">实验中心 302 · 化学2301 · 43人</div></div>${status("安全测试待确认","warn")}</div></div></div></div>${aiCard("教学编排师","今日两节课程时间无冲突。《分析化学》实验前仍有 8 名学生未通过安全测试。")}</div>`;
  if(state.page==="quality") return head("质量监测","按学院、课程和教学环节持续分析教学质量与课程健康度",`<button class="btn ghost" data-action="report">生成质量报告</button>`)
    +`<div class="grid metrics">${metric("全校课程健康度","86.4 分","较上周 +1.2","quality")}${metric("低健康度课程","18 门","集中在 4 个学院","teaching","issues")}${metric("任务按时完成率","82.7%","较上周 -2.1%","quality")}${metric("实验安全达标率","93.2%","3 门课程低于 70%","quality")}</div><div class="grid two-col"><div class="card"><h3>学院质量概览</h3><div class="list">${[["理学院","健康度 82 · 风险课程 6 门","warn"],["化工学院","健康度 89 · 风险课程 2 门",""],["机械学院","健康度 78 · 风险课程 8 门","warn"],["电信学部","健康度 92 · 风险课程 1 门",""]].map(x=>`<div class="list-item"><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div>${status(x[2]?"需关注":"良好",x[2])}</div>`).join("")}</div></div>${aiCard("学情分析师","机械学院任务按时完成率连续两周下降，主要集中在工程制图与实验实践课程。")}</div>`;
  if(state.page==="users") return head("用户与权限","管理西安交通大学用户身份、组织关系、角色授权与数据访问范围",`<button class="btn ghost" data-action="export-users">导出用户清单</button><button class="btn primary" data-drawer="permission">调整权限</button>`)
    +`<div class="grid metrics">${metric("用户总数","20,104 人","教师 846 · 学生 18,632","users")}${metric("待身份匹配",issueFixed("student-id")?"0 人":"23 人",issueFixed("student-id")?"学号记录已完成匹配":"缺少学号或工号","users")}${metric("权限待审核",`${4+state.permissionRequests} 项`,"批量调整需教务审核","users")}${metric("异常账号",rainFixed()?"0 个":"7 个",rainFixed()?"外部账号绑定正常":"外部账号未绑定","users")}</div><div class="card"><div class="table-wrap"><table><thead><tr><th>用户</th><th>身份</th><th>所属组织</th><th>授权范围</th><th>账号状态</th><th>操作</th></tr></thead><tbody>${[["王老师","教师","理学院","本人课程及教学班","正常",""],["刘敏","学院教务","机械学院","本学院课程与报告","正常",""],["李明","学生","化学2301班","本人课程与学习数据","正常",""],["待匹配账号 YK-2386","学生",issueFixed("student-id")?"化学2301班":"待确认",issueFixed("student-id")?"本人课程与学习数据":"无",issueFixed("student-id")?"已匹配":"身份待匹配",issueFixed("student-id")?"":"warn"]].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td><td>${status(x[4],x[5])}</td><td><a data-drawer="permission">查看权限</a></td></tr>`).join("")}</tbody></table></div></div>`;
  if(state.page==="collaboration") return head("智能体协作记录","查看六个智能体围绕同一问题的真实协同过程",`<button class="btn ghost" data-page="agents">返回AI教学团队</button>`)
    +`<div class="card"><div class="timeline">${[["09:12","学情分析师发现 SERS 知识点掌握度偏低，定位 18 名目标学生"],["09:16","教学编排师生成包含复习、练习与实验提示的补救路径"],["09:20","课程规划师匹配 MOOC 视频、课堂 PPT 与实验指导书"],["09:24","学习督导员生成分层提醒名单，等待教师确认"],["09:31","教师确认发布，学习督导员开始追踪完成情况"],["11:05","学情分析师重新评估，目标学生掌握度平均提升 6%"]].map(x=>`<div class="time"><b>${x[0]}</b><div class="list-item"><div>${x[1]}</div>${status("已完成")}</div></div>`).join("")}</div></div>`;
  if(state.page==="evidence") { const ev=resolveEvidence(state.evidenceAgent,state.evidenceContext), confirmed=!!state.confirmed[state.evidenceContext]; return head(`${state.evidenceAgent} · 分析依据`,`分析对象：${ev.object}　${confirmed?"· 建议已确认":""}`,`<button class="btn ghost" data-action="export-evidence">导出依据</button><button class="btn ghost" data-action="back">返回原界面</button><button class="btn primary" data-action="confirm" ${confirmed?"disabled":""}>${confirmed?"已确认":"确认建议"}</button>`)
    +`<div class="grid two-col"><div class="card"><h3>使用数据与证据</h3><div class="list">${ev.sources.map(x=>`<div class="list-item"><strong>${x[0]}</strong><span>${x[1]}</span></div>`).join("")}</div></div><div class="card"><h3>检查过程</h3><div class="evidence">${ev.process}</div><h3>发现与判断</h3><div class="evidence">${ev.finding}</div><h3>建议操作</h3><div class="evidence">${ev.suggestion}</div></div></div>`; }
  const config={
    tickets:[state.role==="teacher"?"待办中心":state.role==="student"?"消息与反馈":"诊断与工单","集中处理异常、AI建议、审核任务和反馈"],
    resources:["资源汇聚","统一查看来自不同教学平台的课程资源"],
    design:["教学设计","编排课前、课中、实验与课后连续教学路径"],
    tasks:[state.role==="teacher"?"任务与课堂":"学习任务","按教学路径查看并处理来自不同平台的学习活动"],
    experiment:["实验教学",`监测《${courseName()}》实验预习、安全测试、数据提交与报告状态`],
    diagnosis:["课程诊断",`检查《${courseName()}》的平台连接、任务发布、名单与同步状态`]
  }[state.page] || ["功能页面","真实业务流程演示"];
  const rows= state.page==="resources" ? [["光谱分析原理","PPT","雨课堂","待关联第三章"],["SERS增强机制","视频","中国大学MOOC","已加入教学路径"],["实验安全规范","安全测试","实验教学平台","待发布"]]
  :state.page==="tickets" ? [[rainFixed()?"雨课堂测验数据同步已恢复":"雨课堂测验数据同步不完整","教学诊断员","严重",rainFixed()?"已修复":"待处理"],["确认第三章教学路径优化方案","教学编排师","重要","待确认"],["发送实验预习提醒","学习督导员","一般","待发送"],["审核学习通平台重新授权","教学诊断员","重要","待审核"],...roleTickets().map(x=>[x.title,x.source,x.level,x.status])]
  :state.page==="experiment" ? [["SERS基底制备与检测","实验教学平台","安全测试通过率 68%","需关注"],["光谱数据采集与分析","实验教学平台","数据提交率 92%","正常"],["实验报告提交","实验教学平台","本周五 18:00","进行中"]]
  :state.page==="diagnosis" ? [[rainFixed()?"雨课堂测验数据已完整同步":"雨课堂测验缺少14名学生数据","教学诊断员",rainFixed()?`最近同步今天${updateTime()}`:"影响完整学情记录",rainFixed()?"已修复":"待处理"],["MOOC学习进度同步","教学诊断员","最近同步今天10:28","正常"],["实验平台名单校验","教学诊断员","86人一致","正常"]]
  :[["SERS 增强机制巩固练习","智融课堂","今天 18:00","进行中"],["实验安全测试","实验教学平台","明天 14:00","待完成"],["光谱分析预习视频","中国大学MOOC","已完成","已完成"]];
  return head(config[0],config[1],`<button class="btn ghost" data-action="export">导出</button><button class="btn primary" data-action="process-all">处理选中项</button>`)+`<div class="card"><div class="table-wrap"><table><thead><tr><th><input type="checkbox" data-action="select-all" aria-label="选择全部事项"></th><th>事项</th><th>来源</th><th>时间 / 级别</th><th>状态</th><th>操作</th></tr></thead><tbody>${rows.map((x,i)=>{const key=`${state.role}:${state.page}:${i}`,done=!!state.processed[key],resolved=done||["已修复","正常","已完成"].includes(x[3]);return `<tr data-item-key="${key}" data-resolved="${resolved}"><td><input type="checkbox" class="item-select" aria-label="选择${h(x[0])}" ${resolved?"disabled":""}></td><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${status(done?"已处理":x[3],done?"":x[3].includes("待")?"warn":"")}</td><td><a data-drawer="diagnosis" data-read-only="true">查看详情</a>　<a data-action="process-item">${resolved?"查看结果":"立即处理"}</a></td></tr>`}).join("")}</tbody></table></div></div>${state.page==="design"?aiCard("教学编排师","建议在实验预习和实验操作之间增加安全检测，并将课后练习拆分为基础与进阶两层。"):""}`;
}
function drawerView() {
  if(!state.drawer) return "";
  let body="";
  if(state.drawer.type==="platform") { const p=platformAt(state.drawer.index,state.drawer.platformName); body=`<div class="card-head"><div><h3>${p.name}</h3><div class="small">${p.type} · ${state.role==="admin"?"REST API / OAuth 2.0":"由西安交通大学统一接入"}</div></div>${status(p.status,p.tone)}</div><div class="list">${[["认证状态",state.role==="admin"?"授权有效":"学校统一维护"],["授权有效期",state.role==="admin"?"2026-07-18":"无需个人维护"],["同步内容","课程、用户、任务、成绩"],["同步频率","每 10 分钟"],["最近同步",p.sync],["同步成功率",p.rate]].map(x=>`<div class="list-item"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join("")}</div>${p.tone?aiCard("教学诊断员","检测到课堂测验数据同步延迟，原因是 14 名学生尚未完成雨课堂账号绑定。",false):`<div class="evidence">当前平台运行正常，最近一次同步未发现失败记录。</div>`}<div class="actions" style="margin-top:18px">${platformActions()}</div>`; }
  else if(state.drawer.type==="add-platform") body=`<p class="small">${state.role==="admin"?"学校管理员配置学校级接口、认证和同步规则。":"教师从西安交通大学已接入平台中选择外部课程，并关联当前教学班。"}</p>
    <div class="field"><label>${state.role==="admin"?"平台类型":"选择学校已接入平台"}</label><select><option>${state.role==="admin"?"课堂教学工具":"中国大学MOOC"}</option><option>雨课堂</option><option>实验教学平台</option></select></div>
    <div class="field"><label>${state.role==="admin"?"平台名称":"外部课程"}</label><input id="platform-name" value="${state.role==="admin"?"新课堂平台":`${courseName()}（外部在线课程）`}"></div>
    <div class="field"><label>${state.role==="admin"?"接口地址":"关联教学班"}</label><input value="${state.role==="admin"?"https://api.example.edu/v1":"化学2301、化学2302"}"></div>
    <div class="field"><label>认证方式</label><select><option>OAuth 2.0</option><option>API Key</option><option>学校统一身份认证</option></select></div>
    <div class="field"><label>同步内容</label><input value="课程、用户、任务、成绩"></div>
    <div class="actions"><button class="btn ghost" data-action="test">测试连接</button><button class="btn primary" data-action="connect">确认连接并首次同步</button></div>`;
  else if(state.drawer.type==="permission") body=`<div class="field"><label>用户 / 角色</label><input value="学院教务管理员"></div><div class="field"><label>所属组织</label><select><option>理学院</option><option>机械学院</option><option>化工学院</option></select></div><div class="field"><label>数据访问范围</label><select><option>本学院课程与教学报告</option><option>全校只读</option><option>指定课程</option></select></div><div class="field"><label>权限说明</label><input value="课程查看、质量报告、学院异常处置"></div><button class="btn primary" data-action="save-permission" style="width:100%">保存并提交审核</button>`;
  else if(state.drawer.type==="practice") body=`<div class="ai-title"><div class="agent-icon">AI</div><div><strong>学情分析师 · 分层练习方案</strong><span>根据个人跨平台学习证据生成</span></div></div><div class="evidence">目标知识点：SERS 增强机制<br>生成依据：随堂测验正确率 54%、实验操作通过率 61%、课后作业正确率 57%</div><div class="steps">${[["基础巩固","3 题 · 电磁增强机制 · 预计 6 分钟"],["应用辨析","3 题 · 易错概念对比 · 预计 8 分钟"],["实验迁移","2 题 · 参数异常判断 · 预计 6 分钟"]].map((x,i)=>`<div class="step"><b>${i+1}</b><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div></div>`).join("")}</div><div class="evidence">练习仅用于引导复习，不直接提供作业或测验答案。完成后，学情分析师将重新评估知识掌握度。</div><div class="actions"><button class="btn ghost" data-action="close">稍后完成</button><button class="btn primary" data-action="start-practice">开始分层练习</button></div>`;
  else if(state.drawer.type==="create-task") body=`<div class="field"><label>任务名称</label><input id="task-name" value="SERS 增强机制课后巩固"></div><div class="field"><label>教学阶段</label><select id="task-stage"><option>课后巩固</option><option>课前学习</option><option>课中教学</option><option>实验实践</option></select></div><div class="field"><label>发布平台</label><select id="task-platform"><option>智融课堂</option><option>雨课堂</option><option>中国大学MOOC</option><option>实验教学平台</option></select></div><div class="field"><label>截止时间</label><input id="task-deadline" value="周五 20:00"></div><div class="field"><label>关联知识点</label><input value="SERS 增强机制"></div><div class="actions"><button class="btn ghost" data-action="close">取消</button><button class="btn primary" data-action="save-task">保存并加入任务列表</button></div>`;
  else if(state.drawer.type==="search") { const searchableCourses=state.role==="teacher"?courses.filter(c=>c.teacher==="王老师"):courses;body=`<div class="small">搜索关键词：${h(state.drawer.query)}</div><div class="list" style="margin-top:16px">${[...searchableCourses.map(c=>[c.name,`${c.teacher} · ${c.classes}`,"course",c.name]),[rainFixed()?"雨课堂测验数据同步已恢复":"雨课堂测验数据同步不完整",rainFixed()?"教学诊断员 · 已修复":"教学诊断员 · 待处理","tickets",""],["SERS 增强机制","知识点 · 需要巩固","learning",""]].filter(x=>x.join("").includes(state.drawer.query)).map(x=>`<div class="list-item clickable" data-page="${x[2]}" ${x[3]?`data-course="${x[3]}"`:""}><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div><span>进入 →</span></div>`).join("")||`<div class="empty">未找到匹配内容</div>`}</div>`; }
  else if(state.drawer.type==="feedback") body=`<div class="field"><label>问题类型</label><select><option>功能使用问题</option><option>数据同步问题</option><option>产品建议</option><option>其他反馈</option></select></div><div class="field"><label>问题描述</label><input id="feedback-text" placeholder="请描述遇到的问题或建议"></div><div class="field"><label>联系方式（选填）</label><input placeholder="校内邮箱或工号 / 学号"></div><div class="evidence">系统会自动附带当前角色、页面和操作时间，不会上传课程文件或敏感数据。</div><button class="btn primary" data-action="submit-feedback" style="width:100%">提交反馈</button>`;
  else if(state.drawer.type==="activity") body=`<div class="card-head"><div class="small">记录当前浏览器中的关键操作，便于演示审计与问题复盘。</div><button class="btn ghost" data-action="export-activity">导出日志</button></div><div class="list">${state.activityLog.length?state.activityLog.map(x=>`<div class="list-item"><div><strong>${x.action} · ${x.target}</strong><div class="small">${x.user}（${x.role}）· ${x.time}</div></div>${status(x.result,x.result.includes("待")?"warn":"")}</div>`).join(""):`<div class="empty">暂无操作记录</div>`}</div>`;
  else if(state.drawer.type==="approval") body=`<div class="evidence"><strong>${state.drawer.title}</strong><br>${state.drawer.description}</div><div class="list">${state.drawer.impacts.map(x=>`<div class="list-item"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join("")}</div><div class="evidence">此操作将写入操作日志。涉及批量通知、权限修改或全量同步时，系统会保留执行人、影响范围与结果。</div><div class="actions"><button class="btn ghost" data-action="close">取消</button><button class="btn primary" data-action="approve-execute">确认执行</button></div>`;
  else if(state.drawer.type==="external") body=`<div class="evidence"><strong>即将打开外部平台</strong><br>${state.drawer.target}</div><div class="list"><div class="list-item"><span>身份认证</span><strong>使用学校统一身份认证</strong></div><div class="list-item"><span>完成状态</span><strong>完成后自动同步回智融课堂</strong></div><div class="list-item"><span>数据范围</span><strong>仅同步当前课程任务状态</strong></div></div><div class="actions"><button class="btn ghost" data-action="close">取消</button><button class="btn primary" data-action="open-external">确认打开</button></div>`;
  else { const a=state.drawer.type==="agent"?agents[state.drawer.index]:agents[5]; const key=evidenceKey(a[0]), ev=resolveEvidence(a[0],key), issue=qualityIssues[state.drawer.issue], fixed=state.drawer.issue?issueFixed(state.drawer.issue):state.repaired, readOnly=state.drawer.readOnly&&!issue; body=`${aiCard(a[0],readOnly?"诊断检查已完成，当前对象运行正常，未发现需要修复的问题。":issue?`${issue.title}：${fixed?issue.fixed:issue.finding}`:a[2],false)}<div class="list" style="margin-top:16px">${[["检查对象",readOnly?"当前业务对象与最近操作结果":issue?issue.title:ev.object],["检查过程",readOnly?"检查配置与授权 → 核验最近操作 → 比对状态记录 → 确认结果":issue?"校验教务系统主数据 → 比对外部平台记录 → 检查身份与字段映射 → 生成修复方案":ev.process],["发现问题",readOnly?"未发现需要修复的问题":fixed?"相关异常已修复，等待持续验证":issue?.finding||ev.finding],["建议操作",readOnly?"保持当前配置并持续监测":fixed?"持续监测下一次同步结果":issue?.suggestion||ev.suggestion]].map(x=>`<div class="list-item"><div><strong>${x[0]}</strong><div class="small">${x[1]}</div></div></div>`).join("")}</div><div class="actions" style="margin-top:18px">${agentDetailActions(a[0],key)}</div>`; }
  return `<div class="drawer-backdrop" data-action="close"><aside class="drawer"><div class="drawer-head"><h2>${state.drawer.type==="add-platform"?"添加新平台":state.drawer.type==="practice"?"生成分层练习":state.drawer.type==="create-task"?"创建课程任务":state.drawer.type==="search"?"全局搜索结果":state.drawer.type==="feedback"?"帮助与反馈":state.drawer.type==="activity"?"操作记录":state.drawer.type==="approval"?"执行预览":state.drawer.type==="external"?"外部平台跳转":"详情与操作"}</h2><button class="close" data-action="close">×</button></div>${body}</aside></div>`;
}
function render() {
  if(!state.loggedIn) return loginView();
  let content;
  if(state.page==="dashboard") content=dashboard();
  else if(state.page==="platforms") content=platformsPage();
  else if(state.page==="courses") content=coursesPage();
  else if(state.page==="course") content=coursePage();
  else if(state.role==="student" && ["path","content","course-tasks","experiment","mastery","qa","diagnosis"].includes(state.page)) content=studentCourseInner();
  else if(state.page==="teaching") content=teachingPage();
  else if(state.page==="learning") content=learningPage();
  else if(state.page==="agents") content=agentsPage();
  else content=genericPage();
  shell(content);
}
function exportCurrentData(){
  if(state.page==="platforms"&&state.tab==="sync") return downloadText("智融课堂-跨平台同步日志.csv",csv([["同步任务","来源平台","数据类型","开始时间","成功数量","失败数量","状态"],["课堂测验增量同步","雨课堂","测验成绩",rainFixed()?updateTime():"10:28",rainFixed()?"2160":"2146",rainFixed()?"0":"14",rainFixed()?"同步成功":"部分失败"],["课程名单同步","教务系统","用户与教学班","10:20","18632","0","同步成功"],["线上学习进度","中国大学MOOC","学习进度","10:10","8462","0","同步成功"],["实验数据同步","实验教学平台","实验数据","09:48","1282","0","同步成功"]]),"text/csv;charset=utf-8");
  if(state.page==="resources") return downloadText("分析化学-资源汇聚清单.csv",csv([["资源名称","类型","来源平台","使用状态"],["光谱分析原理","PPT","雨课堂","待关联第三章"],["SERS增强机制","视频","中国大学MOOC","已加入教学路径"],["实验安全规范","安全测试","实验教学平台","待发布"]]),"text/csv;charset=utf-8");
  if(state.page==="tickets") return downloadText("智融课堂-待办与工单.csv",csv([["事项","来源智能体","级别","状态"],[rainFixed()?"雨课堂测验数据同步已恢复":"雨课堂测验数据同步不完整","教学诊断员","严重",rainFixed()?"已修复":state.processed[`${state.role}:tickets:0`]?"已处理":"待处理"],["确认第三章教学路径优化方案","教学编排师","重要",state.processed[`${state.role}:tickets:1`]?"已处理":"待确认"],["发送实验预习提醒","学习督导员","一般",state.processed[`${state.role}:tickets:2`]?"已处理":"待发送"],["审核学习通平台重新授权","教学诊断员","重要",state.processed[`${state.role}:tickets:3`]?"已处理":"待审核"],...roleTickets().map((x,i)=>[x.title,x.source,x.level,state.processed[`${state.role}:tickets:${i+4}`]?"已处理":x.status])]),"text/csv;charset=utf-8");
  return downloadText(`智融课堂-${state.page}-数据.csv`,csv([["页面","角色","导出时间","说明"],[state.page,roles[state.role].label,new Date().toLocaleString(),"按当前页面与状态导出"]]),"text/csv;charset=utf-8");
}
function exportUsers(){
  downloadText("西安交通大学-用户与权限清单.csv",csv([["用户","身份","所属组织","授权范围","账号状态"],["王老师","教师","理学院","本人课程及教学班","正常"],["刘敏","学院教务","机械学院","本学院课程与报告","正常"],["李明","学生","化学2301班","本人课程与学习数据","正常"],["待匹配账号 YK-2386","学生",issueFixed("student-id")?"化学2301班":"待确认",issueFixed("student-id")?"本人课程与学习数据":"无",issueFixed("student-id")?"已匹配":"身份待匹配"]]),"text/csv;charset=utf-8");
}
function exportReport(){
  const title=state.role==="admin"?(state.page==="quality"?"西安交通大学教学质量监测报告":"西安交通大学教学运行报告"):state.role==="teacher"?`王老师《${courseName()}》学情分析报告`:"李明个人学习报告";
  const body=state.role==="admin"?`## 核心指标\n- 本学期开课：1,286 门\n- 活跃教师：846 人\n- 数据同步成功率：${rainFixed()?"99.8%":"98.6%"}\n- 异常课程：${rainFixed()?"22":"23"} 门\n\n## 重点发现\n- 机械学院任务按时完成率连续两周下降。\n- 3 门实验课程安全测试通过率低于 70%。\n- 雨课堂同步异常：${rainFixed()?"已修复并等待验证":"待处理"}。\n\n## 建议行动\n1. 通知相关学院复核运行异常。\n2. 对低健康度课程启动专项诊断。\n3. 持续验证平台同步修复结果。`:state.role==="teacher"?`## 课程概况\n- 课程：${courseName()}\n- 教学班：${activeCourse().classes}\n- 学生人数：${activeCourse().students}\n- 课程健康度：${courseView(activeCourse()).health} 分\n\n## 学情发现\n- SERS 随堂测验正确率：54%\n- 风险学生：${activeCourse().risk} 人\n- 实验安全测试通过率：68%\n\n## 教学建议\n1. 增加实验前安全测试前置条件。\n2. 为目标学生发布分层练习。\n3. 持续追踪跨平台同步状态。`:`## 本周表现\n- 本周任务完成率：78%\n- MOOC 视频完成率：100%\n- 随堂测试正确率：55%\n- 课后练习正确率：60%\n\n## 当前薄弱项\n- SERS 增强机制需要巩固。\n- 实验安全测试尚未完成。\n\n## 下周建议\n1. 每天安排 10 分钟错题复习。\n2. 实验前完成安全测试与预习。\n3. 完成个性化分层练习。`;
  downloadText(`${title}.md`,`# ${title}\n\n生成时间：${new Date().toLocaleString()}\n\n${body}\n`,"text/markdown;charset=utf-8");
}
function exportEvidence(){ const ev=resolveEvidence(state.evidenceAgent,state.evidenceContext);downloadText(`${state.evidenceAgent}-分析依据.md`,`# ${state.evidenceAgent} · 分析依据\n\n## 分析对象\n${ev.object}\n\n## 使用数据与证据\n${ev.sources.map(x=>`- **${x[0]}**：${x[1]}`).join("\n")}\n\n## 检查过程\n${ev.process}\n\n## 发现与判断\n${ev.finding}\n\n## 建议操作\n${ev.suggestion}\n`,"text/markdown;charset=utf-8");}
function openApproval(kind,title,description,impacts){ state.drawer={type:"approval",kind,title,description,impacts};render(); }
function exportActivity(){ downloadText("智融课堂-操作日志.csv",csv([["时间","角色","操作人","操作","对象","结果"],...state.activityLog.map(x=>[x.time,x.role,x.user,x.action,x.target,x.result])]),"text/csv;charset=utf-8"); }
document.addEventListener("click",e=>{
  const role=e.target.closest("[data-role]"); if(role){state.role=role.dataset.role;render();return;}
  const page=e.target.closest("[data-page]"); if(page){if(page.dataset.course)state.selectedCourse=page.dataset.course;go(page.dataset.page,page.dataset.tab||"");return;}
  const tab=e.target.closest("[data-tab-go]"); if(tab){state.tab=tab.dataset.tabGo;render();return;}
  const a=e.target.closest("[data-action]"); if(!a)return;
  const action=a.dataset.action;
  if(action==="close" && a.classList.contains("drawer-backdrop") && e.target.closest(".drawer")) return;
  if(action==="login"){const account=document.querySelector("#account")?.value.trim(),password=document.querySelector("#password")?.value,captcha=document.querySelector("#captcha")?.value.trim().toUpperCase();if(!account||!password){toast("请输入账号和密码");return;}if(captcha!=="ZR66"){toast("验证码错误，请输入 ZR66");return;}state.loggedIn=true;state.page="dashboard";render();setTimeout(()=>toast(`登录成功，已进入${roles[state.role].label}`),0);}
  else if(action==="sso"){state.loggedIn=true;state.page="dashboard";render();setTimeout(()=>toast("统一身份认证成功"),0);}
  else if(action==="logout"){state.loggedIn=false;state.page="dashboard";render();}
  else if(action==="close"){state.drawer=null;render();}
  else if(action==="sync-all"){openApproval("sync-all","立即同步全部平台","将按当前课程或学校管理范围重新拉取平台增量数据，并复核失败记录。",[["执行范围",state.role==="admin"?"西安交通大学全部已接入平台":`《${courseName()}》已关联平台`],["预计任务","4 个同步任务"],["数据保护","不覆盖原平台成绩"]]);}
  else if(action==="resync"){const issue=state.drawer?.issue,platformCard=a.closest(".platform-card"),drawerPlatform=state.drawer?.type==="platform"?platformAt(state.drawer.index,state.drawer.platformName).name:"",platformName=platformCard?.dataset.platformName||platformCard?.querySelector("h3")?.textContent?.trim()||drawerPlatform,target=issue?qualityIssues[issue].title:(platformName||(state.role==="student"?"个人学习记录":"雨课堂同步异常"));if(issue)state.repairedIssues[issue]=true;else if(platformName==="雨课堂"||(!platformName&&state.role==="admin"))state.repaired=true;else if(state.role==="student")state.studentSynced=true;logAction(issue||platformName==="雨课堂"?"执行修复":"重新同步",target,issue||platformName==="雨课堂"?"已修复":"同步成功");state.drawer=null;render();setTimeout(()=>toast(`${target}状态已更新`),0);}
  else if(action==="resync-task"){const issue=a.dataset.issue,target=a.dataset.syncTarget||"同步任务";if(issue)state.repairedIssues[issue]=true;logAction("重新同步",target,issue?"已修复":"同步成功");render();setTimeout(()=>toast(`${target}重新同步完成，状态已更新`),0);}
  else if(action==="connect"){const platform=document.querySelector("#platform-name")?.value||"新教学平台",course=state.role==="teacher"?state.selectedCourse:"";if(!state.connectedPlatforms.some(x=>x.name===platform&&x.role===state.role&&x.course===course))state.connectedPlatforms.push({name:platform,role:state.role,course});logAction("连接平台",platform,"已连接");state.drawer=null;render();setTimeout(()=>toast("连接测试成功，已开放同步内容与字段映射配置"),0);}
  else if(action==="diagnose"){const platformIndex=state.drawer?.type==="platform"?state.drawer.index:+(a.closest(".platform-card")?.dataset.index??-1),platformName=state.drawer?.type==="platform"?platformAt(state.drawer.index,state.drawer.platformName).name:a.closest(".platform-card")?.dataset.platformName||"",isRain=platformName==="雨课堂"||platformIndex===2;state.drawer={type:"diagnosis",index:5,issue:isRain?"external-account":"",readOnly:!isRain||rainFixed(),platformName};render();}
  else if(action==="ticket"){const id=refId("ZR"),target=state.drawer?.issue?qualityIssues[state.drawer.issue].title:"当前诊断事项",visibleRoles=state.role==="teacher"?["teacher","admin"]:[state.role];state.createdTickets.push({id,visibleRoles,title:`${target} · ${id}`,source:"教学诊断员",level:"重要",status:"待处理"});logAction("创建工单",target,"待处理");state.drawer=null;render();setTimeout(()=>toast(`管理员工单 ${id} 已创建，并已加入诊断与工单`),0);}
  else if(action==="practice"){state.drawer={type:"practice"};render();}
  else if(action==="external"){const target=a.closest(".list-item,.platform-card")?.querySelector("strong,h3")?.textContent?.trim()||"当前课程对应的原平台任务";state.drawer={type:"external",target};render();}
  else if(action==="plan"){toast("学习督导员已生成今日学习计划：安全测试 → MOOC视频 → 分层练习");}
  else if(action==="data"){toast("模拟实验数据已保存，实验导师正在检查异常参数");}
  else if(action==="ask"){toast("已匹配合适的智能体，并附上课程资料参考依据");}
  else if(action==="evidence"){state.evidenceAgent=a.dataset.agent||"教学诊断员";state.evidenceContext=a.dataset.context||evidenceKey(state.evidenceAgent);rememberAndGo("evidence");}
  else if(action==="back"){goBack();}
  else if(action==="export"){exportCurrentData();logAction("导出数据",currentPageLabel());toast("文件已生成并开始下载");}
  else if(action==="export-users"){exportUsers();logAction("导出清单","用户与权限");toast("用户与权限清单已生成并开始下载");}
  else if(action==="export-evidence"){exportEvidence();logAction("导出分析依据",state.evidenceAgent);toast("分析依据文件已生成并开始下载");}
  else if(action==="export-activity"){exportActivity();toast("操作日志已生成并开始下载");}
  else if(action==="save-permission"){openApproval("permission","提交权限调整审核","权限变更不会立即生效，将进入教务权限审核流程。",[["角色","学院教务管理员"],["所属组织","理学院"],["访问范围","本学院课程与教学报告"]]);}
  else if(action==="save-design"){logAction("保存草稿",`《${courseName()}》教学设计`,"草稿已保存");toast("教学设计草稿已保存");}
  else if(action==="publish-design"){openApproval("publish-design",`发布《${courseName()}》教学路径`,"发布后，课程任务与前置条件将同步到已关联平台。",[["影响学生",`${activeCourse().students} 名`],["关联平台","4 个"],["教学任务","9 项"]]);}
  else if(action==="remind"){openApproval("remind","发送课程学习提醒","将按任务紧急度向未完成学生发送差异化提醒。",[["提醒对象","21 名学生"],["重点提醒","8 名持续拖延学生"],["通知渠道","站内消息与原平台通知"]]);}
  else if(action==="approve-execute"){const d=state.drawer;if(d.kind==="sync-all")state.repaired=true;if(d.kind==="publish-design")state.confirmed["teacher:design:published"]=true;if(d.kind==="remind")state.confirmed["teacher:remind:sent"]=true;if(d.kind==="permission")state.permissionRequests++;logAction("确认执行",d.title,d.kind==="permission"?"等待审核":"已完成");state.drawer=null;render();setTimeout(()=>toast(d.kind==="permission"?"权限调整已提交审核，审核前不会生效":"操作已执行，相关状态与操作记录已更新"),0);}
  else if(action==="open-external"){const target=state.drawer.target;logAction("打开外部平台",target,"已跳转");state.drawer=null;render();setTimeout(()=>toast(`已通过统一身份认证模拟打开：${target}`),0);}
  else if(action==="create-task"){state.drawer={type:"create-task"};render();}
  else if(action==="save-task"){const name=document.querySelector("#task-name")?.value.trim(),platform=document.querySelector("#task-platform")?.value||"智融课堂",deadline=document.querySelector("#task-deadline")?.value.trim();if(!name||!deadline){toast("请填写任务名称和截止时间");return;}state.createdTasks.push({name,platform,deadline,role:state.role,course:state.selectedCourse});logAction("创建任务",name,"已加入任务列表");state.drawer=null;render();setTimeout(()=>toast(`任务“${name}”已加入《${courseName()}》任务列表`),0);}
  else if(action==="start-practice"){logAction("开始分层练习","SERS 增强机制","进行中");state.drawer=null;render();setTimeout(()=>toast("分层练习已开始：共 8 题，预计 20 分钟"),0);}
  else if(action==="confirm"){const card=a.closest("[data-ai-key]"),key=a.dataset.confirmKey||card?.dataset.aiKey||state.evidenceContext||`${state.role}:${state.page}`;state.confirmed[key]=true;logAction(state.role==="student"?"采纳学习建议":"确认AI建议",state.evidenceAgent||currentPageLabel());render();setTimeout(()=>toast(state.role==="student"?"学习建议已采纳，已加入个人学习计划":"建议已确认，状态和操作日志已更新"),0);}
  else if(action==="process-item"){const row=a.closest("[data-item-key]"),key=row?.dataset.itemKey;if(row?.dataset.resolved==="true"){state.drawer={type:"diagnosis",index:5,readOnly:true};render();return;}if(row)state.processed[key]=true;logAction("处理事项",row?.querySelectorAll("td")?.[1]?.textContent?.trim()||currentPageLabel());render();setTimeout(()=>toast("事项已处理，列表状态已更新"),0);}
  else if(action==="select-all"){const checked=a.checked;document.querySelectorAll(".item-select:not(:disabled)").forEach(box=>box.checked=checked);}
  else if(action==="process-all"){const selected=[...document.querySelectorAll(".item-select:checked")].map(box=>box.closest("[data-item-key]"));if(!selected.length){toast("请先勾选需要处理的事项");return;}selected.forEach(row=>state.processed[row.dataset.itemKey]=true);logAction("批量处理",`${currentPageLabel()} ${selected.length} 项`);render();setTimeout(()=>toast(`已处理选中的 ${selected.length} 项事项`),0);}
  else if(action==="filter"){document.querySelector("#course-search")?.focus();toast("可按课程名称、教师、教学班或运行状态筛选");}
  else if(action==="report"){exportReport();logAction("生成报告",currentPageLabel());toast("报告已生成并开始下载");}
  else if(action==="test"){toast("连接测试成功，接口响应 186ms");}
  else if(action==="help"){state.drawer={type:"feedback"};render();}
  else if(action==="submit-feedback"){const text=document.querySelector("#feedback-text")?.value.trim();if(!text){toast("请先填写问题描述");return;}const id=refId("ZR-FB");logAction("提交反馈",text.slice(0,24),"待处理");state.drawer=null;render();setTimeout(()=>toast(`反馈 ${id} 已提交，可在消息通知中查看进度`),0);}
  else if(action==="reset-demo"){if(!window.confirm("确定恢复初始演示数据吗？已处理状态和新增任务将被清除。"))return;localStorage.removeItem("zhirong-demo-state");state.confirmed={};state.processed={};state.repaired=false;state.repairedIssues={};state.studentSynced=false;state.permissionRequests=0;state.createdTasks=[];state.createdTickets=[];state.activityLog=[];state.pendingTickets=0;state.connectedPlatforms=[];render();setTimeout(()=>toast("演示数据已恢复为初始状态"),0);}
  else {toast("操作已完成，状态已更新");}
});
document.addEventListener("click",e=>{
  if(e.target.closest("[data-action],[data-page],[data-tab-go],[data-role]")) return;
  const d=e.target.closest("[data-drawer]"); if(d){state.drawer={type:d.dataset.drawer,index:+(d.dataset.index||0),issue:d.dataset.issue||"",readOnly:d.dataset.readOnly==="true",platformName:d.dataset.platformName||""};render();}
});
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"&&!state.loggedIn&&!state.drawer){document.querySelector('[data-action="login"]')?.click();return;}
  if(e.key==="Enter"&&e.target.id==="global-search"){const query=e.target.value.trim();if(query){state.drawer={type:"search",query};render();}}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();document.querySelector("#global-search")?.focus();}
  if(e.key==="Escape"&&state.drawer){state.drawer=null;render();}
});
document.addEventListener("change",e=>{
  if(e.target.id==="course-status"){state.courseStatus=e.target.value;render();return;}
  if(e.target.id!=="context-filter")return;
  if(state.role==="admin"){go("teaching");setTimeout(()=>toast(`已切换至${e.target.value}教学运行视图`),0);}
  else {state.selectedCourse=e.target.value;go("course");setTimeout(()=>toast(`已切换课程：${e.target.value}`),0);}
});
document.addEventListener("input",e=>{
  if(e.target.id!=="course-search")return;
  const value=e.target.value;
  clearTimeout(window.courseSearchTimer);
  window.courseSearchTimer=setTimeout(()=>{state.courseQuery=value.trim();render();document.querySelector("#course-search")?.focus();},180);
});
render();

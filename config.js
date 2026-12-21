/**
 * 港GO 无料互换登记站 · 配置文件
 * 直接在 GitHub 上编辑本文件并提交，GitHub Pages 会自动重新部署。
 * - 改 status：
 *     "available" -> 开放互换
 *     "wip"       -> 打样中 · 意向预约
 *     "soldout"   -> 已换完（表单中将禁用勾选）
 * - 改限量：
 *     limit         -> 该款式总登记上限（填 0 表示不限量）
 *     claimedOffset -> 手动调整已占名额：线下先留 N 张填正数（如 2），有人取消想释放名额填负数（如 -1）
 * - 重置云端计数：
 *     把 counterNamespace 末尾版本号改掉（例如 v1 -> v2），所有款式云端计数会从 0 重新开始。
 * - 激活 FormSubmit 后，可把邮件里给的随机 hash 填到 formSubmitEmail 隐藏真实邮箱。
 * - 如需写入 Google 表格 / 飞书 / Cloudflare Worker，把接口地址填到 webhookUrl 即可优先使用。
 */
window.SITE_CONFIG = {
  organizer: "Matey",
  eventTitle: "MyGO!!!!! 9th LIVE「つなぎ目の向こうに」",
  eventSubtitle: "香港還想編 · 2027.01.03 19:00 · ASIAWORLD-EXPO HALL 5 // HKG",
  coordinates: "22°19'17\"N 113°56'37\"E",
  formSubmitEmail: "neriahgogay21@gmail.com",
  webhookUrl: "https://script.google.com/macros/s/AKfycbxTmAC3ZiEkFHBlD9Zqeo8ECYFDsQmEs7NRO8myxxlNrbav3CbcdfZI5e6a7dHVhYl2/exec",
  counterNamespace: "matey-ace.github.io-mygo-hkg09-v1",
  githubRepo: "Matey-ace/mygo-hkg-muryo",
  organizerContactNote: "提交后请留意私信/好友申请，或复制回执信息直接联系 Matey",
  meetupSlots: [
    "1.3 off会",
    "1.3 外场"
  ],
  items: [
    {
      id: "anon",
      name: "千早爱音",
      romaji: "CHIHAYA ANON",
      memberColor: "#F39AB0",
      finish: "蓝板 × 沉金/银",
      status: "available",
      statusLabel: "开放互换",
      limit: 10,
      claimedOffset: 0,
      frontImg: "assets/anon_front.jpg",
      backImg: "assets/anon_back.jpg",
      desc: "深蓝阻焊、白色丝印线稿、沉金罗盘与可撕票根孔位。"
    },
    {
      id: "tomori",
      name: "高松灯",
      romaji: "TAKAMATSU TOMORI",
      memberColor: "#77BBDD",
      finish: "青板 × 玫瑰金",
      status: "available",
      statusLabel: "开放互换",
      limit: 10,
      claimedOffset: 0,
      frontImg: "assets/tomori_front.jpg",
      backImg: "assets/tomori_back.jpg",
      desc: "青色阻焊、白色丝印线稿、玫瑰金「迷子でも進め」与罗盘。"
    },
    {
      id: "rana",
      name: "要乐奈",
      romaji: "KANAME RĀNA",
      memberColor: "#77DD77",
      finish: "藏青 × 沉金",
      status: "wip",
      statusLabel: "打样中 · 意向预约",
      limit: 5,
      claimedOffset: 0,
      frontImg: "assets/rana_front.jpg",
      backImg: "assets/rana_back.jpg",
      desc: "藏青阻焊配沉金「抹茶パフェ」，目前仍在打样中，可先登记互换意向，实物以最终成品为准。"
    }
  ]
};

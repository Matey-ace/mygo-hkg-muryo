# 港GO 无料互换登记站 · MyGO!!!!! 9th LIVE PCB 票根

用于 **MyGO!!!!! 9th LIVE「つなぎ目の向こうに」香港還想編（2027.01.03）** 的 PCB 票根无料展示与互换登记静态站点，托管在 GitHub Pages。

- 线上网址：`https://matey-ace.github.io/mygo-hkg-muryo/`
- 仓库地址：`https://github.com/Matey-ace/mygo-hkg-muryo`

---

## 首次使用必做（1 分钟激活邮件收单）

站点默认使用免费的 [FormSubmit](https://formsubmit.co/) 接收登记表单，无需服务器和注册账号：

1. 打开线上网址 `https://matey-ace.github.io/mygo-hkg-muryo/`，自己填一次测试登记并点击「提交互换登记」。
2. 前往邮箱 `neriahgogay21@gmail.com` 查收来自 **FormSubmit** 的激活邮件（若未看到请检查垃圾邮件箱），点击里面的确认链接完成激活。
3. **强烈建议**：激活邮件里会提供一串随机 hash 地址（形如 `a1b2c3d4e5...`），在 GitHub 网页打开 `config.js`，把 `formSubmitEmail` 的值替换成这串 hash，即可在公开仓库里隐藏真实邮箱。

之后每一次有人登记，都会直接以表格邮件发到你的邮箱。如果对方所处网络无法直连 FormSubmit，页面仍会自动生成登记回执票根，提供「一键复制登记信息」及备用提交入口。

---

## 限量与自动停收规则

当前默认名额：

| 款式 | 上限 | 满额效果 |
| --- | --- | --- |
| 千早爱音（蓝板 × 沉金/银） | **10 张** | 卡片「已约满」、选择按钮与表单勾选自动变灰禁用 |
| 高松灯（青板 × 玫瑰金） | **10 张** | 卡片「已约满」、选择按钮与表单勾选自动变灰禁用 |
| 要乐奈（藏青 × 沉金 · 打样中） | **5 张** | 卡片「已约满」、选择按钮与表单勾选自动变灰禁用 |

- 计数通过免费公开的 [Abacus Counter API](https://abacus.jasoncameron.dev/) 实时共享，提交前还会再拉取一次最新余量，防止超额登记。
- 当三款全部达到上限时，底部「提交互换登记」按钮也会自动变灰并暂停接收登记。

### 如何调整上限 / 手动微调余量 / 清零重置

直接打开 GitHub 上的 [`config.js`](config.js) 点铅笔图标修改并提交即可自动更新：

- **修改上限**：调整对应款式的 `limit`（填 `0` 表示不限量）。
- **线下预留或取消释放**：调整 `claimedOffset`
  - 比如线下已留出 2 张，填 `2`；
  - 比如有人取消了 1 张想把名额放回去，填 `-1`。
- **云端计数清零重来**：把 `counterNamespace` 末尾版本号改掉（例如 `v1` 改为 `v2`）。
- **直接强制停换某款**：把 `status` 改为 `"soldout"`。

---

## 进阶（可选）：自动写入 Google 表格并由表格强一致限流

如果你想把所有登记集中存到 Google 表格里管理，并用表格行数作为权威计数：

1. 新建一张 Google Sheet，点菜单 **扩展程序 → Apps Script**。
2. 粘贴下面的代码并保存：

```javascript
function doGet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var rows = sheet.getDataRange().getValues();
  var counts = { anon: 0, tomori: 0, rana: 0 };
  for (var i = 1; i < rows.length; i++) {
    var ids = String(rows[i][2] || "");
    if (ids.indexOf("千早爱音") >= 0) counts.anon++;
    if (ids.indexOf("高松灯") >= 0) counts.tomori++;
    if (ids.indexOf("要乐奈") >= 0) counts.rana++;
  }
  return ContentService.createTextOutput(JSON.stringify({ counts: counts }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var d = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["编号", "时间", "款式", "圈名/CN", "平台", "联系方式", "交换无料", "面交时段", "备注"]);
  }
  sheet.appendRow([
    d.code || "", d.submittedAt || "", (d.itemNames || []).join("、"),
    d.cn || "", d.contactPlatform || "", d.contactId || "",
    d.offerItem || "", d.meetupSlot || "", d.notes || ""
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. 点击 **部署 → 新建部署 → 类型选「Web 应用」**，谁可以访问选 **任何人**，复制生成的 Web 应用 URL。
4. 把该 URL 填入 `config.js` 的 `webhookUrl` 字段并提交，站点就会优先从表格读取计数并写入新登记。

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

## 日常改余量 / 停换 / 加联系方式

不需要重新搭建，直接在 GitHub 网页打开 [`config.js`](config.js) 点铅笔图标编辑并提交（Commit），GitHub Pages 会自动在约 1 分钟内更新：

- **修改某款状态**：修改对应条目的 `status` 和 `statusLabel`
  - `"available"`：开放互换
  - `"wip"`：打样中 · 意向预约
  - `"soldout"`：已换完（表单会自动禁用勾选）
- **修改面交时段**：编辑 `meetupSlots` 数组。
- **修改联系方式提示**：编辑 `organizerContactNote`。

---

## 进阶（可选）：自动写入 Google 表格

如果你想把所有登记集中存到一张 Google 表格里管理：

1. 新建一张 Google Sheet，点菜单 **扩展程序 → Apps Script**。
2. 粘贴下面的代码并保存：

```javascript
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
4. 把该 URL 填入 `config.js` 的 `webhookUrl` 字段并提交，站点就会优先写入 Google 表格。

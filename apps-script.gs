/**
 * 港GO 无料互换登记站 · Google 表格后端（Apps Script）
 * 部署方式：
 * 1. 新建 Google 表格，打开 扩展程序 -> Apps Script
 * 2. 用本文件全部内容替换 Code.gs 并保存
 * 3. 部署 -> 新建部署 -> 类型选「Web 应用」
 *    - 执行身份：我（Me）
 *    - 谁可以访问：任何人（Anyone）
 * 4. 复制生成的 Web 应用 URL（https://script.google.com/macros/s/.../exec），填入 config.js 的 webhookUrl
 *
 * 管理说明：
 * - 删掉某一行，或将最后一列「状态」改为「已取消」/「作废」/「取消」，都会自动释放对应名额。
 */

var LIMITS = {
  anon: 12,
  tomori: 10,
  rana: 5
};

var ID_TO_NAME = {
  anon: "千早爱音",
  tomori: "高松灯",
  rana: "要乐奈"
};

var HEADERS = [
  "编号",
  "提交时间",
  "想换款式",
  "款式ID",
  "圈名/CN",
  "联系平台",
  "联系方式",
  "交换无料",
  "面交场次",
  "备注",
  "状态"
];

function ensureHeader_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#11243E");
    headerRange.setFontColor("#F0F4FA");
    sheet.setFrozenRows(1);
  }
}

function computeCounts_(sheet) {
  var counts = { anon: 0, tomori: 0, rana: 0 };
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return counts;

  var rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var status = String(row[10] || "").trim();
    if (status === "已取消" || status === "作废" || status === "取消") {
      continue;
    }

    var nameStr = String(row[2] || "");
    var idStr = String(row[3] || "");
    var matched = {};

    if (idStr.trim()) {
      var parts = idStr.split(/[,，、\s]+/);
      for (var j = 0; j < parts.length; j++) {
        var pid = parts[j].trim();
        if (counts.hasOwnProperty(pid)) matched[pid] = true;
      }
    }

    if (Object.keys(matched).length === 0) {
      if (nameStr.indexOf("千早爱音") >= 0) matched.anon = true;
      if (nameStr.indexOf("高松灯") >= 0) matched.tomori = true;
      if (nameStr.indexOf("要乐奈") >= 0) matched.rana = true;
    }

    Object.keys(matched).forEach(function (k) {
      counts[k] = (counts[k] || 0) + 1;
    });
  }
  return counts;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  ensureHeader_(sheet);
  return jsonResponse_({
    ok: true,
    counts: computeCounts_(sheet),
    limits: LIMITS
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    ensureHeader_(sheet);

    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    var d = JSON.parse(raw);

    var rawIds = Array.isArray(d.itemIds) ? d.itemIds : [];
    var itemIds = [];
    for (var i = 0; i < rawIds.length; i++) {
      var id = String(rawIds[i] || "").trim();
      if (id && itemIds.indexOf(id) === -1 && LIMITS.hasOwnProperty(id)) {
        itemIds.push(id);
      }
    }

    if (itemIds.length === 0) {
      return jsonResponse_({
        ok: false,
        error: "invalid_items",
        message: "未检测到有效款式选择",
        counts: computeCounts_(sheet)
      });
    }

    var currentCounts = computeCounts_(sheet);
    var fullItems = [];
    for (var k = 0; k < itemIds.length; k++) {
      var key = itemIds[k];
      if ((currentCounts[key] || 0) >= LIMITS[key]) {
        fullItems.push(key);
      }
    }

    if (fullItems.length > 0) {
      var fullNames = fullItems.map(function (id) {
        return (ID_TO_NAME[id] || id) + "（上限 " + LIMITS[id] + " 张）";
      }).join("、");
      return jsonResponse_({
        ok: false,
        error: "full",
        fullItems: fullItems,
        counts: currentCounts,
        message: fullNames + " 已达到登记上限，不再接受登记"
      });
    }

    var itemNames = Array.isArray(d.itemNames) && d.itemNames.length > 0
      ? d.itemNames
      : itemIds.map(function (id) { return ID_TO_NAME[id] || id; });

    sheet.appendRow([
      String(d.code || ""),
      String(d.submittedAt || new Date().toLocaleString("zh-CN", { hour12: false })),
      itemNames.join("、"),
      itemIds.join(","),
      String(d.cn || ""),
      String(d.contactPlatform || ""),
      String(d.contactId || ""),
      String(d.offerItem || ""),
      String(d.meetupSlot || ""),
      String(d.notes || ""),
      "待确认"
    ]);

    return jsonResponse_({
      ok: true,
      code: String(d.code || ""),
      counts: computeCounts_(sheet)
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: "server_error",
      message: err && err.message ? err.message : String(err)
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_e) {}
  }
}

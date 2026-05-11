var telegramUrl = "https://api.telegram.org/bot" + token;

function doPost(e) {
  var contents = JSON.parse(e.postData.contents);
  var chatId = contents.message.chat.id;
  var text = contents.message.text;

  // handle help.
  if (text.startsWith("/help")) handleHelp(text, chatId);

  // handle mua.
  if (text.startsWith("/mua")) handleBuy(text, chatId);
  if (text.startsWith("/mn")) handleBuyNow(text, chatId);
  if (text.startsWith("/um")) handleUpdateBuy(text, chatId);
  if (text.startsWith("/lm")) handleList(text, chatId);
  if (text.startsWith("/rm")) handleRemoveTransaction(text, chatId);

  // handle bán.
  if (text.startsWith("/ban")) handleSale(text, chatId);
  if (text.startsWith("/bn")) handleSaleNow(text, chatId);
  if (text.startsWith("/ub")) handleUpdateSale(text, chatId);
  if (text.startsWith("/lb")) handleList(text, chatId);
  if (text.startsWith("/rb")) handleRemoveTransaction(text, chatId);

  // handle menu.
  if (text.startsWith("/menu")) handleShowMenu(text, chatId);
  if (text.startsWith("/menua")) handleAddMenu(text, chatId);
  if (text.startsWith("/menuu")) handleUpdateMenu(text, chatId);
  if (text.startsWith("/menur")) handleRemoveMenu(text, chatId);

  // handle lãi.
  if (text.startsWith("/lai")) handleProfit(text, chatId);
}

function handleHelp(text, chatId) {
  // syntax: /help
  if (!text.startsWith("/help")) return;

  const msg = "<b>Danh sách cú pháp:</b>\n\n" +

    "/help - hiển thị danh sách hỗ trợ.\n\n" +

    "<b>MUA VÀO</b>\n" +
    "/mua <code>[Ngày] [Tên SP] [SL] [Giá]</code> - thêm sản phẩm mua vào theo thời gian\n" +
    "/mn <code>[Tên SP] [SL] [Giá]</code> - thêm sản phẩm mua vào hôm nay\n" +
    "/um <code>[ID] [Ngày] [Tên SP] [SL] [Giá]</code> - cập nhật lại sản phẩm mua theo ID\n" +
    "/lm <code>[Tháng/Năm]</code> - show sheet của tab mua theo thời gian\n" +
    "/rm <code>[Tháng/Năm] [ID SP]</code> - xoá sản phẩm bán theo ID\n\n" +

    "<b>BÁN RA</b>\n" +
    "/ban <code>[Ngày] [ID SP] [SL] [Phi Ship]</code> - thêm sản phẩm bán ra theo thời gian\n" +
    "/bn <code>[ID SP] [SL] [Phi Ship]</code> - thêm sản phẩm bán ra hôm nay\n" +
    "/ub <code>[ID] [Ngày] [ID SP] [SL] [Phi Ship]</code> - cập nhật lại sản phẩm bán theo ID\n" +
    "/lb <code>[Tháng/Năm]</code> - show sheet của tab bán theo thời gian\n" +
    "/rb <code>[Tháng/Năm] [ID SP]</code> - xoá sản phẩm bán theo ID\n\n" +

    "<b>MENU</b>\n" +
    "/menu - Xem menu\n" +
    "/menua <code>[Tên SP] [Giá]</code> - thêm sản phẩm trong menu\n" +
    "/menuu <code>[ID] [Tên SP] [Giá]</code> - cập nhật lại sản phẩm trong menu theo ID\n" +
    "/menur <code>[ID]</code> - xoá sản phẩm trong menu theo ID\n\n" +

    "<b>BÁO CÁO LỢI NHUẬN</b>\n" +
    "/lai <code>[Tháng/Năm]</code> - liệt kê lãi theo tháng\n\n" +
    "<i>Lưu ý: Nếu không nhập <b>năm</b> hoặc <b>tháng</b>, hệ thống tự lấy <b>năm</b> hoặc <b>tháng</b> hiện tại.</i>";

  sendMessage(chatId, msg);
}

function handleRemoveTransaction(text, chatId) {
  const isMua = text.startsWith("/rm");
  const isBan = text.startsWith("/rb");

  if (!isMua && !isBan) return;

  const parts = text.trim().split(/\s+/);
  // Cú pháp: /rm 3/2026 15
  if (parts.length < 3) {
    const cmd = isMua ? "/rm" : "/rb";
    return sendMessage(chatId, `⚠️ Cú pháp: <code>${cmd} [Tháng/Năm] [ID]</code>`);
  }

  try {
    const rawDate = parts[1];
    const id = parts[2];
    const formattedDate = normalizeMonthYear(rawDate); // Sử dụng hàm chuẩn hóa đã viết

    const type = isMua ? "Mua" : "Ban";
    const sheetName = `${type}_Thang_${formattedDate}`;

    removeDataById(sheetName, id, chatId);

  } catch (e) {
    sendMessage(chatId, "❌ Lỗi: " + e.message);
  }
}

function removeDataById(sheetName, id, chatId) {
  const ss = SpreadsheetApp.openById(sheetId);
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet) return sendMessage(chatId, `❌ Không tìm thấy tab: ${sheetName}`);

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return sendMessage(chatId, "Tab hiện đang trống, không có gì để xóa.");

  // Lấy toàn bộ cột A (ID)
  const idColumn = sheet.getRange(1, 1, lastRow, 1).getValues();
  let rowIndex = -1;

  for (let i = 0; i < idColumn.length; i++) {
    if (idColumn[i][0].toString() === id.toString()) {
      rowIndex = i + 1;
      break;
    }
  }

  if (rowIndex !== -1) {
    sheet.deleteRow(rowIndex); // Xóa hẳn dòng
    sendMessage(chatId, `✅ <b>Đã xóa thành công!</b>\nTab: ${sheetName}\nID: ${id}`);
  } else {
    sendMessage(chatId, `❓ Không tìm thấy ID ${id} trong tab ${sheetName}`);
  }
}

function handleRemoveMenu(text, chatId) {
  if (!text.startsWith("/menur")) return;

  const parts = text.trim().split(/\s+/); // Tách theo 1 hoặc nhiều khoảng trắng
  if (parts.length < 2) return sendMessage(chatId, "⚠️ Cú pháp: <code>/menur [ID]</code>");

  const id = parts[1];
  const ss = SpreadsheetApp.openById(sheetId);
  const sheet = ss.getSheetByName("Menu");

  if (!sheet) return sendMessage(chatId, "❌ Không tìm thấy tab Menu");

  const lastRow = sheet.getLastRow();
  const idData = sheet.getRange(1, 7, lastRow, 1).getValues(); // Tìm ID ở cột G
  let rowIndex = -1;

  for (let i = 0; i < idData.length; i++) {
    if (idData[i][0].toString() === id.toString()) {
      rowIndex = i + 1;
      break;
    }
  }

  if (rowIndex !== -1) {
    sheet.deleteRow(rowIndex);
    sendMessage(chatId, `✅ <b>Đã xóa khỏi Menu!</b>\nID sản phẩm: ${id}`);
    handleShowMenu("/menu", chatId);
  } else {
    sendMessage(chatId, `❓ ID ${id} không tồn tại trong Menu.`);
  }
}

function handleUpdateMenu(text, chatId) {
  if (!text.startsWith("/menuu")) return;

  const parts = text.trim().split(/\s+/); // Tách theo 1 hoặc nhiều khoảng trắng
  if (parts.length < 4) {
    return sendMessage(chatId, "⚠️ Cú pháp: <code>/menuu [ID] [Tên SP] [Giá]</code>");
  }

  try {
    const id = parts[1];
    const price = parts[parts.length - 1];
    const name = parts.slice(2, parts.length - 1).join(" ");

    const ss = SpreadsheetApp.openById(sheetId);
    const sheet = ss.getSheetByName("Menu");
    const lastRow = sheet.getLastRow();

    // Lấy toàn bộ cột G để tìm ID
    const idData = sheet.getRange(1, 7, lastRow, 1).getValues();
    let rowIndex = -1;

    for (let i = 0; i < idData.length; i++) {
      if (idData[i][0].toString() === id.toString()) {
        rowIndex = i + 1;
        break;
      }
    }

    if (rowIndex === -1) {
      return sendMessage(chatId, `❌ Không tìm thấy sản phẩm có ID ${id} trong Menu.`);
    }

    // Cập nhật lại cột G, H, I
    sheet.getRange(rowIndex, 7, 1, 3).setValues([[id, name, price]]);

    sendMessage(chatId, `✅ <b>Đã cập nhật Menu</b>\nID: ${id}\nTên mới: ${name}\nGiá mới: ${Number(price).toLocaleString()}đ`);

    handleShowMenu("/menu", chatId);
  } catch (e) {
    sendMessage(chatId, "❌ Lỗi: " + e.message);
  }
}

function handleAddMenu(text, chatId) {
  if (!text.startsWith("/menua")) return;

  const parts = text.trim().split(/\s+/); // Tách theo 1 hoặc nhiều khoảng trắng
  if (parts.length < 3) {
    return sendMessage(chatId, "⚠️ Cú pháp: /menua <code>[Tên SP] [Giá]</code>");
  }

  try {
    const price = parts[parts.length - 1];
    const name = parts.slice(1, parts.length - 1).join(" ");

    const ss = SpreadsheetApp.openById(sheetId);
    const sheet = ss.getSheetByName("Menu");

    // Tìm ID lớn nhất hiện tại ở cột G để tạo ID mới
    const lastRow = sheet.getLastRow();
    let nextId = 1;
    if (lastRow >= 2) {
      const lastId = sheet.getRange(lastRow, 7).getValue(); // Cột G là 7
      nextId = (parseInt(lastId) || 0) + 1;
    }

    // Ghi vào dòng mới tại cột G, H, I
    sheet.getRange(lastRow + 1, 7, 1, 3).setValues([[nextId, name, price]]);

    sendMessage(chatId, `✅ <b>Đã thêm vào Menu</b>\nID: ${nextId}\nSP: ${name}\nGiá: ${Number(price).toLocaleString()}đ`);

    handleShowMenu("/menu", chatId);
  } catch (e) {
    sendMessage(chatId, "❌ Lỗi: " + e.message);
  }
}

function handleUpdateSale(text, chatId) {
  if (!text.startsWith("/ub")) return;

  const parts = text.trim().split(/\s+/); // Tách theo 1 hoặc nhiều khoảng trắng
  // Cú pháp yêu cầu 5 phần tử: lệnh, id_ban, ngày, id_sp, sl, ?phi ship
  if (parts.length < 5) {
    return sendMessage(chatId, "⚠️ Cú pháp: /ub <code>[ID] [Ngày] [ID SP] [SL] ?[Phi Ship]</code>");
  }

  try {
    const idBan = parts[1];
    const dateStr = parts[2];
    const product = getProductInfo(parts[3]);
    const quantity = parts[4];
    const shipFee = parts?.[5] || 0;

    // 1. Xác định ngày tháng để tìm đúng Tab
    const dateObj = parseSmartDate(dateStr);
    const month = dateObj.getMonth() + 1;
    const year = dateObj.getFullYear();
    const sheetName = "Ban_Thang_" + month + "/" + year;

    // 2. Gọi hàm cập nhật
    const result = updateSaleById(sheetName, idBan, dateObj, product.name, quantity, shipFee);

    // 3. Gửi thông báo kết quả
    sendMessage(chatId, result);

  } catch (e) {
    sendMessage(chatId, "❌ Lỗi: " + e.message);
  }
}

function updateSaleById(sheetName, idBan, dateObj, productName, quantity, shipFee) {
  const ss = SpreadsheetApp.openById(sheetId);
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet) return "❌ Không tìm thấy tab: " + sheetName;

  const lastRow = sheet.getLastRow();
  const data = sheet.getRange(1, 1, lastRow, 2).getValues(); // Lấy cột A (ID) và cột B
  let rowIndex = -1;

  // Tìm dòng có ID Bán khớp (Cột A)
  for (let i = 0; i < data.length; i++) {
    if (data[i][0].toString() === idBan.toString()) {
      rowIndex = i + 1;
      break;
    }
  }

  if (rowIndex === -1) return `❌ Không tìm thấy mã giao dịch ${idBan} trong tab ${sheetName}`;

  sheet.getRange(rowIndex, 2, 1, 4).setValues([[
    dateObj,
    productName,
    quantity,
    shipFee
  ]]);

  return `✅ Đã cập nhật ID ${idBan} thành công!`;
}

function handleUpdateBuy(text, chatId) {
  if (!text.startsWith("/um")) return;

  const parts = text.trim().split(/\s+/); // Tách theo 1 hoặc nhiều khoảng trắng
  // Cú pháp: /um [ID] [Ngày] [Tên_SP] [SL] [Giá]
  // Tổng cộng phải có 6 phần tử (tính cả lệnh)
  if (parts.length < 6) {
    return sendMessage(chatId, "⚠️ Sai cú pháp! \n/um <code>[ID] [Ngày] [Tên SP] [SL] [Giá]</code>\n");
  }

  try {
    const id = parts[1];
    const dateStr = parts[2];
    const quantity = parts[parts.length - 2];
    const price = parts[parts.length - 1];

    // Ghép các phần ở giữa lại thành tên sản phẩm (phòng trường hợp tên có khoảng trắng)
    const productName = parts.slice(3, parts.length - 2).join(" ");

    // 1. Xử lý ngày tháng để tìm Tab
    const dateObj = parseSmartDate(dateStr); // Dùng hàm parse ngày bạn đã có
    const month = dateObj.getMonth() + 1;
    const year = dateObj.getFullYear();
    const sheetName = "Mua_Thang_" + month + "/" + year;

    // 2. Thực hiện cập nhật
    const status = updateDataBuyById(sheetName, id, dateObj, productName, quantity, price);

    sendMessage(chatId, status);

  } catch (e) {
    sendMessage(chatId, "❌ Lỗi: " + e.message);
  }
}

function updateDataBuyById(sheetName, id, dateObj, productName, quantity, price) {
  const ss = SpreadsheetApp.openById(sheetId);
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet) return "❌ Không tìm thấy tab: " + sheetName;

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return "❌ Tab hiện không có dữ liệu để cập nhật.";

  // Lấy toàn bộ cột ID (Cột A)
  const idColumn = sheet.getRange(1, 1, lastRow, 1).getValues();
  let rowIndex = -1;

  // Tìm dòng có ID khớp
  for (let i = 0; i < idColumn.length; i++) {
    if (idColumn[i][0].toString() === id.toString()) {
      rowIndex = i + 1; // +1 vì mảng bắt đầu từ 0, Sheet bắt đầu từ 1
      break;
    }
  }

  if (rowIndex === -1) return `❌ Không tìm thấy ID ${id} trong tab ${sheetName}`;

  sheet.getRange(rowIndex, 1, 1, 5).setValues([[
    id,
    dateObj,
    productName,
    quantity,
    price,
  ]]);

  return `✅ Đã cập nhật ID ${id} thành công!`;
}

function handleList(text, chatId) {
  const isMua = text.startsWith("/lm");
  const isBan = text.startsWith("/lb");

  if (!isMua && !isBan) return;

  const parts = text.trim().split(/\s+/); // Tách theo 1 hoặc nhiều khoảng trắng
  const type = isMua ? "Mua" : "Ban";

  try {
    // 1. Chuẩn hóa tháng/năm để tìm tab (Ví dụ: "3" -> "3/2026")
    const rawDate = parts[1];
    const formattedDate = normalizeMonthYear(rawDate);

    // Tên tab của bạn: Mua_Thang_3/2026
    const targetSheetName = type + "_Thang_" + formattedDate;

    // 2. Lấy link
    const url = getSheetUrlByName(targetSheetName);

    if (url) {
      const msg = `<b>Danh sách ${isMua ? "mua" : "bán"} tháng ${formattedDate}</b>\n\n` +
        `Bạn có thể xem chi tiết tại đây:\n` +
        `<a href="${url}">Nhấn để mở Tab ${targetSheetName}</a>`;
      sendMessage(chatId, msg);
    } else {
      sendMessage(chatId, `❌ Không tìm thấy dữ liệu cho tab: ${targetSheetName}`);
    }

  } catch (e) {
    sendMessage(chatId, "⚠️ Sai cú pháp.");
  }
}

function handleProfit(text, chatId) {
  // syntax: /lai <Tháng/Năm>
  // 1. Kiểm tra lệnh (không phân biệt chữ hoa thường và khoảng trắng)
  if (!text.toLowerCase().startsWith("/lai")) return;

  const parts = text.trim().split(/\s+/); // Tách theo 1 hoặc nhiều khoảng trắng
  if (parts.length < 2) {
    sendMessage(chatId, "⚠️ Cú pháp: <code>/lai [Tháng/Năm]</code>");
    return;
  }

  try {
    const rawInput = parts[1]; // "3" hoặc "3/2026"
    const formattedDate = normalizeMonthYear(rawInput); // Trả về "3/2026"

    // 2. Tìm trong tab Tien_Loi
    const ss = SpreadsheetApp.openById(sheetId);
    const sheet = ss.getSheetByName("Tien_Loi");
    if (!sheet) return sendMessage(chatId, "❌ Không tìm thấy tab Tien_Loi");

    const data = sheet.getDataRange().getValues(); // Lấy toàn bộ bảng
    let found = false;

    for (let i = 1; i < data.length; i++) {
      let cellValue = data[i][0];
      let dateInSheet = "";

      // Kiểm tra nếu ô đó là đối tượng Date thực sự của Google
      if (cellValue instanceof Date) {
        dateInSheet = (cellValue.getMonth() + 1) + "/" + cellValue.getFullYear();
      } else {
        dateInSheet = cellValue.toString().trim();
      }

      if (dateInSheet === formattedDate) {
        const mua = (data[i][1] || 0).toLocaleString();
        const ban = (data[i][2] || 0).toLocaleString();
        const lai = (data[i][3] || 0).toLocaleString();

        const msg = `<b>BÁO CÁO ${formattedDate}</b>\n` +
          `───────────\n` +
          `Tiền mua: ${mua}đ\n` +
          `Tiền bán: ${ban}đ\n` +
          `Tiền lời: <b>${lai}đ</b>`;

        sendMessage(chatId, msg);
        found = true;
        break;
      }
    }

    if (!found) {
      sendMessage(chatId, `❓ Không tìm thấy dữ liệu cho tháng ${formattedDate}`);
    }

  } catch (e) {
    sendMessage(chatId, "❌ Lỗi hệ thống: " + e.message);
  }
}

function handleShowMenu(text, chatId) {
  if (text.trim() !== "/menu") return; // Dùng trim() để tránh khoảng trắng thừa

  try {
    // Đảm bảo sheetId đã được khai báo toàn cục, nếu chưa hãy dán ID vào đây
    const ss = SpreadsheetApp.openById(sheetId);
    const sheet = ss.getSheetByName("Menu");

    if (!sheet) {
      return sendMessage(chatId, "❌ Không tìm thấy tab Menu");
    }

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return sendMessage(chatId, "Menu hiện đang trống (chưa có dữ liệu).");
    }

    const data = sheet.getRange(2, 7, lastRow, 3).getValues();

    let table = "<b>DANH MỤC SẢN PHẨM</b>\n";
    table += "<pre>";
    table += "ID| Tên Sản Phẩm         | Giá\n";
    table += "--|----------------------|-----\n";

    for (let i = 1; i < data.length; i++) {
      // Kiểm tra nếu cả dòng (ID và Tên) đều trống thì bỏ qua dòng này
      if (!data[i][0] && !data[i][1]) continue;

      // Ép kiểu dữ liệu an toàn hơn
      let id = (data[i][0] || "").toString().padEnd(2, ' ');
      let name = (data[i][1] || "Không tên").toString();
      let price = (data[i][2] !== "" && data[i][2] !== undefined) ? data[i][2].toLocaleString() : "0";

      // Cắt tên nếu dài quá 22 ký tự
      if (name.length > 22) name = name.substring(0, 20) + "..";

      // Sử dụng padEnd cẩn thận với tiếng Việt (tiếng Việt có dấu đôi khi làm lệch cột)
      name = name.padEnd(22, ' ');

      table += `${id}|${name}|${price}\n`;
    }
    table += "</pre>";

    sendMessage(chatId, table);

  } catch (error) {
    sendMessage(chatId, "⚠️ Có lỗi xảy ra khi đọc Menu.");
  }
}

function handleBuyNow(text, chatId) {
  // syntax: /mn <Ten SP> <SL> <Gia>
  if (!text.startsWith("/mn")) return;
  const parts = text.trim().split(/\s+/); // [/mn, Hop dung sua chua, 1, 30000]
  if (parts.length < 4) {
    sendMessage(chatId, "⚠️ Thiếu thông tin! Cú pháp: <code>/mn [Ten SP] [SL] [Gia]</code>");
    return;
  }

  try {
    const dateObj = new Date();
    const productName = parts.slice(1, parts.length - 2).join(" ");
    const quantity = parts[parts.length - 2];
    const price = parts[parts.length - 1];

    const sheet = getOrCreateSheet('Mua', dateObj.getMonth(), dateObj.getFullYear());
    // Gọi hàm ghi dữ liệu thông minh thay vì appendRow
    const newId = saveDataBuy(sheet, dateObj, productName, quantity, price);

    sendMessage(chatId, `✅ <b>Đã ghi mua (ID: ${newId})</b>\nSản Phẩm: ${productName}\nSố Lượng: ${quantity}\nGiá: ${price}`);
  } catch (err) {
    sendMessage(chatId, "❌ Lỗi cú pháp! Vui lòng dùng: /mn [Ten SP] [SL] [Gia]");
  }
}

function handleBuy(text, chatId) {
  // syntax: /mua <Ngay> <Ten SP> <SL> <Gia>
  if (!text.startsWith("/mua")) return;
  const parts = text.trim().split(/\s+/); // [/mua, 2/3, Hop dung sua chua, 1, 30000]
  if (parts.length < 5) {
    sendMessage(chatId, "⚠️ Thiếu thông tin! Cú pháp: <code>/mua [Ngay] [Ten SP] [SL] [Gia]</code>");
    return;
  }

  try {
    const dateObj = parseSmartDate(parts[1]);
    const productName = parts.slice(2, parts.length - 2).join(" ");
    const quantity = parts[parts.length - 2];
    const price = parts[parts.length - 1];

    const sheet = getOrCreateSheet('Mua', dateObj.getMonth(), dateObj.getFullYear());
    // Gọi hàm ghi dữ liệu thông minh thay vì appendRow
    const newId = saveDataBuy(sheet, dateObj, productName, quantity, price);

    sendMessage(chatId, `✅ <b>Đã ghi mua (ID: ${newId})</b>\nSản Phẩm: ${productName}\nSố Lượng: ${quantity}\nGiá: ${price}`);
  } catch (err) {
    sendMessage(chatId, "❌ Lỗi cú pháp! Vui lòng dùng: /mua [Ngay] [Ten SP] [SL] [Gia]");
  }
}

function handleSaleNow(text, chatId) {
  // syntax: /bn <ID SP> <SL> <Ship Fee>
  if (!text.startsWith("/bn")) return;
  const parts = text.trim().split(/\s+/); // [/bn, ID123, 10, ?10000]
  if (parts.length < 3) {
    sendMessage(chatId, "⚠️ Thiếu thông tin! Cú pháp: <code>/bn [ID SP] [SL] [Ship Fee]</code>");
    return;
  }

  try {
    const dateObj = new Date();
    const productId = parts[1];
    const product = getProductInfo(productId);
    const quantity = parts[2];
    const shipFee = parts?.[3] || 0;

    const sheet = getOrCreateSheet('Ban', dateObj.getMonth(), dateObj.getFullYear());

    // Gọi hàm ghi dữ liệu thông minh thay vì appendRow
    const newId = saveDataSale(sheet, dateObj, product.name, quantity, shipFee);

    sendMessage(chatId, `✅ <b>Đã ghi bán (ID: ${newId})</b>\nSản Phẩm: ${product.name}\nSố Lượng: ${quantity}\nPhí Ship: ${shipFee}`);
  } catch (err) {
    sendMessage(chatId, "❌ Lỗi cú pháp! Vui lòng dùng: bn [ID SP] [SL] [Ship Fee]");
  }
}

function handleSale(text, chatId) {
  // syntax: /ban <Ngay> <ID SP> <SL> <Ship Fee>

  if (!text.startsWith("/ban")) return;
  const parts = text.trim().split(/\s+/); // [/ban, 2/3, ID123, 10, ?10000]
  if (parts.length < 4) {
    sendMessage(chatId, "⚠️ Thiếu thông tin! Cú pháp: <code>/ban [Ngay] [ID SP] [SL] [Ship Fee]</code>");
    return;
  }

  try {
    const dateObj = parseSmartDate(parts[1]);
    const productId = parts[2];
    const product = getProductInfo(productId);
    const quantity = parts[3];
    const shipFee = parts?.[4] || 0;

    const sheet = getOrCreateSheet('Ban', dateObj.getMonth(), dateObj.getFullYear());

    // Gọi hàm ghi dữ liệu thông minh thay vì appendRow
    const newId = saveDataSale(sheet, dateObj, product.name, quantity, shipFee);

    sendMessage(chatId, `✅ <b>Đã ghi bán (ID: ${newId})</b>\nSản Phẩm: ${product.name}\nSố Lượng: ${quantity}\nPhí Ship: ${shipFee}`);
  } catch (err) {
    sendMessage(chatId, "❌ Lỗi cú pháp! Vui lòng dùng: ban [Ngay] [ID SP] [SL] [Ship Fee]");
  }
}

function getSheetUrlByName(sheetName) {
  const ss = SpreadsheetApp.openById(sheetId);
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet) return null;

  // Lấy ID của Spreadsheet và GID của Tab
  const ssId = ss.getId();
  const gid = sheet.getSheetId();

  // Tạo link trực tiếp
  return `https://docs.google.com/spreadsheets/d/${ssId}/edit#gid=${gid}`;
}

function normalizeMonthYear(input) {
  const now = new Date();
  const currentYear = now.getFullYear();

  // 1. Chuyển tất cả dấu "-" thành "/" để dễ xử lý và tách chuỗi
  // Ví dụ: "3-2026" -> "3/2026"
  let cleanInput = input.toString().replace(/-/g, '/').trim();

  let parts = cleanInput.split('/');
  let month = parseInt(parts[0]);
  let year;

  // 2. Kiểm tra tính hợp lệ của tháng
  if (isNaN(month) || month < 1 || month > 12) {
    throw new Error("Tháng không hợp lệ (phải từ 1-12)");
  }

  // 3. Xử lý năm
  if (parts.length === 1 || !parts[1]) {
    // Chỉ nhập tháng (vd: "3") -> Lấy năm hiện tại
    year = currentYear;
  } else {
    // Nhập tháng/năm hoặc tháng-năm (vd: "3/2026" hoặc "3/26")
    year = parseInt(parts[1]);

    // Xử lý nếu người dùng nhập năm viết tắt (vd: 26 -> 2026)
    if (year < 100) {
      year += 2000;
    }
  }
  return month + "/" + year;
}

function findFirstEmptyRow(sheet) {
  // Giả sử cột A (cột ID) là cột bắt buộc phải có dữ liệu
  // Chúng ta lấy dữ liệu cột A để tìm dòng nào chưa có ID thì ghi vào đó
  const values = sheet.getRange("A1:A" + sheet.getMaxRows()).getValues();
  for (let i = 0; i < values.length; i++) {
    if (values[i][0] == "") {
      return i + 1; // Trả về số dòng (vị trí index + 1)
    }
  }
  return sheet.getLastRow() + 1;
}

function saveDataBuy(sheet, dateObj, productName, quantity, price) {
  const row = findFirstEmptyRow(sheet);

  // 1. Tự động tính ID (Lấy ID dòng trên + 1)
  let lastId = 0;
  if (row > 2) { // Nếu không phải dòng tiêu đề
    lastId = sheet.getRange(row - 1, 1).getValue(); // Giả sử ID ở cột A (cột 1)
  }
  const newId = (Number(lastId) || 0) + 1;

  // 2. Ghi dữ liệu vào các cột tương ứng (Cột B, C, D, E)
  // [Ngày, Tên SP, Số lượng, Giá]
  // Lưu ý: Các cột chứa công thức bạn đã fill sẵn (ví dụ cột E, F) sẽ tự nhảy kết quả
  sheet.getRange(row, 2, 1, 4).setValues([[dateObj, productName, quantity, price]]);

  return newId;
}

function saveDataSale(sheet, dateObj, productName, quantity, shipFee) {
  const row = findFirstEmptyRow(sheet);

   // 1. Tự động tính ID (Lấy ID dòng trên + 1)
  let lastId = 0;
  if (row > 2) { // Nếu không phải dòng tiêu đề
    lastId = sheet.getRange(row - 1, 1).getValue(); // Giả sử ID ở cột A (cột 1)
  }
  const newId = (Number(lastId) || 0) + 1;

  // 2. Ghi dữ liệu vào các cột tương ứng (Cột B, C, D, E)
  // [Ngày ,Tên SP, Số lượng, phí ship]
  // Lưu ý: Các cột chứa công thức bạn đã fill sẵn (ví dụ cột F) sẽ tự nhảy kết quả
  sheet.getRange(row, 2, 1, 4).setValues([[dateObj, productName, quantity, shipFee]]);

  return newId;
}

function getProductInfo(productId) {
  const ss = SpreadsheetApp.openById(sheetId);
  const menuSheet = ss.getSheetByName("Menu");
  if (!menuSheet) return null;

  // Lấy toàn bộ dữ liệu vùng Menu (ví dụ A2:C100)
  const data = menuSheet.getRange("G3:I" + menuSheet.getLastRow()).getValues();

  // Duyệt qua từng dòng để tìm ID khớp
  for (let i = 0; i < data.length; i++) {
    if (data[i][0].toString() == productId.toString()) {
      return {
        name: data[i][1],  // Cột B
        price: data[i][2]  // Cột C
      };
    }
  }
  return null; // Không tìm thấy
}

function parseSmartDate(dateStr) {
  const now = new Date();
  let parts = dateStr.split('/');
  let day = parseInt(parts[0]);
  let month = parts[1] ? parseInt(parts[1]) - 1 : now.getMonth();
  let year = parts[2] ? parseInt(parts[2]) : now.getFullYear();

  // Nếu người dùng nhập năm 2 chữ số (vd: 26 -> 2026)
  if (year < 100) year += 2000;

  return new Date(year, month, day);
}

function getOrCreateSheet(type, month, year) {
  var ss = SpreadsheetApp.openById(sheetId);
  const sheetName = type + "_Thang_" + (month + 1) + "/" + year;
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    // Tìm tab mẫu để clone (ví dụ tab gần nhất hoặc tab có tên 'Template_Ban')
    const templateName = type === "Ban" ? "Ban_Template" : "Mua_Template";
    const template = ss.getSheetByName(templateName) || ss.getSheets()[0];

    sheet = template.copyTo(ss).setName(sheetName);
    // Xóa dữ liệu cũ ở tab mới nếu cần, chỉ giữ lại header
    // sheet.getRange("A2:Z").clearContent(); 
  }
  return sheet;
}

// Hàm gửi tin nhắn phản hồi về Telegram
function sendMessage(chatId, text) {
  const data = {
    method: "post",
    payload: {
      method: "sendMessage",
      chat_id: String(chatId),
      text: text,
      parse_mode: "HTML"
    }
  };
  UrlFetchApp.fetch(telegramUrl + "/", data);
}

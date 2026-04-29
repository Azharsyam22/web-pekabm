const SHEET_NAME = "Registrations";
const SHARED_SECRET = ""; // isi sama dengan GOOGLE_SHEET_SECRET (boleh dikosongkan jika tidak pakai secret)
const SPREADSHEET_ID = ""; // opsional: isi jika script tidak bound ke spreadsheet
const FONT_FAMILY = "Poppins";
const HEADER_BG = "#0f4c81";
const HEADER_TEXT = "#ffffff";
const BORDER_COLOR = "#d6dee8";
const STATUS_ACC_BG = "#dcfce7";
const STATUS_ACC_TEXT = "#166534";
const STATUS_PENDING_BG = "#fef3c7";
const STATUS_PENDING_TEXT = "#92400e";

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    if (SHARED_SECRET && payload.secret !== SHARED_SECRET) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: "Unauthorized secret" })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const columns = Array.isArray(payload.columns) ? payload.columns : [];
    const rows = Array.isArray(payload.rows) ? payload.rows : [];

    const sheet = getOrCreateSheet_();
    sheet.setTabColor(HEADER_BG);
    const existingFilter = sheet.getFilter();
    if (existingFilter) {
      existingFilter.remove();
    }

    // Bersihkan semua isi agar snapshot data selalu sama dengan admin panel.
    // Style utama akan dipasang ulang di bawah.
    sheet.clear();
    sheet.clearConditionalFormatRules();

    if (columns.length > 0) {
      sheet.getRange(1, 1, 1, columns.length).setValues([columns]);
      const headerRange = sheet.getRange(1, 1, 1, columns.length);
      headerRange
        .setFontWeight("bold")
        .setFontFamily(FONT_FAMILY)
        .setFontSize(11)
        .setFontColor(HEADER_TEXT)
        .setBackground(HEADER_BG)
        .setHorizontalAlignment("left")
        .setVerticalAlignment("middle");
      sheet.setRowHeight(1, 34);
      sheet.setFrozenRows(1);
    }

    if (rows.length > 0 && columns.length > 0) {
      const tableValues = rows.map((row) => [
        row.id || "",
        row.ticketNumber || "",
        row.fullName || "",
        row.email || "",
        row.phone || "",
        row.program || "",
        row.lastEducation || "",
        row.birthDate || "",
        row.address || "",
        row.supportingData || "",
        row.accountEmail || "",
        row.status || "",
        row.createdAt || ""
      ]);

      const bodyRange = sheet.getRange(2, 1, tableValues.length, columns.length);
      bodyRange.setValues(tableValues);
      bodyRange
        .setFontFamily(FONT_FAMILY)
        .setFontSize(10)
        .setHorizontalAlignment("left")
        .setVerticalAlignment("middle")
        .setWrap(true);

      // warna selang-seling agar benar-benar terlihat seperti tabel data penting
      const zebra = tableValues.map(function (_row, index) {
        const color = index % 2 === 0 ? "#f8fbff" : "#ffffff";
        return Array(columns.length).fill(color);
      });
      bodyRange.setBackgrounds(zebra);

      // pastikan nomor telp dan tiket tidak berubah format otomatis
      sheet.getRange(2, 2, tableValues.length, 1).setNumberFormat("@");
      sheet.getRange(2, 5, tableValues.length, 1).setNumberFormat("@");

      // conditional format status
      const statusRange = sheet.getRange(2, 12, tableValues.length, 1);
      const rules = [
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo("ACC")
          .setBackground(STATUS_ACC_BG)
          .setFontColor(STATUS_ACC_TEXT)
          .setRanges([statusRange])
          .build(),
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo("Pending")
          .setBackground(STATUS_PENDING_BG)
          .setFontColor(STATUS_PENDING_TEXT)
          .setRanges([statusRange])
          .build()
      ];
      sheet.setConditionalFormatRules(rules);

      // tinggi baris data agar lebih nyaman dibaca
      for (var i = 0; i < tableValues.length; i++) {
        sheet.setRowHeight(i + 2, 30);
      }
    }

    if (columns.length > 0) {
      // Lebar kolom agar tampilan rapih dan konsisten
      const widths = [70, 180, 220, 250, 160, 120, 180, 130, 250, 140, 220, 110, 170];
      for (var col = 1; col <= columns.length; col++) {
        const width = widths[col - 1] || 150;
        sheet.setColumnWidth(col, width);
      }

      const totalRows = Math.max(rows.length + 1, 2);
      const tableRange = sheet.getRange(1, 1, totalRows, columns.length);
      tableRange.setBorder(
        true,
        true,
        true,
        true,
        true,
        true,
        BORDER_COLOR,
        SpreadsheetApp.BorderStyle.SOLID
      );
      sheet.getRange(1, 1, 1, columns.length).createFilter();
      sheet.setFrozenColumns(1);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ success: true, rowCount: rows.length })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({
        success: false,
        message: (error && error.message) || "unknown error"
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateSheet_() {
  const ss = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error(
      "Spreadsheet tidak ditemukan. Gunakan Extensions > Apps Script dari file sheet, atau isi SPREADSHEET_ID."
    );
  }
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  return sheet;
}

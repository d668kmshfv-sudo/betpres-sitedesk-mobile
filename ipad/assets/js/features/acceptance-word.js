(() => {
  "use strict";

  const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const packageNs = "http://schemas.openxmlformats.org/package/2006";
  const drawingNamespaces = 'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const pictureNs = "http://schemas.openxmlformats.org/drawingml/2006/picture";
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const docxType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const mm = value => Math.round(value * 1440 / 25.4);
  const escapeXml = value => String(value ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, "")
    .replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);

  function run(text, { size = 15, bold = false, italic = false, color = "111111" } = {}) {
    const format = `<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${bold ? "<w:b/>" : ""}${italic ? "<w:i/>" : ""}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`;
    return `<w:r><w:rPr>${format}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
  }

  function paragraph(content, { align = "left", line = 185, before = 0, pageBreak = false, keepNext = false, spacer = false, size = 15 } = {}) {
    const markSize = spacer ? 2 : size;
    return `<w:p><w:pPr>${keepNext ? "<w:keepNext/>" : ""}${pageBreak ? "<w:pageBreakBefore/>" : ""}<w:spacing w:before="${before}" w:after="0" w:line="${line}" w:lineRule="${spacer ? "exact" : "atLeast"}"/><w:jc w:val="${align}"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="${markSize}"/><w:szCs w:val="${markSize}"/></w:rPr></w:pPr>${content || run("", { size: markSize })}</w:p>`;
  }

  function gap(height, pageBreak = false) {
    return paragraph("", { line: mm(height), pageBreak, spacer: true });
  }

  function inline(node, style) {
    if (node.nodeType === 3) return run(node.textContent, style);
    if (node.nodeType !== 1) return "";
    if (node.tagName === "BR") return "<w:r><w:br/></w:r>";
    return [...node.childNodes].map(child => inline(child, {
      ...style, bold: style.bold || ["B", "STRONG"].includes(node.tagName),
      italic: style.italic || ["I", "EM"].includes(node.tagName)
    })).join("");
  }

  function table(widths, rows, { padding = [1.2, 1.65], border = 6 } = {}) {
    const grid = widths.map(width => `<w:gridCol w:w="${mm(width)}"/>`).join("");
    const borders = ["top", "left", "bottom", "right", "insideH", "insideV"]
      .map(side => border ? `<w:${side} w:val="single" w:sz="${border}" w:color="111111"/>` : `<w:${side} w:val="nil"/>`).join("");
    const margins = ["top", "left", "bottom", "right"]
      .map((side, index) => `<w:${side} w:w="${mm(padding[index % 2])}" w:type="dxa"/>`).join("");
    const body = rows.map(({ cells, height, split = false, repeat = false }) => {
      let column = 0;
      const contents = cells.map(cell => {
        const span = cell.span || 1;
        const width = widths.slice(column, column + span).reduce((sum, value) => sum + mm(value), 0);
        column += span;
        const spanXml = span > 1 ? `<w:gridSpan w:val="${span}"/>` : "";
        const merge = cell.merge ? `<w:vMerge w:val="${cell.merge}"/>` : "";
        const shade = cell.shade ? `<w:shd w:val="clear" w:fill="${cell.shade}"/>` : "";
        const inset = cell.inset ? `<w:tcMar><w:left w:w="${mm(cell.inset)}" w:type="dxa"/><w:right w:w="${mm(cell.inset)}" w:type="dxa"/></w:tcMar>` : "";
        const direction = cell.vertical ? '<w:textDirection w:val="btLr"/>' : "";
        return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${spanXml}${merge}${shade}${inset}${direction}<w:vAlign w:val="${cell.top ? "top" : "center"}"/></w:tcPr>${cell.body || paragraph("")}</w:tc>`;
      }).join("");
      // Word adds cell margins to the requested row height.
      const minimum = height ? mm(Math.max(0, height - 2 * padding[0])) : 0;
      return `<w:tr><w:trPr>${split ? "" : "<w:cantSplit/>"}${minimum ? `<w:trHeight w:val="${minimum}" w:hRule="atLeast"/>` : ""}${repeat ? "<w:tblHeader/>" : ""}</w:trPr>${contents}</w:tr>`;
    }).join("");
    return `<w:tbl><w:tblPr><w:tblW w:w="${widths.map(mm).reduce((sum, width) => sum + width, 0)}" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar>${margins}</w:tblCellMar></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
  }

  function pageField(name, fallback) {
    return `<w:fldSimple w:instr="${name}">${run(fallback, { size: 16 })}</w:fldSimple>`;
  }

  function htmlTable(source, widths, options = {}) {
    const remaining = Array(widths.length).fill(0);
    const rows = [...source.rows].map((row, rowIndex) => {
      const cells = [];
      let column = 0;
      function extendMergedCells() {
        while (remaining[column] > 0) {
          cells.push({ merge: "continue", vertical: true, shade: "F7F7F7" });
          remaining[column++]--;
        }
      }
      for (const cell of row.cells) {
        extendMergedCells();
        const heading = cell.classList.contains("lbl") || cell.tagName === "TH";
        const vertical = cell.classList.contains("vertical");
        const align = cell.style.textAlign || (vertical || options.page ? "center" : "left");
        const size = cell.classList.contains("main") ? 18 : options.page || cell.classList.contains("ap-check") ? 16 : options.size || 15;
        const content = options.page && column === 2
          ? run("str.", { size: 16 }) + pageField("PAGE", options.page) + run("/", { size: 16 }) + pageField("NUMPAGES", 2)
          : inline(cell, { size, bold: heading || vertical });
        cells.push({
          span: cell.colSpan, vertical, merge: cell.rowSpan > 1 ? "restart" : "",
          shade: heading ? "F2F5F8" : vertical ? "F7F7F7" : "",
          body: paragraph(content, { align, line: options.line, size })
        });
        if (cell.rowSpan > 1) remaining[column] = cell.rowSpan - 1;
        column += cell.colSpan;
      }
      extendMergedCells();
      return { cells, height: options.height, repeat: options.repeat && rowIndex === 0 };
    });
    return table(widths, rows, options);
  }

  function titleBlock(element) {
    return table([180], [{ cells: [{
      shade: "F2F5F8", body: paragraph(inline(element, { bold: true }), { keepNext: true })
    }] }], { padding: [1.55, 1.8] });
  }

  function documentRows(element, compact) {
    const rows = [...element.querySelectorAll(".ap-docs tr")].map(row => row.cells[0]);
    const filled = rows.filter(cell => cell.textContent.trim());
    if (!compact || !filled.length) return rows.map(cell => [cell]);
    if (filled.length <= 4) return filled.map(cell => [cell]);
    return Array.from({ length: Math.ceil(filled.length / 2) }, (_, index) => filled.slice(index * 2, index * 2 + 2));
  }

  function documentList(element, compact) {
    const rows = documentRows(element, compact);
    const paired = rows.some(row => row.length === 2);
    const size = compact ? 14 : 15;
    return table(paired ? [16, 82, 82] : [16, 164], rows.map((row, index) => {
      const data = (paired ? [row[0], row[1]] : row).map(cell => ({
        body: paragraph(cell ? inline(cell, { size }) : "", { size, line: compact ? 165 : 185 })
      }));
      return { height: (compact ? 22 : 34) / rows.length, cells: [
        { merge: index ? "continue" : "restart", vertical: true, shade: "F7F7F7",
          body: index ? "" : paragraph(run(element.firstElementChild.textContent, { bold: true, size }), { align: "center", size }) },
        ...data
      ] };
    }), { padding: [compact ? 0.65 : 1.25, 1.6] });
  }

  const textWidth = document.createElement("canvas").getContext("2d");
  function textLines(text, width, size, bold = false) {
    // Measure with a little room for rounding differences in desktop Word.
    const limit = width * 96 / 25.4 * 0.94;
    textWidth.font = `${bold ? "bold " : ""}${size / 2}pt Arial`;
    let lines = 1, current = 0;
    const space = textWidth.measureText(" ").width;
    for (const word of text.trim().split(/\s+/)) {
      let next = textWidth.measureText(word).width;
      if (current && current + space + next > limit) { lines++; current = 0; }
      while (next > limit) { lines++; next -= limit; }
      current += (current ? space : 0) + next;
    }
    return lines;
  }

  function defectColumns(element) {
    const items = [...element.querySelector(".ap-defects").children];
    if (items.length <= 8) return [items];
    const lineCounts = items.map(item => textLines(item.textContent, 77, 14));
    let remaining = lineCounts.reduce((sum, count) => sum + count, 0), used = 0, at = 0;
    while (at < items.length - 1 && used < remaining) {
      used += lineCounts[at];
      remaining -= lineCounts[at++];
    }
    const single = items.reduce((sum, item) => sum + textLines(item.textContent, 159, 15), 0);
    return Math.max(used, remaining) < single ? [items.slice(0, at), items.slice(at)] : [items];
  }

  function defectsBlock(element, columns) {
    const twoColumns = columns.length === 2;
    const size = twoColumns ? 14 : 15;
    return table(twoColumns ? [16, 82, 82] : [16, 164], [{ height: 24, split: true, cells: [
      { vertical: true, shade: "F7F7F7", body: paragraph(run(element.firstElementChild.textContent, { bold: true, size: 14 }), { align: "center", size: 14, line: 165 }) },
      ...columns.map(column => ({ top: true, body: column.map(item => paragraph(inline(item, { size }), { size, line: twoColumns ? 165 : 175 })).join("") }))
    ] }], { padding: [1.45, 2.5] });
  }

  function signatures(element) {
    const cells = [...element.rows[0].cells].map(cell => {
      const [role, person, signature, stamp, date] = [...cell.children].filter(child => child.tagName !== "BR");
      return { top: true, body: paragraph(inline(role, { bold: true })) +
        paragraph(inline(person, { italic: true }), { before: mm(2.5) }) +
        paragraph(inline(signature, {}), { before: mm(16) }) +
        paragraph(inline(stamp, {}), { before: mm(7) }) +
        paragraph(inline(date, { bold: true }), { before: mm(2) }) };
    });
    return table([90, 90], [{ height: 52, cells }], { padding: [3, 3.5] });
  }

  const compactTable = { size: 14, line: 165, padding: [0.65, 1.65] };

  function tableHeight(source, widths, style, minimum = 0) {
    const size = style.size || 15, line = (style.line || 185) / (1440 / 25.4);
    const [vertical, horizontal] = style.padding || [1.2, 1.65];
    return [...source.rows].reduce((height, row) => {
      let column = 0;
      const heights = [...row.cells].map(cell => {
        const width = widths.slice(column, column + cell.colSpan).reduce((a, b) => a + b, 0);
        column += cell.colSpan;
        const bold = cell.classList.contains("lbl") || cell.tagName === "TH" || !!cell.querySelector("b");
        return cell.rowSpan > 1 ? 0 : textLines(cell.textContent, width - 2 * horizontal, size, bold) * line;
      });
      return height + Math.max(minimum, Math.max(...heights) + 2 * vertical);
    }, 0);
  }

  function firstPageHeight(parties, prices, addenda, documents, compact) {
    const style = compact ? compactTable : {};
    const rows = documentRows(documents, compact);
    const width = rows.some(row => row.length === 2) ? 82 : 164;
    const documentHeight = rows.reduce((height, row) => {
      const lines = Math.max(...row.map(cell => textLines(cell.textContent, width - 3.2, compact ? 14 : 15)));
      return height + Math.max((compact ? 22 : 34) / rows.length, lines * (compact ? 2.91 : 3.26) + (compact ? 1.3 : 2.5));
    }, 0);
    return tableHeight(parties, [60, 60, 60], style) +
      tableHeight(prices, [40, 50, 40, 50], style) +
      tableHeight(addenda, [20, 120, 40], style) + documentHeight + (compact ? 38 : 41);
  }

  function secondPageHeight(result, columns, penalties, remarks, style) {
    const paired = columns.length === 2;
    const longestColumn = Math.max(...columns.map(column => column.reduce((sum, item) =>
      sum + textLines(item.textContent, paired ? 77 : 159, paired ? 14 : 15), 0)));
    const notes = Math.max(24, longestColumn * (paired ? 2.91 : 3.09) + 2.9);
    return tableHeight(result, [40, 140], style) + notes +
      tableHeight(penalties, [90, 90], style) + tableHeight(remarks, [34, 146], style, 11) + 90.4;
  }

  class ProtocolLengthError extends Error {
    constructor(section) {
      super(`Text v časti ${section} je príliš dlhý na dve strany A4. Skráť text v protokole a spusti export znova.`);
    }
  }

  function pageContent(page, index) {
    const parts = [...page.querySelector(".ap-content").children];
    const [title, firstBlock, ...rest] = parts;
    const heading = htmlTable(title, [123, 35, 22], { page: index + 1, padding: [2, 2], border: 8 });
    if (index === 0) {
      const [prices, addendumTitle, addenda, documentsTitle, documents] = rest;
      const compact = needsDenseFirstPage(addenda, documents) || firstPageHeight(firstBlock, prices, addenda, documents, false) > 224;
      if (compact && firstPageHeight(firstBlock, prices, addenda, documents, true) > 224) {
        throw new ProtocolLengthError("s údajmi o zmluve, dodatkami a dokladmi");
      }
      const style = compact ? compactTable : {};
      const spacing = compact ? 1.5 : 2.4;
      return heading + gap(3.2) + htmlTable(firstBlock, [60, 60, 60], style) +
        gap(spacing) + htmlTable(prices, [40, 50, 40, 50], style) +
        gap(spacing) + titleBlock(addendumTitle) + htmlTable(addenda, [20, 120, 40], { ...style, repeat: true }) +
        gap(spacing) + titleBlock(documentsTitle) + documentList(documents, compact);
    }
    const [defects, penalties, remarks, signatureTitle, signatureTable] = rest;
    const columns = defectColumns(defects);
    const style = secondPageHeight(firstBlock, columns, penalties, remarks, {}) > 222 ? compactTable : {};
    if (secondPageHeight(firstBlock, columns, penalties, remarks, style) > 222) {
      throw new ProtocolLengthError("so závadami, pokutami a vyjadreniami");
    }
    return heading + gap(4) + htmlTable(firstBlock, [40, 140], style) + gap(2.4) + defectsBlock(defects, columns) +
      gap(2.4) + htmlTable(penalties, [90, 90], style) +
      gap(2.4) + htmlTable(remarks, [34, 146], { ...style, height: 11 }) +
      gap(2.2) + titleBlock(signatureTitle) + gap(1) + signatures(signatureTable);
  }

  function needsDenseFirstPage(addenda, documents) {
    return addenda.rows.length > 4 ||
      [...addenda.rows].some(row => row.cells[1].textContent.length > 105) ||
      [...documents.querySelectorAll(".ap-docs tr")].filter(row => row.textContent.trim()).length > 4;
  }

  const headerHeight = 34, footerStart = 262, footerHeight = 30;
  const middleStart = headerHeight - 1, middleHeight = footerStart + 1 - middleStart;

  async function loadLetterhead(source) {
    const response = await fetch(source);
    if (!response.ok) throw new Error("Nepodarilo sa načítať hlavičkový papier.");
    const data = await response.blob();
    const url = URL.createObjectURL(data);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      async function crop(start, height) {
        const canvas = document.createElement("canvas");
        const scale = image.naturalHeight / 297;
        canvas.width = image.naturalWidth;
        canvas.height = Math.round(height * scale);
        canvas.getContext("2d").drawImage(image, 0, start * scale, image.naturalWidth, height * scale, 0, 0, canvas.width, canvas.height);
        const png = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        if (!png) throw new Error("Nepodarilo sa spracovať hlavičkový papier.");
        return png.arrayBuffer();
      }
      const [top, middle, bottom] = await Promise.all([
        crop(0, headerHeight), crop(middleStart, middleHeight), crop(footerStart, footerHeight)
      ]);
      return { top, middle, bottom };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function picture(relationship, cx, cy) {
    return `<a:graphic><a:graphicData uri="${pictureNs}"><pic:pic>
      <pic:nvPicPr><pic:cNvPr id="0" name="Hlavičkový papier BETPRES"/><pic:cNvPicPr/></pic:nvPicPr>
      <pic:blipFill><a:blip r:embed="${relationship}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
      <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
    </pic:pic></a:graphicData></a:graphic>`;
  }

  function inlineLetterhead(relationship, height, id, label, background = "") {
    const cx = 210 * 36000, cy = height * 36000;
    const mark = '<w:sz w:val="2"/><w:szCs w:val="2"/>';
    return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:rPr>${mark}</w:rPr></w:pPr>${background}<w:r><w:rPr>${mark}</w:rPr><w:drawing>
      <wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${label}"/>${picture(relationship, cx, cy)}</wp:inline>
    </w:drawing></w:r></w:p>`;
  }

  function brandedPage(content, index) {
    const pictureId = 1 + index * 3;
    const top = inlineLetterhead("rIdLetterheadTop", headerHeight, pictureId, "Hlavička BETPRES", letterheadArtwork(pictureId + 1));
    const bottom = inlineLetterhead("rIdLetterheadBottom", footerHeight, pictureId + 2, "Päta BETPRES");
    const body = gap(index ? 4 : 2) + content + gap(0.35);
    return table([210], [
      { cells: [{ body: top }] },
      { height: footerStart - headerHeight, split: true, cells: [{ top: true, body, inset: 14.9 }] },
      { cells: [{ body: bottom }] }
    ], { padding: [0, 0], border: 0 });
  }

  function letterheadArtwork(id) {
    const cx = 210 * 36000, cy = middleHeight * 36000;
    return `<w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:drawing>
      <wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="0" layoutInCell="0" allowOverlap="1">
        <wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH>
        <wp:positionV relativeFrom="page"><wp:posOffset>${middleStart * 36000}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/>
        <wp:wrapNone/><wp:docPr id="${id}" name="Grafika na hlavičkovom papieri BETPRES"/><wp:cNvGraphicFramePr/>
        ${picture("rIdLetterheadMiddle", cx, cy)}
      </wp:anchor></w:drawing></w:r>`;
  }

  function relationships(id, type, target) {
    return `${xml}<Relationships xmlns="${packageNs}/relationships"><Relationship Id="${id}" Type="${office}/${type}" Target="${target}"/></Relationships>`;
  }

  async function createDocx(record) {
    const template = new DOMParser().parseFromString(acceptancePrintHtml(record, { fullLists: true }), "text/html");
    const pages = [...template.querySelectorAll(".ap-page")];
    const content = pages.map((page, index) => brandedPage(pageContent(page, index), index)).join(gap(0.35, true));
    const letterhead = await loadLetterhead(template.querySelector(".ap-bg").getAttribute("src"));
    const zip = new JSZip();
    zip.file("[Content_Types].xml", `${xml}<Types xmlns="${packageNs}/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="png" ContentType="image/png"/>
      <Override PartName="/word/document.xml" ContentType="${docxType}.main+xml"/>
    </Types>`);
    zip.file("_rels/.rels", relationships("rIdDoc", "officeDocument", "word/document.xml"));
    zip.file("word/_rels/document.xml.rels", `${xml}<Relationships xmlns="${packageNs}/relationships">
      <Relationship Id="rIdLetterheadTop" Type="${office}/image" Target="media/letterhead-top.png"/>
      <Relationship Id="rIdLetterheadMiddle" Type="${office}/image" Target="media/letterhead-middle.png"/>
      <Relationship Id="rIdLetterheadBottom" Type="${office}/image" Target="media/letterhead-bottom.png"/>
    </Relationships>`);
    zip.file("word/media/letterhead-middle.png", letterhead.middle);
    zip.file("word/media/letterhead-top.png", letterhead.top);
    zip.file("word/media/letterhead-bottom.png", letterhead.bottom);
    zip.file("word/document.xml", `${xml}<w:document xmlns:w="${word}" xmlns:r="${office}" ${drawingNamespaces}><w:body>${content}${gap(0.35)}
      <w:sectPr><w:pgSz w:w="${mm(210)}" w:h="${mm(297)}"/>
      <w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>
    </w:body></w:document>`);
    return zip.generateAsync({ type: "blob", mimeType: docxType, compression: "DEFLATE" });
  }

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-word-acceptance]");
    if (!button || button.disabled) return;
    const record = state.acceptanceProtocols.find(item => item.id === button.dataset.wordAcceptance);
    if (!record) return;
    button.disabled = true;
    try {
      const reference = String(record.protocolNo || record.contractNo || record.date || "")
        .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
      const contractor = String(company(record.companyId)?.name || "")
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, " ").replace(/\s+/g, " ").trim().replace(/[. ]+$/g, "");
      const protocol = reference ? `Preberaci-protokol-${reference}` : "Preberaci-protokol";
      const name = contractor ? `${protocol} - ${contractor}.docx` : `${protocol}.docx`;
      downloadWorkBlob(await createDocx(record), name);
    } catch (error) {
      if (error instanceof ProtocolLengthError) {
        alert(error.message);
        return;
      }
      console.error("Acceptance Word export failed", error);
      alert("Export do Wordu sa nepodaril. Skús ho spustiť znova.");
    } finally {
      button.disabled = false;
    }
  });
})();

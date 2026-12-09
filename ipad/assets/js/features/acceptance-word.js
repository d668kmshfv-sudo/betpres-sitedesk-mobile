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

  function paragraph(content, { align = "left", line = 185, before = 0, pageBreak = false, keepNext = false, spacer = false } = {}) {
    const markSize = spacer ? 2 : 15;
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
        const size = cell.classList.contains("main") ? 18 : options.page || cell.classList.contains("ap-check") ? 16 : 15;
        const content = options.page && column === 2
          ? run("str.", { size: 16 }) + pageField("PAGE", options.page) + run("/", { size: 16 }) + pageField("NUMPAGES", options.pageCount || 2)
          : inline(cell, { size, bold: heading || vertical });
        cells.push({
          span: cell.colSpan, vertical, merge: cell.rowSpan > 1 ? "restart" : "",
          shade: heading ? "F2F5F8" : vertical ? "F7F7F7" : "",
          body: paragraph(content, { align })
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

  function documentList(element) {
    const rows = [...element.querySelectorAll(".ap-docs tr")];
    return table([16, 164], rows.map((row, index) => ({
      height: Math.max(5, 34 / rows.length), cells: [
        { merge: index ? "continue" : "restart", vertical: true, shade: "F7F7F7",
          body: index ? "" : paragraph(run(element.firstElementChild.textContent, { bold: true }), { align: "center" }) },
        { body: paragraph(inline(row.cells[0], {})) }
      ]
    })), { padding: [1.25, 1.6] });
  }

  function defectsBlock(element) {
    const items = [...element.querySelector(".ap-defects").children];
    const size = items.length > 14 ? 13 : 15;
    return table([16, 164], [{ height: 49, split: true, cells: [
      { vertical: true, shade: "F7F7F7", body: paragraph(run(element.firstElementChild.textContent, { bold: true }), { align: "center" }) },
      { top: true, body: items.map(item => paragraph(inline(item, { size }), { line: 175 })).join("") }
    ] }], { padding: [2.4, 2.8] });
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

  function pageContent(page, index) {
    const parts = [...page.querySelector(".ap-content").children];
    const [title, firstBlock, ...rest] = parts;
    const heading = htmlTable(title, [123, 35, 22], { page: index + 1, padding: [2, 2], border: 8 });
    if (index === 0) {
      const [prices, addendumTitle, addenda, documentsTitle, documents] = rest;
      return heading + gap(3.2) + htmlTable(firstBlock, [60, 60, 60]) +
        gap(2.4) + htmlTable(prices, [40, 50, 40, 50]) +
        gap(2.4) + titleBlock(addendumTitle) + htmlTable(addenda, [20, 120, 40], { repeat: true }) +
        gap(2.4) + titleBlock(documentsTitle) + documentList(documents);
    }
    const [penalties, remarks, signatureTitle, signatureTable, footer] = rest;
    return heading + gap(4) + defectsBlock(firstBlock) +
      gap(2.4) + htmlTable(penalties, [90, 90]) +
      gap(2.4) + htmlTable(remarks, [34, 146], { height: 11 }) +
      gap(2.2) + titleBlock(signatureTitle) + gap(1) + signatures(signatureTable) +
      paragraph(inline(footer, { size: 12, color: "666666" }), { before: mm(1) });
  }

  function moveOverflow(pages) {
    const groups = [];
    const notice = "Ďalšie položky sú v samostatnej prílohe Word.";
    const [first, second] = pages.map(page => [...page.querySelector(".ap-content").children]);
    function limitRows(rows, heading, budget, lineWidth, format, destination, columns) {
      const costs = rows.map(row => Math.max(1, Math.ceil(row.textContent.length / lineWidth)));
      if (costs.reduce((sum, cost) => sum + cost, 0) <= budget) return;
      let used = 0;
      const cutoff = costs.findIndex(cost => (used += cost) >= budget);
      const overflow = rows.slice(cutoff);
      groups.push({ heading, entries: overflow.map(format) });
      overflow.forEach(row => row.remove());
      const row = destination.insertRow();
      const cell = row.insertCell();
      cell.colSpan = columns;
      cell.textContent = notice;
    }

    const addenda = first[4];
    limitRows([...addenda.rows].slice(1), "Dodatky k zmluve", 3, 80,
      row => [...row.cells].map(cell => cell.textContent).join(" – "), addenda, 3);

    const documents = first[6].querySelector(".ap-docs");
    const docRows = [...documents.rows].filter(row => row.textContent.trim());
    if (docRows.length > 4 || docRows.some(row => row.textContent.length > 115)) {
      [...documents.rows].filter(row => !row.textContent.trim()).forEach(row => row.remove());
    }
    limitRows(docRows, "Odovzdané listinné doklady", 4, 115, row => row.textContent, documents, 1);

    const defects = second[1].querySelector(".ap-defects");
    const items = [...defects.children];
    let lines = 0;
    const costs = items.map(item => Math.max(1, Math.ceil(item.textContent.length / 105)));
    if (costs.reduce((sum, cost) => sum + cost, 0) > 12) {
      const cutoff = costs.findIndex(cost => (lines += cost) >= 12);
      const overflow = items.slice(cutoff);
      groups.push({ heading: "Zistené závady a nedorobky", entries: overflow.map(item => item.textContent) });
      overflow.forEach(item => item.remove());
      const note = defects.ownerDocument.createElement("div");
      note.textContent = notice;
      defects.append(note);
    }

    const boundedFields = [
      [first[2].rows[1], "Predmet zmluvy o dielo", 180],
      [second[2].rows[5], "Dôvod udelenia zmluvnej pokuty / zrážky", 150],
      [second[2].rows[7], "Záručná lehota", 180],
      [second[3].rows[0], "Vyjadrenie objednávateľa", 135],
      [second[3].rows[1], "Vyjadrenie zhotoviteľa", 135]
    ];
    for (const [row, heading, maximum] of boundedFields) {
      const cell = row.cells[row.cells.length - 1];
      if (cell.textContent.length <= maximum) continue;
      groups.push({ heading, entries: [cell.textContent] });
      cell.textContent = "Úplné znenie je v samostatnej prílohe Word.";
    }
    return groups;
  }

  function appendixContent(pages, groups) {
    const title = pages[0].querySelector(".ap-title").cloneNode(true);
    title.querySelector(".main").textContent = "PRÍLOHA K PREBERACIEMU PROTOKOLU";
    return htmlTable(title, [123, 35, 22], { page: 1, pageCount: 1, padding: [2, 2], border: 8 }) +
      gap(3.2) + groups.map(({ heading, entries }) => {
        const rows = [
          { repeat: true, cells: [{ shade: "F2F5F8", body: paragraph(run(heading, { bold: true })) }] },
          ...entries.map(text => ({ split: true, cells: [{ body: paragraph(run(text)) }] }))
        ];
        return table([180], rows) + gap(2.4);
      }).join("");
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

  async function createDocx(record, appendix) {
    const template = new DOMParser().parseFromString(acceptancePrintHtml(record, { fullLists: true }), "text/html");
    const letterhead = await loadLetterhead(template.querySelector(".ap-bg").getAttribute("src"));
    const pages = [...template.querySelectorAll(".ap-page")];
    const overflow = moveOverflow(pages);
    const content = appendix ? brandedPage(appendixContent(pages, overflow), 0)
      : pages.map((page, index) => brandedPage(pageContent(page, index), index)).join(gap(0.35, true));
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
    const blob = await zip.generateAsync({ type: "blob", mimeType: docxType, compression: "DEFLATE" });
    return { blob, hasAppendix: overflow.length > 0 };
  }

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-word-acceptance]");
    if (!button || button.disabled) return;
    const record = state.acceptanceProtocols.find(item => item.id === button.dataset.wordAcceptance);
    if (!record) return;
    button.disabled = true;
    try {
      const appendix = button.hasAttribute("data-acceptance-appendix");
      const reference = String(record.protocolNo || record.contractNo || record.date || "")
        .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
      const label = appendix ? "Priloha-preberacieho-protokolu" : "Preberaci-protokol";
      const name = reference ? `${label}-${reference}.docx` : `${label}.docx`;
      const result = await createDocx(record, appendix);
      downloadWorkBlob(result.blob, name);
      if (!appendix && result.hasAppendix && !button.parentElement?.querySelector("[data-acceptance-appendix]")) {
        const appendixButton = document.createElement("button");
        appendixButton.type = "button";
        appendixButton.className = "ghost";
        appendixButton.textContent = "Príloha Word";
        appendixButton.dataset.wordAcceptance = record.id;
        appendixButton.dataset.acceptanceAppendix = "";
        button.after(appendixButton);
        toast("Ďalšie položky stiahneš cez Príloha Word.");
      }
    } catch (error) {
      console.error("Acceptance Word export failed", error);
      alert("Export do Wordu sa nepodaril. Skús ho spustiť znova.");
    } finally {
      button.disabled = false;
    }
  });
})();

// generator/helpers.cjs
// Helper functions for constructing OOXML for Microsoft Word documents

function escapeXml(unsafe) {
  if (unsafe === null || unsafe === undefined) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function p(text = '', opts = {}) {
  const {
    style = '',
    align = 'both',
    bold = false,
    italic = false,
    fontSize = 24, // 12pt
    color = '000000',
    spacingAfter = 120, // 6pt
    spacingBefore = 0,
    lineSpacing = 360, // 1.5 lines
    pageBreakBefore = false,
  } = opts;

  let pPr = '<w:pPr>';
  if (style) pPr += `<w:pStyle w:val="${style}"/>`;
  if (align) pPr += `<w:jc w:val="${align}"/>`;
  pPr += `<w:spacing w:before="${spacingBefore}" w:after="${spacingAfter}" w:line="${lineSpacing}" w:lineRule="auto"/>`;
  if (pageBreakBefore) pPr += '<w:pageBreakBefore/>';
  pPr += '</w:pPr>';

  let rPr = '<w:rPr>';
  rPr += '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
  if (bold) rPr += '<w:b/><w:bCs/>';
  if (italic) rPr += '<w:i/><w:iCs/>';
  if (fontSize) rPr += `<w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/>`;
  if (color && color !== '000000') rPr += `<w:color w:val="${color}"/>`;
  rPr += '</w:rPr>';

  return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function h1(text, pageBreakBefore = true) {
  let pb = pageBreakBefore ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '';
  return `${pb}<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:jc w:val="center"/><w:spacing w:before="240" w:after="180" w:line="360" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr><w:t>${escapeXml(text)}</w:t></w:r></w:p>`;
}

function h2(text) {
  return `<w:p><w:pPr><w:pStyle w:val="Heading2"/><w:spacing w:before="200" w:after="100" w:line="360" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr><w:t>${escapeXml(text)}</w:t></w:r></w:p>`;
}

function h3(text) {
  return `<w:p><w:pPr><w:pStyle w:val="Heading3"/><w:spacing w:before="160" w:after="80" w:line="360" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:i/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr><w:t>${escapeXml(text)}</w:t></w:r></w:p>`;
}

function pageBreak() {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}

function table(headers, rows, colWidths = [], opts = {}) {
  const { title = '', align = 'center' } = opts;
  const totalWidth = colWidths.reduce((a, b) => a + b, 0) || 8500;

  let out = '';
  if (title) {
    out += p(title, { bold: true, align: 'left', spacingAfter: 80 });
  }

  out += `<w:tbl>`;
  out += `<w:tblPr>
    <w:tblStyle w:val="TableNormal"/>
    <w:tblW w:w="${totalWidth}" w:type="dxa"/>
    <w:jc w:val="${align}"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="6" w:space="0" w:color="2E6DB4"/>
      <w:left w:val="none"/>
      <w:bottom w:val="single" w:sz="6" w:space="0" w:color="2E6DB4"/>
      <w:right w:val="none"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
      <w:insideV w:val="none"/>
    </w:tblBorders>
    <w:tblLayout w:type="fixed"/>
  </w:tblPr>`;

  if (colWidths.length > 0) {
    out += '<w:tblGrid>';
    for (const w of colWidths) {
      out += `<w:gridCol w:w="${w}"/>`;
    }
    out += '</w:tblGrid>';
  }

  // Header row
  if (headers && headers.length > 0) {
    out += '<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>';
    headers.forEach((h, idx) => {
      const w = colWidths[idx] || Math.floor(totalWidth / headers.length);
      out += `<w:tc>
        <w:tcPr>
          <w:tcW w:w="${w}" w:type="dxa"/>
          <w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>
          <w:tcMar><w:top w:w="120" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar>
        </w:tcPr>
        <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>
        <w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr><w:t>${escapeXml(h)}</w:t></w:r></w:p>
      </w:tc>`;
    });
    out += '</w:tr>';
  }

  // Body rows
  rows.forEach((row, rIdx) => {
    const bgFill = rIdx % 2 === 1 ? 'FAFCFF' : 'FFFFFF';
    out += '<w:tr><w:trPr><w:cantSplit/></w:trPr>';
    row.forEach((cell, cIdx) => {
      const w = colWidths[cIdx] || Math.floor(totalWidth / row.length);
      const isFirstCol = cIdx === 0;
      const cellAlign = (isFirstCol && row.length > 2) ? 'center' : 'left';
      out += `<w:tc>
        <w:tcPr>
          <w:tcW w:w="${w}" w:type="dxa"/>
          <w:shd w:val="clear" w:color="auto" w:fill="${bgFill}"/>
          <w:tcMar><w:top w:w="100" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar>
        </w:tcPr>
        <w:p><w:pPr><w:jc w:val="${cellAlign}"/><w:spacing w:after="0" w:line="260" w:lineRule="auto"/></w:pPr>
        <w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr><w:t xml:space="preserve">${escapeXml(cell)}</w:t></w:r></w:p>
      </w:tc>`;
    });
    out += '</w:tr>';
  });

  out += '</w:tbl>';
  out += p('', { spacingAfter: 120 });
  return out;
}

function codeBlock(codeStr, caption = '') {
  let out = '';
  if (caption) {
    out += p(caption, { italic: true, bold: true, fontSize: 21, spacingAfter: 60 });
  }

  const lines = codeStr.split('\n');
  out += `<w:tbl>
    <w:tblPr>
      <w:tblStyle w:val="TableNormal"/>
      <w:tblW w:w="8500" w:type="dxa"/>
      <w:jc w:val="center"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:left w:val="single" w:sz="18" w:space="0" w:color="2E6DB4"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      </w:tblBorders>
      <w:tblLayout w:type="fixed"/>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="8500"/></w:tblGrid>
    <w:tr><w:tc>
      <w:tcPr>
        <w:tcW w:w="8500" w:type="dxa"/>
        <w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/>
        <w:tcMar><w:top w:w="120" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:left w:w="150" w:type="dxa"/><w:right w:w="150" w:type="dxa"/></w:tcMar>
      </w:tcPr>`;

  for (const line of lines) {
    out += `<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:color w:val="1E293B"/></w:rPr><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`;
  }

  out += `</w:tc></w:tr></w:tbl>`;
  out += p('', { spacingAfter: 120 });
  return out;
}

function imageBlock(rId, caption, widthCx = 5000000, heightCx = 3000000) {
  let out = `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="60"/></w:pPr>
    <w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">
      <wp:extent cx="${widthCx}" cy="${heightCx}"/>
      <wp:effectExtent l="0" t="0" r="0" b="0"/>
      <wp:docPr id="${rId.replace('rId', '')}" name="image_${rId}.png"/>
      <wp:cNvGraphicFramePr/>
      <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
          <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:nvPicPr>
              <pic:cNvPr id="0" name="image_${rId}.png"/>
              <pic:cNvPicPr preferRelativeResize="0"/>
            </pic:nvPicPr>
            <pic:blipFill>
              <a:blip r:embed="${rId}"/>
              <a:srcRect/>
              <a:stretch><a:fillRect/></a:stretch>
            </pic:blipFill>
            <pic:spPr>
              <a:xfrm><a:off x="0" y="0"/><a:ext cx="${widthCx}" cy="${heightCx}"/></a:xfrm>
              <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
              <a:ln/>
            </pic:spPr>
          </pic:pic>
        </a:graphicData>
      </a:graphic>
    </wp:inline></w:drawing></w:r></w:p>`;

  if (caption) {
    out += p(caption, { bold: true, italic: true, align: 'center', fontSize: 21, spacingAfter: 160 });
  }
  return out;
}

module.exports = {
  escapeXml,
  p,
  h1,
  h2,
  h3,
  pageBreak,
  table,
  codeBlock,
  imageBlock,
};


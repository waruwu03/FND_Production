// generator/build.cjs
const fs = require('fs');
const { execSync } = require('child_process');

const { getFrontmatter } = require('./frontmatter.cjs');
const { getBab1 } = require('./bab1.cjs');
const { getBab2 } = require('./bab2.cjs');
const { getBab3 } = require('./bab3.cjs');
const { getBab4 } = require('./bab4.cjs');
const { getBab5 } = require('./bab5.cjs');
const { getLampiran } = require('./lampiran.cjs');

console.log("=== BUILDING CAPSTONE REPORT DOCUMENT ===");

const docHeader = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:cx="http://schemas.microsoft.com/office/drawing/2014/chartex" xmlns:cx1="http://schemas.microsoft.com/office/drawing/2015/9/8/chartex" xmlns:cx2="http://schemas.microsoft.com/office/drawing/2015/10/21/chartex" xmlns:cx3="http://schemas.microsoft.com/office/drawing/2016/5/9/chartex" xmlns:cx4="http://schemas.microsoft.com/office/drawing/2016/5/10/chartex" xmlns:cx5="http://schemas.microsoft.com/office/drawing/2016/5/11/chartex" xmlns:cx6="http://schemas.microsoft.com/office/drawing/2016/5/12/chartex" xmlns:cx7="http://schemas.microsoft.com/office/drawing/2016/5/13/chartex" xmlns:cx8="http://schemas.microsoft.com/office/drawing/2016/5/14/chartex" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:aink="http://schemas.microsoft.com/office/drawing/2016/ink" xmlns:am3d="http://schemas.microsoft.com/office/drawing/2017/model3d" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:oel="http://schemas.microsoft.com/office/2019/extlst" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:w16cex="http://schemas.microsoft.com/office/word/2018/wordml/cex" xmlns:w16cid="http://schemas.microsoft.com/office/word/2016/wordml/cid" xmlns:w16="http://schemas.microsoft.com/office/word/2018/wordml" xmlns:w16du="http://schemas.microsoft.com/office/word/2023/wordml/word16du" xmlns:w16sdtdh="http://schemas.microsoft.com/office/word/2020/wordml/sdtdatahash" xmlns:w16sdtfl="http://schemas.microsoft.com/office/word/2024/wordml/sdtformatlock" xmlns:w16se="http://schemas.microsoft.com/office/word/2015/wordml/symex" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk" xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" mc:Ignorable="w14 w15 w16se w16cid w16 w16cex w16sdtdh w16sdtfl w16du wp14"><w:body>`;

const docFooter = `<w:p><w:pPr><w:sectPr w:rsidR="00782DCF"><w:headerReference w:type="default" r:id="rId11"/><w:footerReference w:type="default" r:id="rId12"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1701" w:right="1701" w:bottom="1701" w:left="2268" w:header="708" w:footer="708" w:gutter="0"/><w:pgNumType w:start="1"/><w:cols w:space="720"/></w:sectPr></w:pPr></w:p></w:body></w:document>`;

console.log("Generating Frontmatter...");
const frontmatterXml = getFrontmatter();

console.log("Generating Bab I...");
const bab1Xml = getBab1();

console.log("Generating Bab II...");
const bab2Xml = getBab2();

console.log("Generating Bab III...");
const bab3Xml = getBab3();

console.log("Generating Bab IV...");
const bab4Xml = getBab4();

console.log("Generating Bab V & Daftar Pustaka...");
const bab5Xml = getBab5();

console.log("Generating Lampiran...");
const lampiranXml = getLampiran();

const fullDocumentXml = docHeader + 
  frontmatterXml + 
  bab1Xml + 
  bab2Xml + 
  bab3Xml + 
  bab4Xml + 
  bab5Xml + 
  lampiranXml + 
  docFooter;

console.log(`Full document XML length: ${fullDocumentXml.length.toLocaleString()} characters.`);

// Write to temp_template_extract/word/document.xml
fs.writeFileSync('temp_template_extract/word/document.xml', fullDocumentXml, 'utf8');
console.log("Successfully written to temp_template_extract/word/document.xml");

// Repack to docx
const outputFileName = 'Laporan_Capstone_SE_Implementasi_PT_Fortuna_Nusa_Dream.docx';

console.log(`Compressing to ${outputFileName}...`);
// Remove old file if exists
if (fs.existsSync(outputFileName)) {
  fs.unlinkSync(outputFileName);
}

const psCommand = `powershell -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('temp_template_extract', '${outputFileName}')"`;
execSync(psCommand, { stdio: 'inherit' });

console.log(`Document generated successfully: ${outputFileName}`);
const stats = fs.statSync(outputFileName);
console.log(`File size: ${(stats.size / 1024 / 1024).toFixed(2)} MB (${stats.size.toLocaleString()} bytes)`);


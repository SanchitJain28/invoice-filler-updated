const fs = require('fs');
const path = require('path');
const { fillInvoice } = require('./fill-invoice');

// shipments.json: array of objects, each with:
//   inputPdf: path to that invoice's prefilled source PDF (sender info already filled in)
//   ...rest same as fill-invoice.js shipment shape
const SHIPMENTS_PATH = path.join(__dirname, 'shipments.json');
const OUT_DIR = path.join(__dirname, 'output');

async function main() {
  const shipments = JSON.parse(fs.readFileSync(SHIPMENTS_PATH, 'utf8'));
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR);

  for (const shipment of shipments) {
    if (!shipment.inputPdf) {
      console.error(`Skipping ${shipment.invoiceNumber}: missing "inputPdf"`);
      continue;
    }
    const outName = `invoice-${shipment.invoiceNumber}.pdf`;
    await fillInvoice(shipment.inputPdf, shipment, path.join(OUT_DIR, outName));
  }
  console.log(`Done: ${shipments.length} invoices written to ${OUT_DIR}`);
}

main();

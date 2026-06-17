const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");


const FIXED = {
  receiver: {
    companyName: "United air freight SA",
    address: "Tnl servicios y logistica\nC/ GOLF 23 PARCELA 2.5 NAVE 4",
    postalCode: "28042",
    city: "MADRID",
    country: "Spain",
    countryCode: "34",
    phone: "917467197",
  },
  exportReason: "personal belongings",
  parcels: "1",
  weightKg: "0,50",
  dualUse: true,
  cites: true,
  permanentExport: true,
  declarant: {
    fullName: "RISHABH MANOJKUMAR JAIN",
    city: "MADRID",
    date: "18/06/26",
  },
};

const shipment = {
  invoiceNumber: "",
  receiverNationalId: "", 
  receiverVat: "",
  receiverFullName: "",
  items: [{ desc: "Paperback book", country: "Spain", value: 9 }],
  shippingCost: 0,
};

const eur = (n) => Number(n).toFixed(2).replace(".", ",");

async function fillInvoice(inputPath, shipment, outputPath) {
  const pdfBytes = fs.readFileSync(inputPath);
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const form = pdfDoc.getForm();

  const setText = (name, value) => {
    if (value === undefined || value === null || value === "") return;
    try {
      form.getTextField(name).setText(String(value));
    } catch (e) {
      console.warn(`Field not found or wrong type: ${name}`);
    }
  };

  const selectRadio = (name, value) => {
    try {
      form.getRadioGroup(name).select(value);
    } catch (e) {
      console.warn(`Radio group issue: ${name} -> ${value}`);
    }
  };

  // 1. Customs invoice type
  selectRadio("Marque esta casilla si su envío", "noncommercial");
  setText("Número factura de venta", shipment.invoiceNumber);

  // 2. Sender info — intentionally untouched, already prefilled in template.

  // 3. Receiver info
  selectRadio("empresa_2", "company_2");
  setText("Company name", FIXED.receiver.companyName);
  setText("numero de identificacion", shipment.receiverNationalId);
  setText("VAT number_2", shipment.receiverVat);
  setText(
    "Full name  nombre y dos apellidos cuando aplique_2",
    shipment.receiverFullName,
  );
  setText("Address  dirección  calle número_2", FIXED.receiver.address);
  setText("Postal Code  código postal_2", FIXED.receiver.postalCode);
  setText("City  ciudad_2", FIXED.receiver.city);
  setText("Country  país_2", FIXED.receiver.country);
  setText("country-code-receiver", FIXED.receiver.countryCode);
  setText("phone-number-receiver", FIXED.receiver.phone);

  // 4. Inventory of contents (page 1 rows: Desc.0..Desc.12)
  let total = 0;
  shipment.items.forEach((item, i) => {
    const subtotal = item.value; // qty always 1 per your spec; value == subtotal
    total += subtotal;
    setText(`Desc.${i}`, item.desc);
    setText(`Country.${i}`, item.country);
    setText(`Value.${i}`, eur(item.value));
    setText(`Subtotal.${i}`, eur(subtotal));
  });
  total += Number(shipment.shippingCost) || 0;
  setText("Text1", eur(shipment.shippingCost || 0)); // page 1 shipping cost cell
  setText("Overall Total", eur(total)); // page 3 grand total field

  // 5. Reason for export
  selectRadio("export reason", FIXED.exportReason);

  // 6. Shipment details
  setText("Número total de paquetes", FIXED.parcels);
  setText("Peso total de paquetes", FIXED.weightKg);
  setText("Portes de envío", eur(shipment.shippingCost || 0));

  // 7, 8, 9 declarations
  selectRadio("dual use", FIXED.dualUse ? "yes" : "no");
  selectRadio("CITES", FIXED.cites ? "yes_2" : "no_2");
  selectRadio("permanent-export", FIXED.permanentExport ? "yes_3" : "no_3");

  // Signature block
  setText(
    "Full name  nombre y dos apellidos cuando aplique_3",
    FIXED.declarant.fullName,
  );
  setText("City  ciudad_3", FIXED.declarant.city);
  setText("Date  Fecha dd  mm  aa", FIXED.declarant.date);

  form.flatten();
  const outBytes = await pdfDoc.save();
  fs.writeFileSync(outputPath, outBytes);
  console.log(`Saved: ${outputPath}`);
}

module.exports = { fillInvoice, FIXED };

if (require.main === module) {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    console.error("Usage: node fill-invoice.js <input.pdf> <output.pdf>");
    process.exit(1);
  }
  fillInvoice(inputPath, shipment, outputPath);
}

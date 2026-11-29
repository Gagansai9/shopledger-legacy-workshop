var test = require('node:test');
var assert = require('node:assert/strict');

var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');
var coupons = require('../lib/coupons');

function inMemoryOrder(items, coupon) {
  return {
    id: 1,
    customer: 'Test customer',
    paymentMode: 'cash',
    status: 'completed',
    coupon: coupon || '',
    items: items
  };
}

test('invoice uses the HSN GST rate and split used for billing', function () {
  var items = [{ id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 2 }];
  var billed = pricing.computeTotals(items, '');
  var printed = invoice.computeInvoiceFigures(inMemoryOrder(items, ''));

  assert.equal(billed.lines[0].gstPercent, 5);
  assert.equal(billed.tax, 10);
  assert.equal(billed.cgst, 5);
  assert.equal(billed.sgst, 5);
  assert.equal(billed.total, 210);

  assert.equal(printed.rows[0].gstPercent, 5);
  assert.equal(printed.tax, 10);
  assert.equal(printed.cgst, 5);
  assert.equal(printed.sgst, 5);
  assert.equal(printed.total, 210);
});

test('invoice uses the billed SAVE10 cap and applies it before GST', function () {
  var items = [{ id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 1000, qty: 2 }];
  var billed = pricing.computeTotals(items, 'SAVE10');
  var printed = invoice.computeInvoiceFigures(inMemoryOrder(items, 'SAVE10'));

  assert.equal(billed.discount, 150);
  assert.equal(billed.tax, 92.5);
  assert.equal(billed.total, 1942.5);

  assert.equal(printed.tax, 92.5);
  assert.equal(printed.discount, 150);
  assert.equal(printed.total, 1942.5);
});

test('invoice does not apply SAVE10 below its minimum order subtotal', function () {
  var items = [{ id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 4 }];
  var billed = pricing.computeTotals(items, 'SAVE10');
  var validation = coupons.validate('SAVE10', 400);
  var printed = invoice.computeInvoiceFigures(inMemoryOrder(items, 'SAVE10'));

  assert.equal(validation.valid, false);
  assert.equal(billed.discount, 0);
  assert.equal(billed.tax, 20);
  assert.equal(billed.total, 420);

  assert.equal(printed.discount, 0);
  assert.equal(printed.tax, 20);
  assert.equal(printed.total, 420);
});

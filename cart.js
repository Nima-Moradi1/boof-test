// این فایل که تقریبا ساده است علنا این شکلی میریم جلو که وقتی تعداد محصول تغیر میکنه
// لیسنر های مربوط به "تعداد" اجرا میشن و میان دوباره تعداد و قیمت سفارشو محاسبه میکنن و تمام!

import { createWatcher } from "./watcher.js";
import { createStore } from "./store.js";
import { products as menu } from "./products.js";

export function createCart() {
  const products = createStore("cart");

  const totals = createWatcher({
    totalCount: 0,
    subtotal: 0,
    total: 0,
  });

  function updateOrder() {
    const count = products.sum(product => product.get("count"));

    const subtotal = products.sum(product => {
      return product.get("price") * product.get("count");
    });

    totals.set("totalCount", count);
    totals.set("subtotal", subtotal);
    totals.set("total", subtotal);
  }

  menu.forEach(item => {
    const product = createWatcher({
      ...item,
      count: 0,
    });

    products.add(item.id, product);

    product.watch("count", updateOrder);
  });

  function changeCount(id, amount) {
    const product = products.get(id);

    if (!product || !Number.isInteger(amount)) return false;

    const count = Math.max(0, product.get("count") + amount);

    return product.set("count", count);
  }

  function getItems() {
    const items = [];

    products.forEach(product => {
      if (product.get("count") > 0) {
        items.push({ ...product.target });
      }
    });

    return items;
  }

  return { products, totals, changeCount, getItems };
}
// این فایل که تقریبا ساده است علنا این شکلی میریم جلو که وقتی تعداد محصول تغیر میکنه
// لیسنر های مربوط به "تعداد" اجرا میشن و میان دوباره تعداد و قیمت سفارشو محاسبه میکنن و تمام!

// اپدیت کارهای جدیدی که کردم : لاجیک داستان به صورت کلی این شکلی پیش میره :
// 1. وقتی تعداد محصول تغیر میکنه، لیسنر مربوط به اون محصول اجرا میشه و تابع updateOrder صدا زده میشه
// 2. تابع updateOrder تعداد کل و قیمت کل رو محاسبه میکنه و توی totals ست میکنه
// 3. بعد از اون تابع updateDelivery صدا زده میشه و هزینه ارسال و قیمت نهایی محاسبه میشه و توی totals ست میشه
// 4. بعد از اون تابع updateContinue صدا زده میشه و بررسی میکنه که آیا کاربر میتونه ادامه بده یا نه و توی totals ست میکنه
// 5. در نهایت توی totals همه چیز آپدیت میشه و میتونیم ازش استفاده کنیم
// نکته مهم : وقتی نوع سفارش تغییر میکنه، باید فیلد های مربوط به اون نوع سفارش رو هم ریست کنیم و دوباره بررسی کنیم که آیا کاربر میتونه ادامه بده یا نه

// ----- اپدیت کامیت جدید ------
// واسه بخش ذخیره کردن سفارش این اپدیتو دادم که اگه صفحه رو رفرش کردیم تعداد محصول و سبد باقی بمونه
// واسه همین توی ساخت انبار دیگه میایم استوریج رو در نظر میگیریم که بگیم کجا ذخیره بشه 
// 2. میایم سریالایز میکنیم که با فرمت جیسون دیتای محصول رو ذخیره کنیم
// 3. اگه کاربر صفحه رو رفرش کرد و ما اومدیم یه اطلاعاتی رو از مرورگر خوندیم باید پروداکت مربوط به اون ایدی رو پیدا کنیم و تعدادش رو به مقدار قبلیه برگردونیم
/// 4. در نهایت توی حلقه ای که روی منو زدیم هم اومدیم قبل اینکه بذاریم یوزر چیزی کم و زیاد کنه اول پروداکت هارو لود کردیم که درست بازیابی بشه و محاسبه بشه 
// 5. الان دیگه هروقت یوزر تعداد یه محصولو تغییر بده هم جمع سفارش محاسبه میشه هم اطلاعات ذخیره میشه.

import { createWatcher } from "./watcher.js";
import { createStore } from "./store.js";
import { products as menu } from "./products.js";

export function createCart(storage) {
  const products = createStore("cart", {
   storage,
   serialize: (product, id) => {
    const count = product.get("count");
     if (count === 0) return null;
      return { id, count };
    },
  deserialize: (record, store) => {
    if (!record || !store.has(record.id)) return;
     if (!Number.isInteger(record.count) || record.count < 0) return;
    store.get(record.id).set("count", record.count);
  },
});

   const delivery = createWatcher({
    type: "",
    tableNumber: "",
    address: "",
    onlyDineIn: false,
  });

  const totals = createWatcher({
     totalCount: 0,
    subtotal: 0,
    deliveryFee: 0,
    total: 0,
    canContinue: false,
    summary: null,
  });
   let isClearing = false;

    function isDeliveryValid() {
    const type = delivery.get("type");

    if (type === "dineIn") {
      const table = Number(delivery.get("tableNumber"));

      return Number.isInteger(table) && table >= 1 && table <= 20;
    }

    if (type === "courier") {
      return delivery.get("address").trim().length >= 10;
    }

    return type === "takeaway";
  }

 function updateContinue() {
    const valid = totals.get("totalCount") > 0 && isDeliveryValid();

    totals.set("canContinue", valid);
    totals.set("summary", null);
  }

function updateDelivery() {
    const subtotal = totals.get("subtotal");

    let fee = 0;

    if (delivery.get("type") === "courier" && subtotal < 500000) {
      fee = 30000;
    }

    totals.set("deliveryFee", fee);
    totals.set("total", subtotal + fee);

    updateContinue();
  }

  function updateOrder() {
    const count = products.sum(product => product.get("count"));

    const subtotal = products.sum(product => {
      return product.get("price") * product.get("count");
    });
      const onlyDineIn = products.some(product => {
      return product.get("onlyDineIn") && product.get("count") > 0;
    });

    totals.set("totalCount", count);
    totals.set("subtotal", subtotal);
    delivery.set("onlyDineIn", onlyDineIn);

   const type = delivery.get("type");

   if (onlyDineIn && (type === "courier" || type === "takeaway")) {
      delivery.set("type", "");
    } else {
      updateDelivery();
    }
  }
 delivery.watch("type", () => {
    delivery.set("tableNumber", "");
    delivery.set("address", "");

    if (!isClearing) updateDelivery();
  });

  delivery.watch("tableNumber", () => {
    if (!isClearing && delivery.get("type") === "dineIn") {
      updateContinue();
    }
  });

   delivery.watch("address", () => {
    if (!isClearing && delivery.get("type") === "courier") {
      updateContinue();
    }
  });

menu.forEach(item => {
  const product = createWatcher({
    ...item,
    count: 0,
  });
  products.add(item.id, product);
});
products.load();
updateOrder();
products.forEach(product => {
  product.watch("count", () => {
    if (isClearing) return;

    updateOrder();
    products.save();
  });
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

function setDeliveryType(type) {
    if (!["", "dineIn", "takeaway", "courier"].includes(type)) {
      return false;
    }

    if (delivery.get("onlyDineIn") && ["courier", "takeaway"].includes(type)) {
      return false;
    }

    return delivery.set("type", type);
  }

function setTableNumber(value) {
    if (delivery.get("type") !== "dineIn") return false;

    return delivery.set("tableNumber", String(value));
  }

  function setAddress(value) {
    if (delivery.get("type") !== "courier") return false;

    return delivery.set("address", String(value));
  }

function submit() {
    if (!totals.get("canContinue")) return;

    const summary = {
      items: getItems(),
      type: delivery.get("type"),
      tableNumber: delivery.get("tableNumber"),
      address: delivery.get("address").trim(),
      subtotal: totals.get("subtotal"),
      deliveryFee: totals.get("deliveryFee"),
      total: totals.get("total"),
    };

    totals.set("summary", summary);

    return summary;
  }

function clearCart() {
  isClearing = true;
  try {
    products.forEach(product => {
      product.set("count", 0);
    });

    delivery.set("type", "");
  } finally {
    isClearing = false;
  }

  updateOrder();
  products.save();
}

  return { products, delivery, totals, changeCount, getItems, setDeliveryType, setTableNumber, setAddress, submit, clearCart };
}

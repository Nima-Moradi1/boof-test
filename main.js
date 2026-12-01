
// تا الان دیگه منطق تقریبا توی فایل های cart و store و watcher بوده و کدش رو نوشتیم
// الان دیگه اومدیم اینجا یوآی رو متصل کردیم ایمپورت ها و .. رو انجام دادیم که وصل شه

import { createCart } from "./cart.js";

const cart = createCart();

const getElement = id => document.getElementById(id);

const format = number => number.toLocaleString("fa-IR");

// محصولات سبد خرید

cart.products.forEach((product, id) => {
   product.watch("init", () => {
     const template = getElement("product-template");
    const row = template.content.firstElementChild.cloneNode(true);

    const name = row.querySelector(".name");
 const quantity = row.querySelector(".quantity");
    const plus = row.querySelector(".plus");
 const minus = row.querySelector(".minus");

    name.textContent =
      product.get("name") + " - " + format(product.get("price"));

    if (product.get("onlyDineIn")) {
      name.textContent += " (فقط سالن)";
    }

     plus.onclick = () => cart.changeCount(id, 1);
    minus.onclick = () => cart.changeCount(id, -1);

    getElement("menu").append(row);

    let cartRow;

 function updateProduct() {
      const count = product.get("count");

      quantity.textContent = count;
      minus.disabled = count === 0;

      if (count === 0) {
         if (cartRow) {
          cartRow.remove();
          cartRow = null;
        }

        return;
      }

      if (!cartRow) {
        cartRow = document.createElement("p");
        getElement("cart").append(cartRow);
      }

      cartRow.textContent = product.get("name") + " × " + count;
    }
 product.watch("count", updateProduct);

    updateProduct();
  });
});

// توتال و جمع خرید

const fields = {
  totalCount: "count",
  subtotal: "subtotal",
  deliveryFee: "fee",
  total: "total",
};

 Object.entries(fields).forEach(([prop, id]) => {
  function update() {
    getElement(id).textContent = format(cart.totals.get(prop));
  }

  cart.totals.watch(prop, update);
  cart.totals.watch("init", update);
});

function updateButton() {
  getElement("continue").disabled = !cart.totals.get("canContinue");
}

cart.totals.watch("canContinue", updateButton);
cart.totals.watch("init", updateButton);

// دلیوری محصول

 function updateDeliveryType() {
   const type = cart.delivery.get("type");

  getElement("delivery").value = type;
  getElement("table-field").hidden = type !== "dineIn";
  getElement("address-field").hidden = type !== "courier";
}

function updateOptions() {
  const onlyDineIn = cart.delivery.get("onlyDineIn");

   getElement("delivery").querySelector('[value="courier"]').disabled = onlyDineIn;
   getElement("delivery").querySelector('[value="takeaway"]').disabled = onlyDineIn;
}

  cart.delivery.watch("type", updateDeliveryType);
cart.delivery.watch("onlyDineIn", updateOptions);

cart.delivery.watch("tableNumber", event => {
  getElement("table").value = event.now;
});

cart.delivery.watch("address", event => {
  getElement("address").value = event.now;
});

  cart.delivery.watch("init", () => {
   updateDeliveryType();
   updateOptions();
  });

// خلاصه سفارش مون

cart.totals.watch("summary", event => {
  const summary = event.now;

  if (!summary) {
    getElement("summary").textContent = "";
    return;
  }

  const types = {
    dineIn: "سالن",
    takeaway: "بیرون‌بر",
    courier: "پیک",
  };

  const lines = summary.items.map(item => {
    return item.name + " × " + item.count;
  });

  lines.push("نوع تحویل: " + types[summary.type]);

  if (summary.type === "dineIn") {
    lines.push("شماره میز: " + summary.tableNumber);
  }

  if (summary.type === "courier") {
    lines.push("نشانی: " + summary.address);
  }

  lines.push("جمع کالاها: " + format(summary.subtotal));
  lines.push("هزینه ارسال: " + format(summary.deliveryFee));
  lines.push("مبلغ نهایی: " + format(summary.total));

  getElement("summary").textContent = lines.join("\n");
});

// ایونت های یوآی

 getElement("delivery").onchange = event => {
  cart.setDeliveryType(event.target.value);
 };

getElement("table").oninput = event => {
  cart.setTableNumber(event.target.value);
};

getElement("address").oninput = event => {
  cart.setAddress(event.target.value);
};

 getElement("continue").onclick = cart.submit;
 getElement("clear").onclick = cart.clearCart;

cart.products.forEach(product => product.raise("init"));

cart.delivery.raise("init");
cart.totals.raise("init");
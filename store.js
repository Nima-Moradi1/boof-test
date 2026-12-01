// منطق کلی این چیزی که نوشتم اینه که یه انبار داریم علنا که دیتا هارو بر اساس آیدی نگهداری میکنیم
// توی مرحله قبل هم که یه واچر نوشتیم که ایونت ها رو مدیریت کنیم
// از همون واچر میایم استفاده میکنیم اینجا

import { createWatcher } from "./watcher.js";

export function createStore(name, options = {}) {
  const items = new Map();
  const events = createWatcher({});

  const serialize = options.serialize || ((value, key) => {
    return { key, value };
  });

  const deserialize = options.deserialize || ((record, store) => {
    store.add(record.key, record.value);
  });

  function add(key, value) {
    items.set(key, value);
    events.raise("add", { name: "add", key, value });

    return store;
  }

  function get(key) {
    return items.get(key);
  }

  function has(key) {
    return items.has(key);
  }

  function remove(key) {
    if (!has(key)) return store;

    const value = get(key);

    items.delete(key);
    events.raise("delete", { name: "delete", key, value });

    return store;
  }

  function clear() {
    items.clear();
    events.raise("clear", { name: "clear" });

    return store;
  }

  function forEach(fn) {
    items.forEach((value, key) => fn(value, key));
  }

  function sum(fn) {
    let total = 0;

    forEach((value, key) => {
      total += fn(value, key);
    });

    return total;
  }

  function some(fn) {
    for (const [key, value] of items) {
      if (fn(value, key)) return true;
    }

    return false;
  }

  function watch(name, fn) {
    return events.watch(name, fn);
  }

  function save() {
    const storage = options.storage || globalThis.localStorage;

    if (!storage) return;

    const records = [];

    forEach((value, key) => {
      const record = serialize(value, key);

      if (record !== null && record !== undefined && record !== false) {
        records.push(record);
      }
    });

    storage.setItem(name, JSON.stringify(records));
  }

  function load() {
    const storage = options.storage || globalThis.localStorage;

    if (!storage) return;

    const data = storage.getItem(name);

    if (data === null) return;

    let records;

    try {
      records = JSON.parse(data);
    } catch {
      return;
    }

    if (!Array.isArray(records)) return;

    records.forEach(record => deserialize(record, store));
  }

  const store = {
    get size() {
      return items.size;
    },
    add,
    get,
    has,
    delete: remove,
    clear,
    forEach,
    sum,
    some,
    watch,
    save,
    load,
  };

  return store;
}
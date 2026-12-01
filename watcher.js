// این فانکشن که ما نوشتیم علنا کلا 4 تا کار میکنه 
// با اولی مقدار رو فقط میخونیم 
// با دومی مقدار ها رو میتونیم تغییر بدیم
// با واچ مون میایم یه لیسنر ثبت میکنیم
// با اخری هم که لیسنر ها رو اجرا میکنیم 

export function createWatcher(target, initialListeners = {}) {
  const listeners = new Map();
  const updating = new Set();

  function get(prop) {
    return target[prop];
  }

  function watch(name, fn) {
    if (!listeners.has(name)) {
      listeners.set(name, []);
    }

    const list = listeners.get(name);
    const callback = data => fn.call(target, data);

    list.push(callback);

    return () => {
      const index = list.indexOf(callback);

      if (index !== -1) {
        list.splice(index, 1);
      }
    };
  }

  function listenerExecuter(name, data) {
    const list = listeners.get(name);

    if (!list) return;

    list.slice().forEach(fn => fn(data));
  }

  function set(prop, value) {
    const oldValue = get(prop);

    if (Object.is(oldValue, value)) return false;

    if (updating.has(prop)) {
      throw new Error("Recursive set: " + String(prop));
    }

    updating.add(prop);

    try {
      target[prop] = value;

      listenerExecuter(prop, {
        name: prop,
        watcher,
        target,
        then: oldValue,
        now: value,
      });
    } finally {
      updating.delete(prop);
    }

    return true;
  }

  const watcher = { target, get, set, watch, listenerExecuter };

  Object.keys(initialListeners).forEach(name => {
    watch(name, initialListeners[name]);
  });

  return watcher;
}
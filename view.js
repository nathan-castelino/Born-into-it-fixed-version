(function() {
  "use strict";
  var BOOL = {
    allowfullscreen: 1,
    async: 1,
    autofocus: 1,
    autoplay: 1,
    checked: 1,
    controls: 1,
    default: 1,
    defer: 1,
    disabled: 1,
    formnovalidate: 1,
    hidden: 1,
    inert: 1,
    ismap: 1,
    itemscope: 1,
    loop: 1,
    multiple: 1,
    muted: 1,
    novalidate: 1,
    open: 1,
    playsinline: 1,
    readonly: 1,
    required: 1,
    reversed: 1,
    selected: 1
  };
  var EVT = {
    doubleclick: "dblclick"
  };
  function look(path, scope) {
    if (!Array.isArray(path)) {
      return path.k;
    }
    var v = scope[path[0]];
    for (var i = 1; i < path.length; i++) {
      if (v == null) {
        return undefined;
      }
      v = v[path[i]];
    }
    return v;
  }
  function text(v) {
    if (v == null || typeof v === "boolean") {
      return "";
    }
    if (Array.isArray(v)) {
      return v.map(text).join("");
    }
    return String(v);
  }
  function join(parts, scope) {
    var s = "";
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      s += typeof p === "string" ? p : text(look(p, scope));
    }
    return s;
  }
  function build(nodes, scope, pre, out) {
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i], key = pre + i;
      if (typeof n === "string") {
        out.push({
          k: key,
          t: n
        });
        continue;
      }
      if (n.h) {
        for (var x = 0; x < n.h.length; x++) {
          var part = n.h[x], pk = key + "." + x;
          if (typeof part === "string") {
            out.push({
              k: pk,
              t: part
            });
          } else {
            out.push({
              k: pk,
              e: "span",
              a: {},
              on: null,
              c: [ {
                k: "0",
                t: text(look(part, scope))
              } ]
            });
          }
        }
        continue;
      }
      if (n.f) {
        var list = look(n.f, scope);
        if (list && list.length) {
          for (var j = 0; j < list.length; j++) {
            var s = Object.create(scope);
            s[n.as] = list[j];
            s.$index = j;
            build(n.c, s, key + ":" + j + ".", out);
          }
        }
        continue;
      }
      if (n.i) {
        if (look(n.i, scope)) {
          build(n.c, scope, key + "?", out);
        }
        continue;
      }
      var a = {}, on = null, name;
      for (name in n.a) {
        var spec = n.a[name];
        a[name] = typeof spec === "string" ? spec : spec.v ? look(spec.v, scope) : join(spec.p, scope);
      }
      if (n.o) {
        on = {};
        for (name in n.o) {
          on[name] = look(n.o[name], scope);
        }
      }
      var ch = [];
      if (n.c) {
        build(n.c, scope, "", ch);
      }
      out.push({
        k: key,
        e: n.e,
        a: a,
        on: on,
        c: ch
      });
    }
    return out;
  }
  function setAttr(el, name, val) {
    var ad = /^(aria|data)-/.test(name);
    if (val == null || val === false && !ad) {
      el.removeAttribute(name);
      sync(el, name, false);
      return;
    }
    if (val === true) {
      val = ad ? "true" : BOOL[name] ? "" : "true";
    } else if (val === false) {
      val = "false";
    }
    val = String(val);
    if (name === "class" && el.classList && el.classList.contains("sda-in")) {
      val += " sda-in";
    }
    el.setAttribute(name, val);
    sync(el, name, val);
  }
  function sync(el, name, val) {
    if (name === "value" && "value" in el) {
      el.value = val === false ? "" : val;
    } else if ((name === "checked" || name === "selected" || name === "muted") && name in el) {
      el[name] = val !== false;
    }
  }
  function bind(el, type, fn) {
    var h = el.__h || (el.__h = {});
    if (!(type in h)) {
      el.addEventListener(type, function(e) {
        var f = el.__h[type];
        if (typeof f === "function") {
          f(e);
        }
      });
    }
    h[type] = fn;
  }
  function evName(n) {
    var t = n.slice(2).toLowerCase();
    return EVT[t] || t;
  }
  function create(v) {
    if (v.t !== undefined) {
      v.d = document.createTextNode(v.t);
      return v.d;
    }
    var el = document.createElement(v.e), name;
    v.d = el;
    for (name in v.a) {
      setAttr(el, name, v.a[name]);
    }
    if (v.on) {
      for (name in v.on) {
        bind(el, evName(name), v.on[name]);
      }
    }
    for (var i = 0; i < v.c.length; i++) {
      el.appendChild(create(v.c[i]));
    }
    return el;
  }
  function same(a, b) {
    return a.t !== undefined ? b.t !== undefined : b.t === undefined && a.e === b.e;
  }
  function update(o, n) {
    var d = n.d = o.d, name;
    if (n.t !== undefined) {
      if (o.t !== n.t) {
        d.nodeValue = n.t;
      }
      return;
    }
    for (name in n.a) {
      if (n.a[name] !== o.a[name]) {
        setAttr(d, name, n.a[name]);
      }
    }
    for (name in o.a) {
      if (!(name in n.a)) {
        d.removeAttribute(name);
      }
    }
    if (o.on) {
      for (name in o.on) {
        if (!n.on || !(name in n.on)) {
          d.__h[evName(name)] = null;
        }
      }
    }
    if (n.on) {
      for (name in n.on) {
        bind(d, evName(name), n.on[name]);
      }
    }
    patch(d, o.c, n.c);
  }
  function patch(parent, oldCh, newCh) {
    var map = Object.create(null), i, o, n, k;
    for (i = 0; i < oldCh.length; i++) {
      map[oldCh[i].k] = oldCh[i];
    }
    for (i = 0; i < newCh.length; i++) {
      n = newCh[i];
      o = map[n.k];
      if (o && same(o, n)) {
        delete map[n.k];
        update(o, n);
      } else {
        create(n);
      }
    }
    for (k in map) {
      var d = map[k].d;
      if (d && d.parentNode === parent) {
        parent.removeChild(d);
      }
    }
    var next = parent.firstChild;
    for (i = 0; i < newCh.length; i++) {
      n = newCh[i];
      if (n.d !== next) {
        parent.insertBefore(n.d, next);
      } else {
        next = next.nextSibling;
      }
    }
  }
  function View(props) {
    this.props = props || {};
  }
  View.prototype.setState = function(p, cb) {
    (this.__q || (this.__q = [])).push(p);
    if (typeof cb === "function") {
      (this.__cb || (this.__cb = [])).push(cb);
    }
    this.__later();
  };
  View.prototype.forceUpdate = function(cb) {
    this.__force = true;
    if (typeof cb === "function") {
      (this.__cb || (this.__cb = [])).push(cb);
    }
    this.__later();
  };
  View.prototype.__later = function() {
    if (this.__busy) {
      return;
    }
    this.__busy = true;
    var self = this;
    Promise.resolve().then(function() {
      self.__flush();
    });
  };
  View.prototype.__flush = function() {
    this.__busy = false;
    var prev = this.state, next = prev || {}, q = this.__q || [], cbs = this.__cb || [];
    var changed = !!this.__force;
    this.__q = [];
    this.__cb = [];
    this.__force = false;
    for (var i = 0; i < q.length; i++) {
      var p = q[i];
      if (typeof p === "function") {
        p = p.call(this, next, this.props);
      }
      if (p != null) {
        next = Object.assign({}, next, p);
        changed = true;
      }
    }
    if (changed) {
      this.state = next;
      try {
        this.__draw();
      } catch (e) {
        if (window.console) {
          console.error(e);
        }
      }
      if (typeof this.componentDidUpdate === "function") {
        try {
          this.componentDidUpdate(this.props, prev || {});
        } catch (e2) {
          if (window.console) {
            console.error(e2);
          }
        }
      }
    }
    for (var j = 0; j < cbs.length; j++) {
      try {
        cbs[j].call(this);
      } catch (e3) {
        if (window.console) {
          console.error(e3);
        }
      }
    }
  };
  View.prototype.__draw = function() {
    var vals = (typeof this.values === "function" ? this.values() : null) || {};
    var out = build(View.__tpl, vals, "", []);
    patch(this.__root, this.__vn || [], out);
    this.__vn = out;
    if (View.__after) {
      View.__after();
    }
  };
  View.start = function(C) {
    var go = function() {
      var el = document.getElementById("view-template");
      View.__tpl = JSON.parse(el.textContent);
      var inst = new C({});
      inst.__root = document.body;
      inst.__draw();
      if (typeof inst.componentDidMount === "function") {
        try {
          inst.componentDidMount();
        } catch (e) {
          if (window.console) {
            console.error(e);
          }
        }
      }
      window.addEventListener("pagehide", function() {
        if (typeof inst.componentWillUnmount === "function") {
          try {
            inst.componentWillUnmount();
          } catch (e) {}
        }
      });
      motion();
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", go);
    } else {
      go();
    }
  };
  function motion() {
    var sel = View.reveal || [];
    var ok = false;
    try {
      ok = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()"));
    } catch (e) {}
    if (ok) {
      return;
    }
    var root = document.documentElement;
    root.classList.add("no-sda");
    var bars = document.querySelectorAll(".sprog");
    if (bars.length) {
      var tick = false;
      var paint = function() {
        tick = false;
        var max = root.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        for (var i = 0; i < bars.length; i++) {
          bars[i].style.transform = "scaleX(" + p + ")";
        }
      };
      window.addEventListener("scroll", function() {
        if (!tick) {
          tick = true;
          requestAnimationFrame(paint);
        }
      }, {
        passive: true
      });
      window.addEventListener("resize", paint);
      paint();
    }
    if (!sel.length) {
      return;
    }
    var q = sel.join(",");
    if (typeof IntersectionObserver === "undefined") {
      root.classList.remove("no-sda");
      return;
    }
    var io = new IntersectionObserver(function(es) {
      es.forEach(function(e) {
        if (e.isIntersecting) {
          e.target.classList.add("sda-in");
          io.unobserve(e.target);
        }
      });
    }, {
      rootMargin: "0px 0px -8% 0px"
    });
    var scan = function() {
      var els;
      try {
        els = document.querySelectorAll(q);
      } catch (e) {
        return;
      }
      for (var i = 0; i < els.length; i++) {
        if (!els[i].__seen) {
          els[i].__seen = true;
          io.observe(els[i]);
        }
      }
    };
    scan();
    View.__after = scan;
  }
  window.View = View;
})();

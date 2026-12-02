(function () {
  'use strict';

  // https://d3js.org/d3-quadtree/ v3.0.2 Copyright 2010-2026 Mike Bostock
  function tree_add(d) {
    const x = +this._x.call(null, d),
        y = +this._y.call(null, d);
    return add(this.cover(x, y), x, y, d);
  }

  function add(tree, x, y, d) {
    if (isNaN(x) || isNaN(y)) return tree; // ignore invalid points

    var parent,
        node = tree._root,
        leaf = {data: d},
        x0 = tree._x0,
        y0 = tree._y0,
        x1 = tree._x1,
        y1 = tree._y1,
        xm,
        ym,
        xp,
        yp,
        right,
        bottom,
        i,
        j;

    // If the tree is empty, initialize the root as a leaf.
    if (!node) return tree._root = leaf, tree;

    // Find the existing leaf for the new point, or add it.
    while (node.length) {
      if (right = x >= (xm = (x0 + x1) / 2)) x0 = xm; else x1 = xm;
      if (bottom = y >= (ym = (y0 + y1) / 2)) y0 = ym; else y1 = ym;
      if (parent = node, !(node = node[i = bottom << 1 | right])) return parent[i] = leaf, tree;
    }

    // Is the new point is exactly coincident with the existing point?
    xp = +tree._x.call(null, node.data);
    yp = +tree._y.call(null, node.data);
    if (x === xp && y === yp) return leaf.next = node, parent ? parent[i] = leaf : tree._root = leaf, tree;

    // Otherwise, split the leaf node until the old and new point are separated.
    do {
      parent = parent ? parent[i] = new Array(4) : tree._root = new Array(4);
      if (right = x >= (xm = (x0 + x1) / 2)) x0 = xm; else x1 = xm;
      if (bottom = y >= (ym = (y0 + y1) / 2)) y0 = ym; else y1 = ym;
    } while ((i = bottom << 1 | right) === (j = (yp >= ym) << 1 | (xp >= xm)));
    return parent[j] = node, parent[i] = leaf, tree;
  }

  function addAll(data) {
    if (!Array.isArray(data)) data = Array.from(data);
    const n = data.length;
    const xz = new Float64Array(n);
    const yz = new Float64Array(n);
    let x0 = Infinity, y0 = x0, x1 = -x0, y1 = x1;

    // Compute the points and their extent.
    for (let i = 0, d, x, y; i < n; ++i) {
      if (isNaN(x = +this._x.call(null, d = data[i])) || isNaN(y = +this._y.call(null, d))) {
        xz[i] = NaN;
        continue;
      }
      xz[i] = x;
      yz[i] = y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }

    // If there were no (valid) points, abort.
    if (x0 > x1 || y0 > y1) return this;

    // Expand the tree to cover the new points.
    this.cover(x0, y0).cover(x1, y1);

    // Add the new points.
    for (let i = 0; i < n; ++i) {
      add(this, xz[i], yz[i], data[i]);
    }

    return this;
  }

  function tree_cover(x, y) {
    if (isNaN(x = +x) || isNaN(y = +y)) return this; // ignore invalid points

    var x0 = this._x0,
        y0 = this._y0,
        x1 = this._x1,
        y1 = this._y1;

    // If the quadtree has no extent, initialize them.
    // Integer extent are necessary so that if we later double the extent,
    // the existing quadrant boundaries don’t change due to floating point error!
    if (isNaN(x0)) {
      x1 = (x0 = Math.floor(x)) + 1;
      y1 = (y0 = Math.floor(y)) + 1;
    }

    // Otherwise, double repeatedly to cover.
    else {
      var z = x1 - x0 || 1,
          node = this._root,
          parent,
          i;

      while (x0 > x || x >= x1 || y0 > y || y >= y1) {
        i = (y < y0) << 1 | (x < x0);
        parent = new Array(4), parent[i] = node, node = parent, z *= 2;
        switch (i) {
          case 0: x1 = x0 + z, y1 = y0 + z; break;
          case 1: x0 = x1 - z, y1 = y0 + z; break;
          case 2: x1 = x0 + z, y0 = y1 - z; break;
          case 3: x0 = x1 - z, y0 = y1 - z; break;
        }
      }

      if (this._root && this._root.length) this._root = node;
    }

    this._x0 = x0;
    this._y0 = y0;
    this._x1 = x1;
    this._y1 = y1;
    return this;
  }

  function tree_data() {
    var data = [];
    this.visit(function(node) {
      if (!node.length) do data.push(node.data); while (node = node.next)
    });
    return data;
  }

  function tree_extent(_) {
    return arguments.length
        ? this.cover(+_[0][0], +_[0][1]).cover(+_[1][0], +_[1][1])
        : isNaN(this._x0) ? undefined : [[this._x0, this._y0], [this._x1, this._y1]];
  }

  function Quad(node, x0, y0, x1, y1) {
    this.node = node;
    this.x0 = x0;
    this.y0 = y0;
    this.x1 = x1;
    this.y1 = y1;
  }

  function tree_find(x, y, radius) {
    var data,
        x0 = this._x0,
        y0 = this._y0,
        x1,
        y1,
        x2,
        y2,
        x3 = this._x1,
        y3 = this._y1,
        quads = [],
        node = this._root,
        q,
        i;

    if (node) quads.push(new Quad(node, x0, y0, x3, y3));
    if (radius == null) radius = Infinity;
    else {
      x0 = x - radius, y0 = y - radius;
      x3 = x + radius, y3 = y + radius;
      radius *= radius;
    }

    while (q = quads.pop()) {

      // Stop searching if this quadrant can’t contain a closer node.
      if (!(node = q.node)
          || (x1 = q.x0) > x3
          || (y1 = q.y0) > y3
          || (x2 = q.x1) < x0
          || (y2 = q.y1) < y0) continue;

      // Bisect the current quadrant.
      if (node.length) {
        var xm = (x1 + x2) / 2,
            ym = (y1 + y2) / 2;

        quads.push(
          new Quad(node[3], xm, ym, x2, y2),
          new Quad(node[2], x1, ym, xm, y2),
          new Quad(node[1], xm, y1, x2, ym),
          new Quad(node[0], x1, y1, xm, ym)
        );

        // Visit the closest quadrant first.
        if (i = (y >= ym) << 1 | (x >= xm)) {
          q = quads[quads.length - 1];
          quads[quads.length - 1] = quads[quads.length - 1 - i];
          quads[quads.length - 1 - i] = q;
        }
      }

      // Visit this point. (Visiting coincident points isn’t necessary!)
      else {
        var dx = x - +this._x.call(null, node.data),
            dy = y - +this._y.call(null, node.data),
            d2 = dx * dx + dy * dy;
        if (d2 < radius) {
          var d = Math.sqrt(radius = d2);
          x0 = x - d, y0 = y - d;
          x3 = x + d, y3 = y + d;
          data = node.data;
        }
      }
    }

    return data;
  }

  function tree_remove(d) {
    if (isNaN(x = +this._x.call(null, d)) || isNaN(y = +this._y.call(null, d))) return this; // ignore invalid points

    var parent,
        node = this._root,
        retainer,
        previous,
        next,
        x0 = this._x0,
        y0 = this._y0,
        x1 = this._x1,
        y1 = this._y1,
        x,
        y,
        xm,
        ym,
        right,
        bottom,
        i,
        j;

    // If the tree is empty, initialize the root as a leaf.
    if (!node) return this;

    // Find the leaf node for the point.
    // While descending, also retain the deepest parent with a non-removed sibling.
    if (node.length) while (true) {
      if (right = x >= (xm = (x0 + x1) / 2)) x0 = xm; else x1 = xm;
      if (bottom = y >= (ym = (y0 + y1) / 2)) y0 = ym; else y1 = ym;
      if (!(parent = node, node = node[i = bottom << 1 | right])) return this;
      if (!node.length) break;
      if (parent[(i + 1) & 3] || parent[(i + 2) & 3] || parent[(i + 3) & 3]) retainer = parent, j = i;
    }

    // Find the point to remove.
    while (node.data !== d) if (!(previous = node, node = node.next)) return this;
    if (next = node.next) delete node.next;

    // If there are multiple coincident points, remove just the point.
    if (previous) return (next ? previous.next = next : delete previous.next), this;

    // If this is the root point, remove it.
    if (!parent) return this._root = next, this;

    // Remove this leaf.
    next ? parent[i] = next : delete parent[i];

    // If the parent now contains exactly one leaf, collapse superfluous parents.
    if ((node = parent[0] || parent[1] || parent[2] || parent[3])
        && node === (parent[3] || parent[2] || parent[1] || parent[0])
        && !node.length) {
      if (retainer) retainer[j] = node;
      else this._root = node;
    }

    return this;
  }

  function removeAll(data) {
    for (var i = 0, n = data.length; i < n; ++i) this.remove(data[i]);
    return this;
  }

  function tree_root() {
    return this._root;
  }

  function tree_size() {
    var size = 0;
    this.visit(function(node) {
      if (!node.length) do ++size; while (node = node.next)
    });
    return size;
  }

  function tree_visit(callback) {
    var quads = [], q, node = this._root, child, x0, y0, x1, y1;
    if (node) quads.push(new Quad(node, this._x0, this._y0, this._x1, this._y1));
    while (q = quads.pop()) {
      if (!callback(node = q.node, x0 = q.x0, y0 = q.y0, x1 = q.x1, y1 = q.y1) && node.length) {
        var xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
        if (child = node[3]) quads.push(new Quad(child, xm, ym, x1, y1));
        if (child = node[2]) quads.push(new Quad(child, x0, ym, xm, y1));
        if (child = node[1]) quads.push(new Quad(child, xm, y0, x1, ym));
        if (child = node[0]) quads.push(new Quad(child, x0, y0, xm, ym));
      }
    }
    return this;
  }

  function tree_visitAfter(callback) {
    var quads = [], next = [], q;
    if (this._root) quads.push(new Quad(this._root, this._x0, this._y0, this._x1, this._y1));
    while (q = quads.pop()) {
      var node = q.node;
      if (node.length) {
        var child, x0 = q.x0, y0 = q.y0, x1 = q.x1, y1 = q.y1, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
        if (child = node[0]) quads.push(new Quad(child, x0, y0, xm, ym));
        if (child = node[1]) quads.push(new Quad(child, xm, y0, x1, ym));
        if (child = node[2]) quads.push(new Quad(child, x0, ym, xm, y1));
        if (child = node[3]) quads.push(new Quad(child, xm, ym, x1, y1));
      }
      next.push(q);
    }
    while (q = next.pop()) {
      callback(q.node, q.x0, q.y0, q.x1, q.y1);
    }
    return this;
  }

  function defaultX(d) {
    return d[0];
  }

  function tree_x(_) {
    return arguments.length ? (this._x = _, this) : this._x;
  }

  function defaultY(d) {
    return d[1];
  }

  function tree_y(_) {
    return arguments.length ? (this._y = _, this) : this._y;
  }

  function quadtree(nodes, x, y) {
    var tree = new Quadtree(x == null ? defaultX : x, y == null ? defaultY : y, NaN, NaN, NaN, NaN);
    return nodes == null ? tree : tree.addAll(nodes);
  }

  function Quadtree(x, y, x0, y0, x1, y1) {
    this._x = x;
    this._y = y;
    this._x0 = x0;
    this._y0 = y0;
    this._x1 = x1;
    this._y1 = y1;
    this._root = undefined;
  }

  function leaf_copy(leaf) {
    var copy = {data: leaf.data}, next = copy;
    while (leaf = leaf.next) next = next.next = {data: leaf.data};
    return copy;
  }

  var treeProto = quadtree.prototype = Quadtree.prototype;

  treeProto.copy = function() {
    var copy = new Quadtree(this._x, this._y, this._x0, this._y0, this._x1, this._y1),
        node = this._root,
        nodes,
        child;

    if (!node) return copy;

    if (!node.length) return copy._root = leaf_copy(node), copy;

    nodes = [{source: node, target: copy._root = new Array(4)}];
    while (node = nodes.pop()) {
      for (var i = 0; i < 4; ++i) {
        if (child = node.source[i]) {
          if (child.length) nodes.push({source: child, target: node.target[i] = new Array(4)});
          else node.target[i] = leaf_copy(child);
        }
      }
    }

    return copy;
  };

  treeProto.add = tree_add;
  treeProto.addAll = addAll;
  treeProto.cover = tree_cover;
  treeProto.data = tree_data;
  treeProto.extent = tree_extent;
  treeProto.find = tree_find;
  treeProto.remove = tree_remove;
  treeProto.removeAll = removeAll;
  treeProto.root = tree_root;
  treeProto.size = tree_size;
  treeProto.visit = tree_visit;
  treeProto.visitAfter = tree_visitAfter;
  treeProto.x = tree_x;
  treeProto.y = tree_y;

  function constant(x) {
    return function() {
      return x;
    };
  }

  function jiggle(random) {
    return (random() - 0.5) * 1e-6;
  }

  function x(d) {
    return d.x + d.vx;
  }

  function y(d) {
    return d.y + d.vy;
  }

  function forceCollide(radius) {
    var nodes,
        radii,
        random,
        strength = 1,
        iterations = 1;

    if (typeof radius !== "function") radius = constant(radius == null ? 1 : +radius);

    function force() {
      var i, n = nodes.length,
          tree,
          node,
          xi,
          yi,
          ri,
          ri2;

      for (var k = 0; k < iterations; ++k) {
        tree = quadtree(nodes, x, y).visitAfter(prepare);
        for (i = 0; i < n; ++i) {
          node = nodes[i];
          ri = radii[node.index], ri2 = ri * ri;
          xi = node.x + node.vx;
          yi = node.y + node.vy;
          tree.visit(apply);
        }
      }

      function apply(quad, x0, y0, x1, y1) {
        var data = quad.data, rj = quad.r, r = ri + rj;
        if (data) {
          if (data.index > node.index) {
            var x = xi - data.x - data.vx,
                y = yi - data.y - data.vy,
                l = x * x + y * y;
            if (l < r * r) {
              if (x === 0) x = jiggle(random), l += x * x;
              if (y === 0) y = jiggle(random), l += y * y;
              l = (r - (l = Math.sqrt(l))) / l * strength;
              node.vx += (x *= l) * (r = (rj *= rj) / (ri2 + rj));
              node.vy += (y *= l) * r;
              data.vx -= x * (r = 1 - r);
              data.vy -= y * r;
            }
          }
          return;
        }
        return x0 > xi + r || x1 < xi - r || y0 > yi + r || y1 < yi - r;
      }
    }

    function prepare(quad) {
      if (quad.data) return quad.r = radii[quad.data.index];
      for (var i = quad.r = 0; i < 4; ++i) {
        if (quad[i] && quad[i].r > quad.r) {
          quad.r = quad[i].r;
        }
      }
    }

    function initialize() {
      if (!nodes) return;
      var i, n = nodes.length, node;
      radii = new Array(n);
      for (i = 0; i < n; ++i) node = nodes[i], radii[node.index] = +radius(node, i, nodes);
    }

    force.initialize = function(_nodes, _random) {
      nodes = _nodes;
      random = _random;
      initialize();
    };

    force.iterations = function(_) {
      return arguments.length ? (iterations = +_, force) : iterations;
    };

    force.strength = function(_) {
      return arguments.length ? (strength = +_, force) : strength;
    };

    force.radius = function(_) {
      return arguments.length ? (radius = typeof _ === "function" ? _ : constant(+_), initialize(), force) : radius;
    };

    return force;
  }

  // https://d3js.org/d3-dispatch/ v3.0.2 Copyright 2010-2026 Mike Bostock
  var noop = {value: () => {}};

  function dispatch() {
    for (var i = 0, n = arguments.length, _ = {}, t; i < n; ++i) {
      if (!(t = arguments[i] + "") || (t in _) || /[\s.]/.test(t)) throw new Error("illegal type: " + t);
      _[t] = [];
    }
    return new Dispatch(_);
  }

  function Dispatch(_) {
    this._ = _;
  }

  function parseTypenames(typenames, types) {
    return typenames.trim().split(/^|\s+/).map(function(t) {
      var name = "", i = t.indexOf(".");
      if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
      if (t && !types.hasOwnProperty(t)) throw new Error("unknown type: " + t);
      return {type: t, name: name};
    });
  }

  Dispatch.prototype = dispatch.prototype = {
    constructor: Dispatch,
    on: function(typename, callback) {
      var _ = this._,
          T = parseTypenames(typename + "", _),
          t,
          i = -1,
          n = T.length;

      // If no callback was specified, return the callback of the given type and name.
      if (arguments.length < 2) {
        while (++i < n) if ((t = (typename = T[i]).type) && (t = get(_[t], typename.name))) return t;
        return;
      }

      // If a type was specified, set the callback for the given type and name.
      // Otherwise, if a null callback was specified, remove callbacks of the given name.
      if (callback != null && typeof callback !== "function") throw new Error("invalid callback: " + callback);
      while (++i < n) {
        if (t = (typename = T[i]).type) _[t] = set(_[t], typename.name, callback);
        else if (callback == null) for (t in _) _[t] = set(_[t], typename.name, null);
      }

      return this;
    },
    copy: function() {
      var copy = {}, _ = this._;
      for (var t in _) copy[t] = _[t].slice();
      return new Dispatch(copy);
    },
    call: function(type, that) {
      if ((n = arguments.length - 2) > 0) for (var args = new Array(n), i = 0, n, t; i < n; ++i) args[i] = arguments[i + 2];
      if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
      for (t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
    },
    apply: function(type, that, args) {
      if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
      for (var t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
    }
  };

  function get(type, name) {
    for (var i = 0, n = type.length, c; i < n; ++i) {
      if ((c = type[i]).name === name) {
        return c.value;
      }
    }
  }

  function set(type, name, callback) {
    for (var i = 0, n = type.length; i < n; ++i) {
      if (type[i].name === name) {
        type[i] = noop, type = type.slice(0, i).concat(type.slice(i + 1));
        break;
      }
    }
    if (callback != null) type.push({name: name, value: callback});
    return type;
  }

  // https://d3js.org/d3-timer/ v3.0.2 Copyright 2010-2026 Mike Bostock
  var frame = 0, // is an animation frame pending?
      timeout$1 = 0, // is a timeout pending?
      interval$1 = 0, // are any timers active?
      pokeDelay = 1000, // how frequently we check for clock skew
      taskHead,
      taskTail,
      clockLast = 0,
      clockNow = 0,
      clockSkew = 0,
      clock = typeof performance === "object" && performance.now ? performance : Date,
      setFrame = typeof window === "object" && window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function(f) { setTimeout(f, 17); };

  function now() {
    return clockNow || (setFrame(clearNow), clockNow = clock.now() + clockSkew);
  }

  function clearNow() {
    clockNow = 0;
  }

  function Timer() {
    this._call =
    this._time =
    this._next = null;
  }

  Timer.prototype = timer.prototype = {
    constructor: Timer,
    restart: function(callback, delay, time) {
      if (typeof callback !== "function") throw new TypeError("callback is not a function");
      time = (time == null ? now() : +time) + (delay == null ? 0 : +delay);
      if (!this._next && taskTail !== this) {
        if (taskTail) taskTail._next = this;
        else taskHead = this;
        taskTail = this;
      }
      this._call = callback;
      this._time = time;
      sleep();
    },
    stop: function() {
      if (this._call) {
        this._call = null;
        this._time = Infinity;
        sleep();
      }
    }
  };

  function timer(callback, delay, time) {
    var t = new Timer;
    t.restart(callback, delay, time);
    return t;
  }

  function timerFlush() {
    now(); // Get the current time, if not already set.
    ++frame; // Pretend we’ve set an alarm, if we haven’t already.
    var t = taskHead, e;
    while (t) {
      if ((e = clockNow - t._time) >= 0) t._call.call(undefined, e);
      t = t._next;
    }
    --frame;
  }

  function wake() {
    clockNow = (clockLast = clock.now()) + clockSkew;
    frame = timeout$1 = 0;
    try {
      timerFlush();
    } finally {
      frame = 0;
      nap();
      clockNow = 0;
    }
  }

  function poke() {
    var now = clock.now(), delay = now - clockLast;
    if (delay > pokeDelay) clockSkew -= delay, clockLast = now;
  }

  function nap() {
    var t0, t1 = taskHead, t2, time = Infinity;
    while (t1) {
      if (t1._call) {
        if (time > t1._time) time = t1._time;
        t0 = t1, t1 = t1._next;
      } else {
        t2 = t1._next, t1._next = null;
        t1 = t0 ? t0._next = t2 : taskHead = t2;
      }
    }
    taskTail = t0;
    sleep(time);
  }

  function sleep(time) {
    if (frame) return; // Soonest alarm already set, or will be.
    if (timeout$1) timeout$1 = clearTimeout(timeout$1);
    var delay = time - clockNow; // Strictly less than if we recomputed clockNow.
    if (delay > 24) {
      if (time < Infinity) timeout$1 = setTimeout(wake, Math.ceil(time - clock.now() - clockSkew) + 1);
      if (interval$1) interval$1 = clearInterval(interval$1);
    } else {
      if (!interval$1) clockLast = clock.now(), interval$1 = setInterval(poke, pokeDelay);
      frame = 1, setFrame(wake);
    }
  }

  // https://en.wikipedia.org/wiki/Linear_congruential_generator#Parameters_in_common_use
  const a = 1664525;
  const c = 1013904223;
  const m = 4294967296; // 2^32

  function lcg() {
    let s = 1;
    return () => (s = (a * s + c) % m) / m;
  }

  var initialRadius = 10,
      initialAngle = Math.PI * (3 - Math.sqrt(5));

  function forceSimulation(nodes) {
    var simulation,
        alpha = 1,
        alphaMin = 0.001,
        alphaDecay = 1 - Math.pow(alphaMin, 1 / 300),
        alphaTarget = 0,
        velocityDecay = 0.6,
        forces = new Map(),
        stepper = timer(step),
        event = dispatch("tick", "end"),
        random = lcg();

    if (nodes == null) nodes = [];

    function step() {
      tick();
      event.call("tick", simulation);
      if (alpha < alphaMin) {
        stepper.stop();
        event.call("end", simulation);
      }
    }

    function tick(iterations) {
      var i, n = nodes.length, node;

      if (iterations === undefined) iterations = 1;

      for (var k = 0; k < iterations; ++k) {
        alpha += (alphaTarget - alpha) * alphaDecay;

        forces.forEach(function(force) {
          force(alpha);
        });

        for (i = 0; i < n; ++i) {
          node = nodes[i];
          if (node.fx == null) node.x += node.vx *= velocityDecay;
          else node.x = node.fx, node.vx = 0;
          if (node.fy == null) node.y += node.vy *= velocityDecay;
          else node.y = node.fy, node.vy = 0;
        }
      }

      return simulation;
    }

    function initializeNodes() {
      for (var i = 0, n = nodes.length, node; i < n; ++i) {
        node = nodes[i], node.index = i;
        if (node.fx != null) node.x = node.fx;
        if (node.fy != null) node.y = node.fy;
        if (isNaN(node.x) || isNaN(node.y)) {
          var radius = initialRadius * Math.sqrt(0.5 + i), angle = i * initialAngle;
          node.x = radius * Math.cos(angle);
          node.y = radius * Math.sin(angle);
        }
        if (isNaN(node.vx) || isNaN(node.vy)) {
          node.vx = node.vy = 0;
        }
      }
    }

    function initializeForce(force) {
      if (force.initialize) force.initialize(nodes, random);
      return force;
    }

    initializeNodes();

    return simulation = {
      tick: tick,

      restart: function() {
        return stepper.restart(step), simulation;
      },

      stop: function() {
        return stepper.stop(), simulation;
      },

      nodes: function(_) {
        return arguments.length ? (nodes = _, initializeNodes(), forces.forEach(initializeForce), simulation) : nodes;
      },

      alpha: function(_) {
        return arguments.length ? (alpha = +_, simulation) : alpha;
      },

      alphaMin: function(_) {
        return arguments.length ? (alphaMin = +_, simulation) : alphaMin;
      },

      alphaDecay: function(_) {
        return arguments.length ? (alphaDecay = +_, simulation) : +alphaDecay;
      },

      alphaTarget: function(_) {
        return arguments.length ? (alphaTarget = +_, simulation) : alphaTarget;
      },

      velocityDecay: function(_) {
        return arguments.length ? (velocityDecay = 1 - _, simulation) : 1 - velocityDecay;
      },

      randomSource: function(_) {
        return arguments.length ? (random = _, forces.forEach(initializeForce), simulation) : random;
      },

      force: function(name, _) {
        return arguments.length > 1 ? ((_ == null ? forces.delete(name) : forces.set(name, initializeForce(_))), simulation) : forces.get(name);
      },

      find: function(x, y, radius) {
        var i = 0,
            n = nodes.length,
            dx,
            dy,
            d2,
            node,
            closest;

        if (radius == null) radius = Infinity;
        else radius *= radius;

        for (i = 0; i < n; ++i) {
          node = nodes[i];
          dx = x - node.x;
          dy = y - node.y;
          d2 = dx * dx + dy * dy;
          if (d2 < radius) closest = node, radius = d2;
        }

        return closest;
      },

      on: function(name, _) {
        return arguments.length > 1 ? (event.on(name, _), simulation) : event.on(name);
      }
    };
  }

  // 第八格双圆盘场地记录 —— 页面逻辑。
  // 直接调用仓库 src/ 的步进（forceSimulation + forceCollide），
  // 节拍器关闭（.stop()），手动 tick 八格；画面、逐拍表、校验都来自这次实跑。

  const NS = "http://www.w3.org/2000/svg";

  const LEFT_START = {x: 0, y: 0, r: 10};
  const RIGHT_START = {x: 12, y: 9, r: 16};
  const TOUCH_DISTANCE = 26; // 半径之和，仅用于状态判定与备注，不画进画面
  const STEPS = 8;

  const EXPECTED = {
    lx: -9.3327, ly: -6.9995, rx: 15.6456, ry: 11.7342, d: 31.2229,
    moveLeft: 11.6659, moveRight: 4.5570
  };

  const PALETTE = {
    ink: "#211d19",
    muted: "#78716c",
    grid: "#e9e3d6",
    axis: "#b3ab9c",
    left: {stroke: "#1d4ed8", fill: "#dbeafe", text: "#1e3a8a"},
    right: {stroke: "#c2410c", fill: "#ffedd5", text: "#7c2d12"},
    cross: "#dc2626",
    leader: "#78716c",
    faint: "#8d8578"
  };

  const round4 = v => Math.round(v * 1e4) / 1e4;
  const f4 = v => v.toFixed(4);

  // ---------- 引擎 ----------
  function createEngine() {
    const left = {x: LEFT_START.x, y: LEFT_START.y, r: LEFT_START.r, vx: 0, vy: 0};
    const right = {x: RIGHT_START.x, y: RIGHT_START.y, r: RIGHT_START.r, vx: 0, vy: 0};
    const collide = forceCollide(d => d.r).strength(1).iterations(1);
    const simulation = forceSimulation([left, right]).stop().force("collide", collide);
    return {left, right, simulation};
  }

  function snapshot(engine, k) {
    const {left: a, right: b} = engine;
    return {
      k,
      lx: a.x, ly: a.y, rx: b.x, ry: b.y,
      d: Math.hypot(b.x - a.x, b.y - a.y)
    };
  }

  function runEightCells() {
    const engine = createEngine();
    const frames = [snapshot(engine, 0)];
    for (let k = 1; k <= STEPS; k++) {
      engine.simulation.tick();
      frames.push(snapshot(engine, k));
    }
    const moveLeft = Math.hypot(engine.left.x - LEFT_START.x, engine.left.y - LEFT_START.y);
    const moveRight = Math.hypot(engine.right.x - RIGHT_START.x, engine.right.y - RIGHT_START.y);
    return {engine, frames, moveLeft, moveRight};
  }

  // ---------- SVG 小工具 ----------
  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      node.setAttribute(key, String(value));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function svgText(parent, x, y, content, attrs = {}) {
    const t = svgEl("text", {x, y, ...attrs}, parent);
    t.textContent = content;
    return t;
  }

  function withHalo(attrs = {}) {
    return {
      stroke: "#fffdf8",
      "stroke-width": 4,
      "paint-order": "stroke",
      "stroke-linejoin": "round",
      ...attrs
    };
  }

  // ---------- 画面 ----------
  function renderScene(mount, run) {
    mount.innerHTML = "";
    const {engine} = run;
    const A = engine.left; // 第八格左盘（r=10）
    const B = engine.right; // 第八格右盘（r=16）

    // 世界坐标窗口（数学坐标，y 向上），四周留标注余量。
    const view = {x0: -22, x1: 35, y0: -20, y1: 31};
    const W = 1040;
    const H = 800;
    const s = Math.min((W - 150) / (view.x1 - view.x0), (H - 140) / (view.y1 - view.y0));
    const plotW = (view.x1 - view.x0) * s;
    const plotH = (view.y1 - view.y0) * s;
    const ox = (W - plotW) / 2 - view.x0 * s; // screenX = ox + x*s
    const oy = (H - plotH) / 2 + view.y1 * s; // screenY = oy - y*s
    const X = x => ox + x * s;
    const Y = y => oy - y * s;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      "aria-label": "第八格两个圆盘的位置：左盘圆心(-9.3327,-6.9995)半径10，右盘圆心(15.6456,11.7342)半径16，两心距离31.2229；红色十字为出发圆心(0,0)与(12,9)"
    }, mount);

    const defs = svgEl("defs", {}, svg);
    const shadow = svgEl("filter", {
      id: "disk-shadow", x: "-25%", y: "-25%", width: "150%", height: "150%"
    }, defs);
    svgEl("feDropShadow", {
      dx: 0, dy: 3, stdDeviation: 5, "flood-color": "#211d19", "flood-opacity": 0.16
    }, shadow);
    const arrow = svgEl("marker", {
      id: "leader-arrow", viewBox: "0 0 10 10", refX: 8, refY: 5,
      markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse"
    }, defs);
    svgEl("path", {d: "M0,0 L10,5 L0,10 z", fill: PALETTE.leader}, arrow);

    // 背景绘图区
    svgEl("rect", {x: 0, y: 0, width: W, height: H, fill: "transparent"}, svg);

    const grid = svgEl("g", {class: "grid"}, svg);
    const xTicks = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30];
    const yTicks = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30];

    for (const t of xTicks) {
      svgEl("line", {
        x1: X(t), y1: Y(view.y0), x2: X(t), y2: Y(view.y1),
        stroke: t === 0 ? "none" : PALETTE.grid, "stroke-width": 1
      }, grid);
    }
    for (const t of yTicks) {
      svgEl("line", {
        x1: X(view.x0), y1: Y(t), x2: X(view.x1), y2: Y(t),
        stroke: t === 0 ? "none" : PALETTE.grid, "stroke-width": 1
      }, grid);
    }

    // 坐标轴 x=0 / y=0
    const axes = svgEl("g", {class: "axes"}, svg);
    svgEl("line", {
      x1: X(view.x0), y1: Y(0), x2: X(view.x1), y2: Y(0),
      stroke: PALETTE.axis, "stroke-width": 1.6
    }, axes);
    svgEl("line", {
      x1: X(0), y1: Y(view.y0), x2: X(0), y2: Y(view.y1),
      stroke: PALETTE.axis, "stroke-width": 1.6
    }, axes);
    // 轴箭头
    svgEl("path", {
      d: `M ${X(view.x1) - 2} ${Y(0) - 5} L ${X(view.x1) + 9} ${Y(0)} L ${X(view.x1) - 2} ${Y(0) + 5} Z`,
      fill: PALETTE.axis
    }, axes);
    svgEl("path", {
      d: `M ${X(0) - 5} ${Y(view.y1) + 2} L ${X(0)} ${Y(view.y1) - 9} L ${X(0) + 5} ${Y(view.y1) + 2} Z`,
      fill: PALETTE.axis
    }, axes);
    svgText(axes, X(view.x1) + 18, Y(0) + 6, "x", {
      "font-size": 17, "font-style": "italic", fill: PALETTE.ink, "font-family": "var(--sans)"
    });
    svgText(axes, X(0) - 12, Y(view.y1) - 14, "y", {
      "font-size": 17, "font-style": "italic", fill: PALETTE.ink, "text-anchor": "end",
      "font-family": "var(--sans)"
    });

    // 刻度数字
    const tickStyle = {"font-size": 12.5, fill: PALETTE.muted, "font-family": "var(--mono)"};
    for (const t of xTicks) {
      svgText(grid, X(t), Y(view.y0) + 26, String(t), {...tickStyle, "text-anchor": "middle"});
    }
    for (const t of yTicks) {
      svgText(grid, X(view.x0) - 12, Y(t) + 4.5, String(t), {...tickStyle, "text-anchor": "end"});
    }

    // 图内角注
    svgText(svg, X(view.x0) + 6, Y(view.y1) - 14, "坐标单位 · 等比例绘制", {
      "font-size": 12.5, fill: PALETTE.faint, "font-family": "var(--sans)"
    });
    svgText(svg, X(view.x1) - 6, Y(view.y1) - 14, "第八格 · 第 8 拍", {
      "font-size": 14, "font-weight": 700, fill: PALETTE.ink, "text-anchor": "end",
      "font-family": "var(--sans)"
    });

    // 连心虚线（圆盘用不透明浅色填充，线在圆内被盖住，只在缝里可见）
    svgEl("line", {
      x1: X(A.x), y1: Y(A.y), x2: X(B.x), y2: Y(B.y),
      stroke: "#57534e", "stroke-width": 1.6, "stroke-dasharray": "7 7", opacity: 0.75
    }, svg);

    // 两个第八格圆盘
    const disks = svgEl("g", {class: "disks"}, svg);
    svgEl("circle", {
      cx: X(A.x), cy: Y(A.y), r: A.r * s,
      fill: PALETTE.left.fill, stroke: PALETTE.left.stroke, "stroke-width": 2.8,
      filter: "url(#disk-shadow)"
    }, disks);
    svgEl("circle", {
      cx: X(B.x), cy: Y(B.y), r: B.r * s,
      fill: PALETTE.right.fill, stroke: PALETTE.right.stroke, "stroke-width": 2.8,
      filter: "url(#disk-shadow)"
    }, disks);

    // 第八格圆心点
    for (const [c, color] of [[A, PALETTE.left.stroke], [B, PALETTE.right.stroke]]) {
      svgEl("circle", {cx: X(c.x), cy: Y(c.y), r: 5.5, fill: "#fffdf8"}, svg);
      svgEl("circle", {cx: X(c.x), cy: Y(c.y), r: 3.2, fill: color}, svg);
    }

    // 圆盘内标签：名称 + 第八格坐标
    const mono = {"font-family": "var(--mono)"};
    const aLabel = svgEl("g", {}, svg);
    svgText(aLabel, X(A.x), Y(A.y) + 34, "左圆盘 · 半径 10", {
      "font-size": 15.5, "font-weight": 700, fill: PALETTE.left.text, "text-anchor": "middle",
      ...withHalo({"stroke-width": 3})
    });
    svgText(aLabel, X(A.x), Y(A.y) + 56, "(-9.3327, -6.9995)", {
      "font-size": 13.5, fill: PALETTE.left.text, "text-anchor": "middle", ...mono,
      ...withHalo({"stroke-width": 3})
    });
    const bLabel = svgEl("g", {}, svg);
    svgText(bLabel, X(B.x), Y(B.y) - 30, "右圆盘 · 半径 16", {
      "font-size": 15.5, "font-weight": 700, fill: PALETTE.right.text, "text-anchor": "middle",
      ...withHalo({"stroke-width": 3})
    });
    svgText(bLabel, X(B.x), Y(B.y) - 10, "(15.6456, 11.7342)", {
      "font-size": 13.5, fill: PALETTE.right.text, "text-anchor": "middle", ...mono,
      ...withHalo({"stroke-width": 3})
    });

    // 出发圆心小十字（画在最上层，带白色描边光晕）
    function drawCross(worldX, worldY, label, labelDx, labelDy, anchor) {
      const cx = X(worldX);
      const cy = Y(worldY);
      const arm = 11;
      const g = svgEl("g", {class: "start-cross"}, svg);
      for (const [w, color] of [[5, "#fffdf8"], [2.6, PALETTE.cross]]) {
        svgEl("line", {
          x1: cx - arm, y1: cy, x2: cx + arm, y2: cy,
          stroke: color, "stroke-width": w, "stroke-linecap": "round"
        }, g);
        svgEl("line", {
          x1: cx, y1: cy - arm, x2: cx, y2: cy + arm,
          stroke: color, "stroke-width": w, "stroke-linecap": "round"
        }, g);
      }
      svgText(g, cx + labelDx, cy + labelDy, label, {
        "font-size": 13, "font-weight": 700, fill: PALETTE.cross,
        "text-anchor": anchor, ...withHalo({"stroke-width": 3.5})
      });
    }
    drawCross(LEFT_START.x, LEFT_START.y, "出发 (0, 0)", 14, 30, "start");
    drawCross(RIGHT_START.x, RIGHT_START.y, "出发 (12, 9)", 14, 22, "start");

    // 缝上的距离标注：沿连心线的缝中点，向法线方向偏移出胶囊，引线指向缝
    const ux = 0.8, uy = 0.6; // 出发轴单位方向（(12,9)/15）
    const eA = {x: A.x + A.r * ux, y: A.y + A.r * uy}; // 左盘朝右的边缘点
    const eB = {x: B.x - B.r * ux, y: B.y - B.r * uy}; // 右盘朝左的边缘点
    const gp = {x: X((eA.x + eB.x) / 2), y: Y((eA.y + eB.y) / 2)};
    const offset = 60;
    const pc = {x: gp.x - 0.6 * offset, y: gp.y - 0.8 * offset}; // 屏幕法线左上

    const anno = svgEl("g", {class: "distance-anno"}, svg);
    svgEl("line", {
      x1: pc.x, y1: pc.y, x2: gp.x, y2: gp.y,
      stroke: PALETTE.leader, "stroke-width": 1.4, "marker-end": "url(#leader-arrow)"
    }, anno);
    svgText(anno, pc.x, pc.y - 25, "两心距离", {
      "font-size": 12.5, "font-weight": 600, fill: PALETTE.muted, "text-anchor": "middle",
      "font-family": "var(--sans)", ...withHalo({"stroke-width": 3})
    });
    const pillW = 122, pillH = 36;
    svgEl("rect", {
      x: pc.x - pillW / 2, y: pc.y - pillH / 2, width: pillW, height: pillH, rx: pillH / 2,
      fill: "#ffffff", stroke: "#44403c", "stroke-width": 1.6,
      filter: "url(#disk-shadow)"
    }, anno);
    svgText(anno, pc.x, pc.y + 1, f4(run.frames[STEPS].d), {
      "font-size": 22, "font-weight": 700, fill: PALETTE.ink, "text-anchor": "middle",
      "dominant-baseline": "middle", ...mono
    });

    return svg;
  }

  // ---------- 逐拍表 ----------
  function statusFor(frame) {
    if (frame.k === 0) return {text: "出发 · 重叠 11", cls: "start"};
    if (frame.d < TOUCH_DISTANCE) return {text: `仍重叠（d ${f4(frame.d)}）`, cls: "overlap"};
    return {text: `已分开（d ${f4(frame.d)}）`, cls: "separated"};
  }

  function renderSteps(run) {
    const body = document.getElementById("steps-body");
    body.innerHTML = "";
    for (const fr of run.frames) {
      const tr = document.createElement("tr");
      tr.dataset.k = String(fr.k);
      if (fr.k === STEPS) tr.classList.add("row-final");
      const st = statusFor(fr);
      tr.innerHTML =
        `<td>${fr.k === 0 ? "0（出发）" : fr.k}</td>` +
        `<td>${f4(fr.lx)}</td>` +
        `<td>${f4(fr.ly)}</td>` +
        `<td>${f4(fr.rx)}</td>` +
        `<td>${f4(fr.ry)}</td>` +
        `<td><b>${f4(fr.d)}</b></td>` +
        `<td><span class="status ${st.cls}">${st.text}</span></td>`;
      body.appendChild(tr);
    }
  }

  function markCurrent(k) {
    document.querySelectorAll("#steps-body tr").forEach(tr => {
      tr.classList.toggle("is-current", Number(tr.dataset.k) === k);
    });
  }

  // ---------- 引擎校验 ----------
  function runCheck(run) {
    const el = document.getElementById("engine-check");
    const f8 = run.frames[STEPS];
    const checks = [
      ["左心 x", round4(f8.lx) === EXPECTED.lx],
      ["左心 y", round4(f8.ly) === EXPECTED.ly],
      ["右心 x", round4(f8.rx) === EXPECTED.rx],
      ["右心 y", round4(f8.ry) === EXPECTED.ry],
      ["两心距离", round4(f8.d) === EXPECTED.d],
      ["左盘路程", round4(run.moveLeft) === EXPECTED.moveLeft],
      ["右盘路程", round4(run.moveRight) === EXPECTED.moveRight]
    ];
    const ok = checks.every(([, pass]) => pass);
    el.className = `check ${ok ? "ok" : "bad"}`;
    el.textContent = ok
      ? `✓ 引擎复算一致：第 8 拍左心 (${f4(f8.lx)}, ${f4(f8.ly)})，右心 (${f4(f8.rx)}, ${f4(f8.ry)})，` +
        `d = ${f4(f8.d)}；位移 ${f4(run.moveLeft)} / ${f4(run.moveRight)}。与场地记录四位小数全部相符。`
      : `✗ 引擎复算与记录不符：${checks.filter(([, p]) => !p).map(([n]) => n).join("、")}`;
  }

  // ---------- 手动步进控件（独立引擎，同样先关节拍器） ----------
  function initManualStepper() {
    let engine = createEngine();
    let k = 0;
    const readout = document.getElementById("manual-readout");
    const stepBtn = document.getElementById("manual-step");
    const resetBtn = document.getElementById("manual-reset");

    function update() {
      markCurrent(k);
      const f = snapshot(engine, k);
      stepBtn.disabled = k >= STEPS;
      if (k === 0) {
        readout.textContent = "手动步进器已就位：当前第 0 格（出发）。节拍器保持关闭，不会在背后自动跑。";
      } else {
        readout.textContent =
          `当前第 ${k} 格：左心 (${f4(f.lx)}, ${f4(f.ly)})，右心 (${f4(f.rx)}, ${f4(f.ry)})，两心距离 d = ${f4(f.d)}。` +
          (k === STEPS ? " 已到叫停的第八格。" : "");
      }
    }

    stepBtn.addEventListener("click", () => {
      if (k >= STEPS) return;
      engine.simulation.tick(); // 一格一拍
      k += 1;
      update();
    });
    resetBtn.addEventListener("click", () => {
      engine = createEngine();
      k = 0;
      update();
    });
    update();
  }

  // ---------- 启动 ----------
  function boot() {
    const run = runEightCells();
    renderScene(document.getElementById("scene"), run);
    renderSteps(run);
    runCheck(run);
    initManualStepper();
    document.getElementById("rerun").addEventListener("click", () => {
      const fresh = runEightCells();
      renderScene(document.getElementById("scene"), fresh);
      renderSteps(fresh);
      runCheck(fresh);
      markCurrent(STEPS);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // 供冒烟测试 / 控制台使用
  window.BumpLab = {runEightCells, createEngine, EXPECTED};

})();

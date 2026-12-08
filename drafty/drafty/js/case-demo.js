// case-demo.js
// Small browser re-creations of two Cougar Electric screens for the case study.
// The logic is ported from my TypeScript in the team repo:
//   clustering      -> src/technicians/mapClusters.ts
//   drive estimate  -> src/technicians/travelEstimate.ts
//   filters         -> src/technicians/technicianFilters.ts
//   demo people     -> src/technicians/demoTechnicians.ts
//   money + checks  -> apps/technician/src/workDocs/workDocMath.ts
// No libraries, no network. If this file fails, the page still reads fine.

(function () {
  'use strict';

  // ---------------- shared helpers ----------------
  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function svgEl(tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }

  // ================= MAP DEMO =================
  var mapRoot = document.getElementById('map-demo');
  if (mapRoot) setUpMap(mapRoot);

  function setUpMap(root) {
    var MILES_PER_DEGREE_LATITUDE = 69;
    var CLUSTER_OFF_AT_ZOOM = 16;
    var RADIUS_PX = 46;
    var CLOSE_BY_MILES = 5;
    var center = { latitude: 38.5816, longitude: -121.4944 }; // Sacramento

    // same made-up people as demoTechnicians.ts (miles north / east of the customer)
    var seeds = [
      ['Marcus Reed', 4.9, ['Panel upgrades', 'Outages'], false, 'available', 0.8, 0.6],
      ['Dana Lopez', 4.8, ['EV charger install', 'Wiring'], true, 'available', -1.9, 1.4],
      ['Priya Shah', 4.7, ['Lighting', 'Outlets'], false, 'available', 2.6, -2.2],
      ['Tom Nguyen', 4.5, ['EV charger install', 'Panel upgrades'], true, 'busy', -3.1, -1.2],
      ['Sam Carter', 4.3, ['Troubleshooting'], false, 'available', 4.4, 3.1],
      ['Lena Brooks', 4.9, ['EV charger install', 'Generators'], true, 'available', -5.6, -4.0],
      ['Omar Haddad', 4.6, ['Outages', 'Wiring'], false, 'busy', 6.2, -5.1],
      ['Grace Kim', 4.4, ['Lighting', 'Smoke detectors'], false, 'available', 9.5, 6.0]
    ];

    var milesPerDegreeLongitude = MILES_PER_DEGREE_LATITUDE * Math.cos(center.latitude * Math.PI / 180);
    var technicians = seeds.map(function (seed, index) {
      var latitude = center.latitude + seed[5] / MILES_PER_DEGREE_LATITUDE;
      var longitude = center.longitude + seed[6] / milesPerDegreeLongitude;
      return {
        id: 'demo-' + (index + 1),
        name: seed[0], rating: seed[1], specialties: seed[2], evCertified: seed[3],
        availability: seed[4], latitude: latitude, longitude: longitude,
        distanceMiles: distanceInMiles(center, { latitude: latitude, longitude: longitude })
      };
    }).sort(function (a, b) { return a.distanceMiles - b.distanceMiles; });

    function distanceInMiles(from, to) {
      var rad = Math.PI / 180;
      var dLat = (to.latitude - from.latitude) * rad;
      var dLon = (to.longitude - from.longitude) * rad;
      var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(from.latitude * rad) * Math.cos(to.latitude * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return 3958.8 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    }

    // travelEstimate.ts: pad the straight line, ~30 mph, +2 min to get going
    function estimateDriveMinutes(miles) {
      if (!isFinite(miles) || miles < 0) return 0;
      return Math.max(1, Math.round((miles * 1.3) / 30 * 60 + 2));
    }

    function isEvSpecialist(t) {
      if (t.evCertified) return true;
      return (t.specialties || []).some(function (s) { return /\bev\b|electric vehicle|charger/i.test(s); });
    }
    function matches(t, filter) {
      if (filter === 'available') return t.availability === 'available';
      if (filter === 'close') return t.distanceMiles <= CLOSE_BY_MILES;
      return isEvSpecialist(t);
    }
    function initialsOf(name) {
      var parts = name.trim().split(/\s+/);
      return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
    }

    // Web Mercator, same formula as mapClusters.ts
    function toPixels(point, zoom) {
      var scale = 256 * Math.pow(2, zoom);
      var lat = Math.max(-85.05, Math.min(85.05, point.latitude));
      var sin = Math.sin(lat * Math.PI / 180);
      return {
        x: ((point.longitude + 180) / 360) * scale,
        y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale
      };
    }

    function clusterPoints(points, zoom, pinned) {
      var single = function (p) { return { id: p.id, latitude: p.latitude, longitude: p.longitude, members: [p] }; };
      if (zoom >= CLUSTER_OFF_AT_ZOOM || points.length < 2) return points.map(single);
      var pixels = points.map(function (p) { return toPixels(p, zoom); });
      var taken = points.map(function () { return false; });
      var result = [];
      points.forEach(function (point, index) {
        if (taken[index]) return;
        taken[index] = true;
        if (pinned[point.id]) { result.push(single(point)); return; }
        var members = [index];
        for (var other = index + 1; other < points.length; other += 1) {
          if (taken[other] || pinned[points[other].id]) continue;
          var dx = pixels[other].x - pixels[index].x;
          var dy = pixels[other].y - pixels[index].y;
          if (Math.hypot(dx, dy) <= RADIUS_PX) { taken[other] = true; members.push(other); }
        }
        if (members.length === 1) { result.push(single(point)); return; }
        var list = members.map(function (i) { return points[i]; });
        result.push({
          id: 'cluster:' + point.id,
          latitude: list.reduce(function (s, m) { return s + m.latitude; }, 0) / list.length,
          longitude: list.reduce(function (s, m) { return s + m.longitude; }, 0) / list.length,
          members: list
        });
      });
      return result;
    }

    // ---- state ----
    var state = { zoom: 10.5, filters: [], selected: null };
    var svg = root.querySelector('#map-svg');
    var list = root.querySelector('#tech-list');
    var zoomLabel = root.querySelector('#zoom-label');
    root.querySelector('.demo-grid').hidden = false;

    root.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        var i = state.filters.indexOf(f);
        if (i >= 0) state.filters.splice(i, 1); else state.filters.push(f);
        chip.setAttribute('aria-pressed', i >= 0 ? 'false' : 'true');
        render();
      });
    });
    root.querySelector('#zoom-in').addEventListener('click', function () { setZoom(state.zoom + 0.5); });
    root.querySelector('#zoom-out').addEventListener('click', function () { setZoom(state.zoom - 0.5); });
    svg.addEventListener('wheel', function (event) {
      event.preventDefault();
      setZoom(state.zoom + (event.deltaY < 0 ? 0.5 : -0.5));
    }, { passive: false });

    function setZoom(z) {
      state.zoom = Math.max(9, Math.min(16, z));
      render();
    }
    function select(id) {
      state.selected = state.selected === id ? null : id;
      render();
    }

    function visible() {
      return technicians.filter(function (t) {
        return state.filters.every(function (f) { return matches(t, f); });
      });
    }

    function render() {
      var shown = visible();
      if (state.selected && !shown.some(function (t) { return t.id === state.selected; })) state.selected = null;
      drawMap(shown);
      drawList(shown);
      var grouping = state.zoom >= CLUSTER_OFF_AT_ZOOM ? 'clustering off' : 'clustering on';
      zoomLabel.textContent = 'zoom ' + state.zoom.toFixed(1) + ' · ' + grouping + ' · ' + shown.length + ' of ' + technicians.length + ' shown';
    }

    function drawMap(shown) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var mid = toPixels(center, state.zoom);
      var project = function (p) {
        var px = toPixels(p, state.zoom);
        return { x: 200 + (px.x - mid.x), y: 150 + (px.y - mid.y) };
      };

      // simple street grid instead of map tiles
      var spacing = Math.max(14, 6 * Math.pow(2, state.zoom - 9));
      var grid = svgEl('g', { stroke: '#1b2538', 'stroke-width': 1 });
      var offX = (200 - mid.x) % spacing, offY = (150 - mid.y) % spacing;
      for (var x = offX; x < 400; x += spacing) grid.appendChild(svgEl('line', { x1: x, y1: 0, x2: x, y2: 300 }));
      for (var y = offY; y < 300; y += spacing) grid.appendChild(svgEl('line', { x1: 0, y1: y, x2: 400, y2: y }));
      svg.appendChild(grid);

      // 5 and 10 mile rings around the service location
      [5, 10].forEach(function (miles) {
        var edge = project({ latitude: center.latitude + miles / 69, longitude: center.longitude });
        var r = 150 - edge.y;
        svg.appendChild(svgEl('circle', { cx: 200, cy: 150, r: r, fill: 'none', stroke: '#3a4250', 'stroke-dasharray': '4 5' }));
        var label = svgEl('text', { x: 200, y: edge.y + 4, 'text-anchor': 'middle', 'font-size': 10, fill: '#f5b900' });
        label.textContent = miles + ' mi';
        svg.appendChild(label);
      });

      // route line (the real app draws the OSRM road path; this is its straight-line fallback)
      var picked = technicians.find(function (t) { return t.id === state.selected; });
      if (picked) {
        var a = project(picked);
        svg.appendChild(svgEl('line', { x1: a.x, y1: a.y, x2: 200, y2: 150, stroke: '#f5b900', 'stroke-width': 2.5, 'stroke-dasharray': '6 5' }));
      }

      // home pin
      svg.appendChild(svgEl('circle', { cx: 200, cy: 150, r: 14, fill: 'rgba(245,185,0,0.18)' }));
      svg.appendChild(svgEl('circle', { cx: 200, cy: 150, r: 7, fill: '#f5b900', stroke: '#070b13', 'stroke-width': 3 }));

      var pinned = {};
      if (state.selected) pinned[state.selected] = true;
      clusterPoints(shown, state.zoom, pinned).forEach(function (cluster) {
        var p = project(cluster);
        if (p.x < -30 || p.x > 430 || p.y < -30 || p.y > 330) return;
        var g = svgEl('g', { tabindex: 0, role: 'button', style: 'cursor:pointer' });
        if (cluster.members.length > 1) {
          g.setAttribute('aria-label', cluster.members.length + ' electricians here, zoom in');
          g.appendChild(svgEl('circle', { cx: p.x, cy: p.y, r: 17, fill: '#111722', stroke: '#7ee2a8', 'stroke-width': 3 }));
          var count = svgEl('text', { x: p.x, y: p.y + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#f8fafc' });
          count.textContent = cluster.members.length;
          g.appendChild(count);
          var zoomIn = function () { setZoom(state.zoom + 1.5); };
          g.addEventListener('click', zoomIn);
          g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoomIn(); } });
        } else {
          var t = cluster.members[0];
          var isSel = t.id === state.selected;
          var busy = t.availability === 'busy';
          var stroke = isSel ? '#f5b900' : busy ? '#8290a6' : '#7ee2a8';
          g.setAttribute('aria-label', t.name + (busy ? ', busy' : ', available'));
          g.appendChild(svgEl('rect', { x: p.x - 15, y: p.y - 34, width: 30, height: 28, rx: 9, fill: isSel ? '#f5b900' : '#111722', stroke: stroke, 'stroke-width': 2 }));
          g.appendChild(svgEl('line', { x1: p.x, y1: p.y - 6, x2: p.x, y2: p.y, stroke: stroke, 'stroke-width': 2 }));
          var ini = svgEl('text', { x: p.x, y: p.y - 15, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 800, fill: isSel ? '#070b13' : busy ? '#8290a6' : '#f8fafc' });
          ini.textContent = initialsOf(t.name);
          g.appendChild(ini);
          g.addEventListener('click', function () { select(t.id); });
          g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(t.id); } });
        }
        svg.appendChild(g);
      });
    }

    function drawList(shown) {
      list.textContent = '';
      if (shown.length === 0) {
        list.appendChild(el('li', null, 'No electricians match these filters.'));
        return;
      }
      shown.forEach(function (t) {
        var li = el('li', { class: t.availability === 'busy' ? 'busy' : '' });
        var b = el('button', { type: 'button', 'aria-pressed': String(t.id === state.selected) });
        b.appendChild(el('span', { class: 'ini', 'aria-hidden': 'true' }, initialsOf(t.name)));
        var mid = el('span');
        mid.appendChild(document.createTextNode(t.name + (t.availability === 'busy' ? ' (busy)' : '')));
        mid.appendChild(el('small', null, '★ ' + t.rating.toFixed(1) + ' · ' + t.specialties.join(', ')));
        b.appendChild(mid);
        var right = el('span');
        right.appendChild(document.createTextNode(t.distanceMiles.toFixed(1) + ' mi'));
        right.appendChild(el('small', null, '~' + estimateDriveMinutes(t.distanceMiles) + ' min est.'));
        b.appendChild(right);
        b.addEventListener('click', function () { select(t.id); });
        li.appendChild(b);
        list.appendChild(li);
      });
    }

    render();
  }

  // ================= ESTIMATE FORM DEMO =================
  var formRoot = document.getElementById('form-demo');
  if (formRoot) setUpForm(formRoot);

  function setUpForm(root) {
    var MAX_QUANTITY = 999, MAX_TAX = 15;
    var presets = [
      ['Diagnostic fee', 89], ['Outlet replacement', 189], ['GFCI outlet install', 225],
      ['Light switch replacement', 145], ['Light fixture install', 165], ['Breaker replacement', 260],
      ['Ceiling fan install', 249], ['Panel inspection', 149]
    ];
    var draft = { estimate: [], taxPercent: 7.75, status: 'draft' };
    var nextId = 1;

    function roundMoney(v) { return Math.round(v * 100) / 100; }
    function lineTotal(item) { return roundMoney(item.quantity * item.unitPrice); }
    function sumItems(items) { return roundMoney(items.reduce(function (t, i) { return t + lineTotal(i); }, 0)); }
    function totals() {
      var subtotal = sumItems(draft.estimate);
      var tax = roundMoney(subtotal * (draft.taxPercent / 100));
      return { subtotal: subtotal, tax: tax, total: roundMoney(subtotal + tax) };
    }
    // "$1,234.50" without Intl, like the app
    function formatMoney(value) {
      var sign = value < 0 ? '-' : '';
      var parts = Math.abs(roundMoney(value)).toFixed(2).split('.');
      return sign + '$' + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + parts[1];
    }
    function clampQuantity(v) {
      if (!isFinite(v)) return 1;
      return Math.min(MAX_QUANTITY, Math.max(1, Math.round(v)));
    }
    function clampTax(v) {
      if (!isFinite(v)) return 0;
      return Math.min(MAX_TAX, Math.max(0, Math.round(v * 100) / 100));
    }
    function addOrIncrease(label, price) {
      var existing = draft.estimate.find(function (i) { return i.label === label && i.unitPrice === price; });
      if (existing) existing.quantity = clampQuantity(existing.quantity + 1);
      else draft.estimate.push({ id: nextId++, label: label, quantity: 1, unitPrice: price });
    }

    root.querySelector('.form-demo-body').hidden = false;
    var book = root.querySelector('#price-book');
    var rows = root.querySelector('#est-rows');
    var tax = root.querySelector('#tax');
    var approve = root.querySelector('#approve');
    var missing = root.querySelector('#missing');

    presets.forEach(function (p) {
      var b = el('button', { type: 'button' }, p[0] + ' ' + formatMoney(p[1]));
      b.addEventListener('click', function () {
        if (draft.status === 'approved') return;
        addOrIncrease(p[0], p[1]);
        render();
      });
      book.appendChild(b);
    });
    tax.addEventListener('input', function () {
      draft.taxPercent = clampTax(parseFloat(tax.value));
      render(true);
    });
    tax.addEventListener('change', function () { tax.value = draft.taxPercent; });
    approve.addEventListener('click', function () {
      if (draft.status === 'approved') draft.status = 'draft';
      else if (draft.estimate.length > 0) draft.status = 'approved';
      render();
    });

    function render(skipTaxField) {
      var locked = draft.status === 'approved';
      rows.textContent = '';
      if (draft.estimate.length === 0) {
        var empty = el('tr');
        var td = el('td', { colspan: 5, class: 'muted' }, 'No items yet. Tap the price book above.');
        empty.appendChild(td);
        rows.appendChild(empty);
      }
      draft.estimate.forEach(function (item) {
        var tr = el('tr');
        tr.appendChild(el('td', null, item.label));
        var q = el('td', { class: 'n' });
        if (!locked) {
          var minus = el('button', { type: 'button', class: 'small-btn', 'aria-label': 'One less ' + item.label }, '−');
          minus.addEventListener('click', function () { item.quantity = clampQuantity(item.quantity - 1); render(); });
          q.appendChild(minus);
          q.appendChild(document.createTextNode(' ' + item.quantity + ' '));
          var plus = el('button', { type: 'button', class: 'small-btn', 'aria-label': 'One more ' + item.label }, '+');
          plus.addEventListener('click', function () { item.quantity = clampQuantity(item.quantity + 1); render(); });
          q.appendChild(plus);
        } else {
          q.textContent = item.quantity;
        }
        tr.appendChild(q);
        tr.appendChild(el('td', { class: 'n' }, formatMoney(item.unitPrice)));
        tr.appendChild(el('td', { class: 'n' }, formatMoney(lineTotal(item))));
        var rm = el('td');
        if (!locked) {
          var x = el('button', { type: 'button', class: 'small-btn', 'aria-label': 'Remove ' + item.label }, '×');
          x.addEventListener('click', function () {
            draft.estimate = draft.estimate.filter(function (i) { return i !== item; });
            render();
          });
          rm.appendChild(x);
        }
        tr.appendChild(rm);
        rows.appendChild(tr);
      });

      var t = totals();
      root.querySelector('#subtotal').textContent = formatMoney(t.subtotal);
      root.querySelector('#taxamt').textContent = formatMoney(t.tax);
      root.querySelector('#total').textContent = formatMoney(t.total);
      if (!skipTaxField) tax.value = draft.taxPercent;
      tax.disabled = locked;
      approve.textContent = locked ? 'Unlock estimate' : 'Customer approves';
      approve.disabled = !locked && draft.estimate.length === 0;

      // missingByStep for a draft where only the estimate step has been touched
      var list = [];
      if (draft.estimate.length === 0) list.push('Add at least one estimate item');
      if (!locked) list.push('Get the customer to approve the estimate');
      var later = ['Log your labor time', 'Safety: power shut off and verified with a tester', 'Safety: circuit tested after the repair',
        'Add a before photo', 'Add an after photo', "Enter the customer's name", 'Get the customer signature', 'Confirm the work is complete'];
      root.querySelector('#step-estimate').className = list.length === 0 ? 'done' : '';
      missing.textContent = '';
      missing.appendChild(el('strong', null, list.length ? 'Still missing on this step:' : '✓ Estimate step done. Still missing before the job can be completed:'));
      var ul = el('ul');
      (list.length ? list : later).forEach(function (m) { ul.appendChild(el('li', null, m)); });
      missing.appendChild(ul);
    }

    // start with the example from the tests so the numbers can be checked
    addOrIncrease('Outlet replacement', 189);
    addOrIncrease('Outlet replacement', 189);
    draft.estimate.push({ id: nextId++, label: 'Diagnostic fee', quantity: 1, unitPrice: 89.5 });
    render();
  }
})();

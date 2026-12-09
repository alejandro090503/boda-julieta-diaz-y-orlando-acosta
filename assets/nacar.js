/* ═══ Perlas de nácar vivas · Julieta & Orlando ═══
   Un solo motor dibuja una perla con luz por píxel (difusa, especular y el iris del nácar
   que cambia con el ángulo de la luz). Cada perla de la página copia ese cuadro:
   - <canvas class="nacar-suelta" data-size="48"> perla suelta
   - .pearl-strand (svg con circle.pl) → el hilo se pinta en un canvas encima
   Solo anima lo visible; se detiene con la pestaña oculta; prefers-reduced-motion = cuadro fijo. */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = 112, src = document.createElement('canvas'); src.width = src.height = N;
  var sx = src.getContext('2d'), im = sx.createImageData(N, N), D = im.data;
  var c = (N - 1) / 2, R = N * .46, X = [], Y = [], Z = [], A = [], K = [];
  for (var j = 0; j < N; j++) for (var i = 0; i < N; i++){
    var x = (i - c) / R, y = (j - c) / R, r2 = x*x + y*y;
    if (r2 >= 1) continue;
    X.push(x); Y.push(y); Z.push(Math.sqrt(1 - r2)); K.push((j*N + i) * 4);
    A.push(Math.max(0, Math.min(1, (1 - Math.sqrt(r2)) * R)) * 255);
  }
  var n = X.length, last = -1;
  function render(t){
    var a = reduce ? 0 : t * .00042, sh = reduce ? 0 : t * .00055;
    var lx = -.5 + Math.cos(a) * .32, ly = -.58 + Math.sin(a * 1.3) * .2, lz = .78;
    var l = Math.hypot(lx, ly, lz); lx /= l; ly /= l; lz /= l;
    var hx = lx, hy = ly, hz = lz + 1, h = Math.hypot(hx, hy, hz); hx /= h; hy /= h; hz /= h;
    for (var k = 0; k < n; k++){
      var x = X[k], y = Y[k], z = Z[k];
      var nd = x*lx + y*ly + z*lz; if (nd < 0) nd = 0;
      var sp = x*hx + y*hy + z*hz; if (sp < 0) sp = 0;
      var s2 = sp*sp, s4 = s2*s2, s8 = s4*s4, s16 = s8*s8, s64 = s16*s16*s16*s16;
      var spec = s64 * s16 * 1.0 + s8 * s4 * .14;
      var ph = (1 - z) * 4.0 + nd * 1.1 + sh;
      var tt = Math.sin(ph) * .5 + .5, uu = Math.cos(ph * 1.3) * .5 + .5;
      /* película: rosa ↔ champán ↔ lila */
      var fr = 1 * uu + .90 * (1 - uu), fg = (.82*tt + .92*(1-tt)) * uu + .87 * (1 - uu), fb = (.88*tt + .78*(1-tt)) * uu + 1 * (1 - uu);
      var shade = .38 + .7 * Math.pow(nd, 1.15), iw = .6 * (1 - z);
      var cr = .98 * shade * (1 - iw) + fr * shade * iw * 1.1 + spec;
      var cg = .94 * shade * (1 - iw) + fg * shade * iw * 1.1 + spec * .98;
      var cb = .89 * shade * (1 - iw) + fb * shade * iw * 1.1 + spec * .95;
      var rr = x*x + y*y, rim = rr > .62 ? (rr - .62) / .38 : 0, rk = 1 - .3 * rim * Math.sqrt(rim);
      var bounce = (y > 0 ? y : 0) * (1 - z) * .1;
      var p = K[k];
      D[p]   = Math.min(255, (cr * rk + bounce) * 255);
      D[p+1] = Math.min(255, (cg * rk + bounce * .86) * 255);
      D[p+2] = Math.min(255, (cb * rk + bounce * .7) * 255);
      D[p+3] = A[k];
    }
    sx.putImageData(im, 0, 0);
  }

  var items = [];
  function observe(it, el){
    if (!('IntersectionObserver' in window)){ it.on = true; return; }
    new IntersectionObserver(function(es){ es.forEach(function(e){ it.on = e.isIntersecting; if (it.on && !it.t0) it.t0 = performance.now(); }); }, { rootMargin: '80px' }).observe(el);
  }
  function fit(cv){ var r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d)); return d; }

  /* perla suelta */
  function suelta(cv){
    var z = parseFloat(cv.dataset.size || 40);
    cv.style.width = cv.style.height = z + 'px';
    var it = { cv: cv, x: cv.getContext('2d'), flip: items.length % 2 === 1, draw: function(){
      var w = cv.width, h = cv.height; it.x.clearRect(0, 0, w, h);
      it.x.save(); if (it.flip){ it.x.translate(w, 0); it.x.scale(-1, 1); }
      it.x.drawImage(src, 0, 0, w, h); it.x.restore();
    } };
    fit(cv); addEventListener('resize', function(){ fit(cv); it.dirty = true; });
    observe(it, cv); items.push(it); it.dirty = true; return it;
  }

  /* hilo de perlas: lee las posiciones del svg y pinta encima */
  function hilo(st){
    var svg = st.querySelector('svg'); if (!svg) return;
    var cv = document.createElement('canvas'); cv.className = 'nacar-hilo'; cv.setAttribute('aria-hidden', 'true');
    st.appendChild(cv);
    var vb = svg.viewBox.baseVal, beads = [].map.call(svg.querySelectorAll('circle.pl'), function(ci){
      ci.style.opacity = '0'; return { x: +ci.getAttribute('cx'), y: +ci.getAttribute('cy'), r: +ci.getAttribute('r') }; });
    var mid = (beads.length - 1) / 2, d = 1;
    function place(){
      var sr = svg.getBoundingClientRect(), pr = st.getBoundingClientRect();
      cv.style.left = (sr.left - pr.left) + 'px'; cv.style.top = (sr.top - pr.top) + 'px';
      cv.style.width = sr.width + 'px'; cv.style.height = sr.height + 'px'; d = fit(cv); it.dirty = true;
    }
    var it = { cv: cv, x: cv.getContext('2d'), draw: function(now){
      var w = cv.width, h = cv.height, s = w / vb.width; it.x.clearRect(0, 0, w, h);
      var done = true;
      beads.forEach(function(b, i){
        var p = 1;
        if (!reduce){ var t = (now - (it.t0 || now) - Math.abs(i - mid) * 45) / 550; p = Math.max(0, Math.min(1, t)); if (p < 1) done = false; }
        if (p <= 0) return;
        var e = 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);   /* back.out */
        var rr = b.r * s * 1.08 * e, yy = (b.y - 14 * (1 - p)) * s;
        it.x.globalAlpha = Math.min(1, p * 1.6);
        it.x.save(); if (i % 2){ it.x.translate(b.x * s, 0); it.x.scale(-1, 1); it.x.translate(-b.x * s, 0); }
        it.x.drawImage(src, b.x * s - rr, yy - rr, rr * 2, rr * 2); it.x.restore();
      });
      it.x.globalAlpha = 1; it.intro = !done;
    } };
    observe(it, st); items.push(it);
    place(); addEventListener('resize', place); addEventListener('load', place);
    return it;
  }


  /* lluvia de perlas 3D: cada perla copia el cuadro vivo (luz y nácar en tiempo real),
     con profundidad (tamaño, velocidad, nitidez), vaivén y destello cuando la luz la toca */
  var FM = new Image(); FM.src = 'assets/flare-mini.webp';
  function lluvia(cv){
    var x = cv.getContext('2d'), d = 1, on = false, n = parseInt(cv.dataset.n || (innerWidth < 600 ? 8 : 12)), P = [];
    function sz(){ d = fit(cv); }
    for (var i = 0; i < n; i++){ var z = Math.random();
      P.push({ x: Math.random(), y: Math.random() * 1.2 - .2, z: z, v: .018 + z * .03, s: 7 + z * 15, ph: Math.random() * 6.28, w: .4 + Math.random() * .6, g: Math.random() * 6.28 }); }
    P.sort(function(a, b){ return a.z - b.z; });
    sz(); addEventListener('resize', sz);
    /* se registra en el motor para que el cuadro de luz siga vivo mientras se ve */
    var it = { cv: cv, draw: function(){} }; observe(it, cv); items.push(it);
    var last = 0;
    (function loop(t){
      if (it.on && !document.hidden){
        var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
        var W = cv.width, H = cv.height; x.clearRect(0, 0, W, H);
        P.forEach(function(p){
          if (!reduce){ p.y += p.v * dt * 1.6; if (p.y > 1.12){ p.y = -.12; p.x = Math.random(); } }
          var X = (p.x + Math.sin(t / 1900 * p.w + p.ph) * .035) * W, Y = p.y * H, r = p.s * d;
          x.globalAlpha = .55 + p.z * .45;
          /* sombra suave: la perla flota */
          x.drawImage(src, X - r, Y - r, r * 2, r * 2);
          /* destello cuando pasa por la luz */
          var gl = Math.pow(Math.max(0, Math.sin(t / 900 + p.g)), 24);
          if (gl > .15 && FM.complete && p.z > .45){ var f = r * 2.6; x.globalAlpha = gl * .9; x.drawImage(FM, X - r * .35 - f / 2, Y - r * .4 - f / 2, f, f); }
        });
        x.globalAlpha = 1;
      } else last = t;
      requestAnimationFrame(loop);
    })(0);
  }
  var fr = 0;
  function loop(now){
    if (!document.hidden){
      var vis = items.filter(function(it){ return it.on || it.dirty; });
      if (vis.length && (reduce ? last < 0 : (fr++ & 1) === 0)){
        render(now); last = now;
        vis.forEach(function(it){ it.dirty = false; it.draw(now); });
      } else if (reduce){
        vis.forEach(function(it){ if (it.dirty || it.intro){ it.dirty = false; it.draw(now); } });
      }
    }
    requestAnimationFrame(loop);
  }
  render(0);
  window.Nacar = { suelta: suelta, hilo: hilo, lluvia: lluvia, frame: src };
  function init(){
    document.querySelectorAll('canvas.nacar-suelta').forEach(suelta);
    document.querySelectorAll('.pearl-strand').forEach(hilo);
    document.querySelectorAll('canvas.nacar-lluvia').forEach(lluvia);
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

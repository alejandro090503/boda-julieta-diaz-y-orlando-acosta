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
  /* PERLA PREMIUM: tres luces (principal cálida, relleno frío y contraluz), brillo especular nítido + halo,
     reflejo de ventana, borde iluminado (Fresnel) con el oriente rosa-verde del nácar y vetas de crecimiento
     que giran con la perla, como el mosaico de la bola de Kiara. */
  function nrm(a, b, c){ var l = Math.hypot(a, b, c); return [a / l, b / l, c / l]; }
  var L1 = nrm(-.55, -.62, .58), L2 = nrm(.78, -.05, .62), L3 = nrm(.1, .85, -.2);
  var H1 = nrm(L1[0], L1[1], L1[2] + 1), H2 = nrm(L2[0], L2[1], L2[2] + 1);
  function renderTo(D2, t, fase){
    var gir = reduce ? fase : t * .00055 + fase, cg = Math.cos(gir), sg = Math.sin(gir);
    var til = .35, ct = Math.cos(til), st = Math.sin(til);
    for (var k = 0; k < n; k++){
      var x = X[k], y = Y[k], z = Z[k];
      var d1 = x*L1[0] + y*L1[1] + z*L1[2]; if (d1 < 0) d1 = 0;
      var d2 = x*L2[0] + y*L2[1] + z*L2[2]; if (d2 < 0) d2 = 0;
      var s1 = x*H1[0] + y*H1[1] + z*H1[2]; if (s1 < 0) s1 = 0;
      var s2 = x*H2[0] + y*H2[1] + z*H2[2]; if (s2 < 0) s2 = 0;
      var a2 = s1*s1, a4 = a2*a2, a8 = a4*a4, a16 = a8*a8, a32 = a16*a16, a64 = a32*a32;
      var spec = a64 * a32 * 1.55 + a16 * .32 + a4 * .05;        /* punto nítido + halo + satinado */
      var b2 = s2*s2, b4 = b2*b2, b8 = b4*b4, b16 = b8*b8;
      var spec2 = b16 * b16 * .55;
      var fr = 1 - z, fres = fr * fr * (3 - 2 * fr);               /* Fresnel */
      var rim = Math.pow(Math.max(0, x*L3[0] + y*L3[1] + z*L3[2] + .35), 3) * fres * .55;
      /* ventana: franja de luz suave arriba a la izquierda */
      var vx = x + .38, vy = y + .46, win = Math.max(0, 1 - (vx*vx*9 + vy*vy*22)) * .22;
      /* vetas de crecimiento del nácar, giran con la perla */
      var rx = x * cg + z * sg, rz = -x * sg + z * cg, ry = y * ct - rz * st;
      var vet = Math.sin(ry * 22 + Math.sin(rx * 7) * 1.6) * .5 + .5;
      var shade = .2 + .7 * Math.pow(d1, 1.1) + .16 * d2;
      shade *= .94 + vet * .06;
      /* oriente: rosa → dorado → verde agua en el borde */
      var o = fres * .55 + vet * .08, ph = fres * 5.2 + rx * 1.3;
      var orR = .5 + .5 * Math.cos(ph), orG = .5 + .5 * Math.cos(ph - 2.1), orB = .5 + .5 * Math.cos(ph - 4.2);
      var r = .985 * shade + (orR * .9 + .1) * o * .38 + rim + spec + spec2 * 1.0 + win;
      var g = .955 * shade + (orG * .7 + .2) * o * .30 + rim * .95 + spec * .99 + spec2 * .97 + win;
      var bl = .925 * shade + (orB * .8 + .2) * o * .36 + rim * 1.02 + spec * .97 + spec2 * 1.0 + win * .98;
      var ao = 1 - .18 * Math.pow(fr, 4);                         /* oclusión en el contorno */
      var p = K[k];
      D2[p] = Math.min(255, r * ao * 255); D2[p+1] = Math.min(255, g * ao * 255); D2[p+2] = Math.min(255, bl * ao * 255); D2[p+3] = A[k];
    }
  }
  function render(t){ renderTo(D, t, 0); sx.putImageData(im, 0, 0); }
  /* dos variantes más con otra fase de giro, para que la lluvia no gire en sincronía */
  var VAR = [src];
  for (var vi = 1; vi < 3; vi++){ var vc = document.createElement('canvas'); vc.width = vc.height = N; var vxc = vc.getContext('2d');
    VAR.push({ c: vc, x: vxc, im: vxc.createImageData(N, N), f: vi * 2.1 }); }
  function renderVar(t){ for (var q = 1; q < VAR.length; q++){ var v = VAR[q]; renderTo(v.im.data, t, v.f); v.x.putImageData(v.im, 0, 0); } }
  var BL = document.createElement('canvas'); BL.width = BL.height = N; var blx = BL.getContext('2d'), hasF = 'filter' in blx;
  function renderBlur(){ blx.clearRect(0, 0, N, N); if (hasF){ blx.filter = 'blur(3px)'; } blx.drawImage(src, 0, 0); if (hasF) blx.filter = 'none'; }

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
  var FM = new Image(); FM.src = 'assets/flare-mini.webp'; var lluvias = [];
  function lluvia(cv){
    var x = cv.getContext('2d'), d = 1, n = parseInt(cv.dataset.n || (innerWidth < 600 ? 7 : 11)), P = [];
    function sz(){ d = fit(cv); }
    for (var i = 0; i < n; i++){ var z = Math.random();
      P.push({ x: Math.random(), y: Math.random() * 1.2 - .2, z: z, v: .02 + z * .035, s: 5 + z * z * 21, ph: Math.random() * 6.28, w: .4 + Math.random() * .6, g: Math.random() * 6.28, q: i % 3, rot: (Math.random() - .5) * 1.2 }); }
    P.sort(function(a, b){ return a.z - b.z; });
    sz(); addEventListener('resize', sz);
    var it = { cv: cv, draw: function(){} }; observe(it, cv); items.push(it); lluvias.push(it);
    var last = 0;
    (function loop(t){
      if (it.on && !document.hidden){
        var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
        var W = cv.width, H = cv.height; x.clearRect(0, 0, W, H);
        P.forEach(function(p){
          if (!reduce){ p.y += p.v * dt * 1.6; if (p.y > 1.12){ p.y = -.12; p.x = Math.random(); } }
          var X0 = (p.x + Math.sin(t / 1900 * p.w + p.ph) * .035) * W, Y0 = p.y * H, r = p.s * d;
          var img = p.z < .3 ? BL : (VAR[p.q].c || VAR[p.q]);
          /* estela de caída en las cercanas */
          if (p.z > .6 && !reduce){ x.globalAlpha = .12; x.drawImage(img, X0 - r, Y0 - r - r * .9, r * 2, r * 2); x.globalAlpha = .2; x.drawImage(img, X0 - r, Y0 - r - r * .45, r * 2, r * 2); }
          x.globalAlpha = .45 + p.z * .55;
          x.save(); x.translate(X0, Y0); x.rotate(Math.sin(t / 2600 + p.ph) * p.rot * .15);
          x.drawImage(img, -r, -r, r * 2, r * 2); x.restore();
          var gl = Math.pow(Math.max(0, Math.sin(t / 900 + p.g)), 24);
          if (gl > .15 && FM.complete && p.z > .45){ var f = r * 2.8; x.globalAlpha = gl * .95; x.drawImage(FM, X0 - r * .38 - f / 2, Y0 - r * .42 - f / 2, f, f); }
        });
        x.globalAlpha = 1;
      } else last = t;
      requestAnimationFrame(loop);
    })(0);
  }
  /* guirnalda de perlas con moños colgantes: la guirnalda queda fija y cada colgante se mece por su lado */
  function colgantes(cv){
    var x = cv.getContext('2d'), d = 1;
    var it = { cv: cv, draw: function(){} }; observe(it, cv); items.push(it);
    function sz(){ d = fit(cv); } sz(); addEventListener('resize', sz);
    var A = [.06, .27, .5, .73, .94];          /* puntos de unión de la guirnalda */
    var C = [{ x: .16, L: 118, k: 1 }, { x: .385, L: 58, k: .9 }, { x: .615, L: 58, k: .9 }, { x: .84, L: 118, k: 1 }, { x: .5, L: 8, k: .75 }];
    C.forEach(function(c, i){ c.ph = i * 1.7; c.w = .9 + (i % 3) * .18; });
    /* perla en tono crema cálido (como las del reel): el cuadro vivo se aclara hacia marfil */
    var tc = document.createElement('canvas'); tc.width = tc.height = N; var tx = tc.getContext('2d');
    function tinta(){ tx.clearRect(0, 0, N, N); tx.globalCompositeOperation = 'source-over'; tx.drawImage(src, 0, 0);
      tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = 'rgba(255,241,222,.42)'; tx.fillRect(0, 0, N, N); }
    function perla(px, py, r, a){ x.globalAlpha = a == null ? 1 : a; x.drawImage(tc, px - r, py - r, r * 2, r * 2); }
    function guirnalda(W){
      var y0 = 14 * d;
      for (var i = 0; i < A.length - 1; i++){
        var x1 = A[i] * W, x2 = A[i + 1] * W, sag = 34 * d, n = Math.round((x2 - x1) / (4.6 * d));
        for (var k = 0; k <= n; k++){ var t = k / n, px = x1 + (x2 - x1) * t, py = y0 + 4 * sag * t * (1 - t); perla(px, py, 2.6 * d); }
        var sag2 = 52 * d;   /* segunda vuelta más baja y más fina */
        for (var k2 = 0; k2 <= n; k2++){ var t2 = k2 / n, qx = x1 + (x2 - x1) * t2, qy = y0 + 4 * sag2 * t2 * (1 - t2); perla(qx, qy, 1.9 * d, .9); }
      }
      A.forEach(function(a){ var ax = a * W; for (var r = 0; r < 6; r++){ var an = r / 6 * 6.283; perla(ax + Math.cos(an) * 6 * d, y0 + Math.sin(an) * 6 * d, 2.4 * d); } perla(ax, y0, 4.2 * d); });
    }
    function mono(c, W, t){
      var ax = c.x * W, ay = 14 * d + 4 * 34 * d * .25 * (1 - .25) * (c.L > 20 ? 0 : 1), L = c.L * d, s = c.k * d;
      var ang = reduce ? 0 : Math.sin(t / 1000 * c.w + c.ph) * .075 + Math.sin(t / 1000 * c.w * 2.3 + c.ph) * .015;
      x.save(); x.translate(ax, 14 * d); x.rotate(ang);
      for (var y = 0; y < L; y += 3.9 * d) perla(0, y, 1.8 * d);           /* hilo */
      var cy = L + 10 * s;
      [-1, 1].forEach(function(sd){                                          /* las dos lazadas del moño */
        for (var k = 0; k < 24; k++){ var t2 = k / 24 * 6.283, ex = sd * (14 + 13 * Math.cos(t2)) * s, ey = -2 * s + 9 * Math.sin(t2) * s; perla(ex, cy + ey, 2 * s); }
      });
      [-1, 1].forEach(function(sd){                                          /* colas con perla grande */
        for (var k = 1; k <= 10; k++){ perla(sd * k * 1.15 * s, cy + k * 3.6 * s, 1.9 * s); }
        perla(sd * 12 * s, cy + 44 * s, 6.4 * s);
      });
      perla(0, cy, 5 * s);                                                    /* nudo */
      x.restore();
    }
    (function loop(t){
      if (it.on && !document.hidden){
        var W = cv.width, H = cv.height; x.clearRect(0, 0, W, H); tinta();
        C.forEach(function(c){ mono(c, W, t); });
        guirnalda(W); x.globalAlpha = 1;
      }
      requestAnimationFrame(loop);
    })(0);
  }
  var fr = 0;
  function loop(now){
    if (!document.hidden){
      var vis = items.filter(function(it){ return it.on || it.dirty; });
      if (vis.length && (reduce ? last < 0 : (fr++ & 1) === 0)){
        render(now); last = now;
        if (lluvias.some(function(l){ return l.on; })){ renderVar(now); renderBlur(); }
        vis.forEach(function(it){ it.dirty = false; it.draw(now); });
      } else if (reduce){
        vis.forEach(function(it){ if (it.dirty || it.intro){ it.dirty = false; it.draw(now); } });
      }
    }
    requestAnimationFrame(loop);
  }
  render(0); renderVar(0); renderBlur();
  window.Nacar = { suelta: suelta, hilo: hilo, lluvia: lluvia, colgantes: colgantes, frame: src };
  function init(){
    document.querySelectorAll('canvas.nacar-suelta').forEach(suelta);
    document.querySelectorAll('.pearl-strand').forEach(hilo);
    document.querySelectorAll('canvas.nacar-lluvia').forEach(lluvia);
    document.querySelectorAll('canvas.nacar-colgantes').forEach(colgantes);
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

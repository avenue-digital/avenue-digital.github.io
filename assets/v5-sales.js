/* Avenue Digital v5: експорт брендованих PNG-карток (Canvas 2x DPR, 0 blur, 0 XSS) та режим пітчу ?pitch=1. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (v) { return String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); };
  var clean = function (raw, maxLen) {
    var s = String(raw == null ? '' : raw).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
    return s.length > (maxLen || 44) ? s.slice(0, maxLen || 44).trim() : s;
  };
  var slugify = function (raw) {
    var s = String(raw == null ? '' : raw).toLowerCase()
      .replace(/[^a-z0-9\u0400-\u04FF]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    return s || 'avenue';
  };
  var track = function (ev, val) {
    if (typeof window.avTrack === 'function') window.avTrack(ev, val);
  };
  var todayLabel = function () {
    var d = new Date();
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    return dd + '.' + mm + '.' + d.getFullYear();
  };
  var todayIso = function () {
    var d = new Date();
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd;
  };

  /* Векторний логотип «avenue.» для Canvas (точні контури з assets/brand-init.js) */
  var WM_PATHS = [
    'M23.5 13C12 13 4 21.4 4 33.4C4 45.4 11.8 53 22.8 53C29.4 53 34.4 50 37.5 44.8V52H48.6V14H37.5V21.2C34.4 16 29.5 13 23.5 13ZM26.4 22.6C32.5 22.6 36.8 27 36.8 33.4C36.8 39.8 32.5 43.8 26.4 43.8C20.2 43.8 15.8 39.5 15.8 33.4C15.8 27.3 20.2 22.6 26.4 22.6Z',
    'M53.2 14H65.2L75.4 40.6L85.6 14H97.4L81.2 52H69.4L53.2 14Z',
    'M120.8 13C108.5 13 100.2 21.4 100.2 33.4C100.2 45.4 108.6 53.2 121.6 53.2C131.1 53.2 138 48.8 140.8 41.6H129.4C127.8 43.8 125.1 45 121.6 45C116.1 45 112.4 41.9 111.6 36.5H142.2C142.4 35.1 142.5 33.6 142.5 32.3C142.5 20.8 134.1 13 120.8 13ZM111.8 28.9C112.8 24 116.2 21.1 121.1 21.1C126.1 21.1 129.6 24 130.6 28.9H111.8Z',
    'M148.8 14H159.9V19.9C162.8 15.4 167.5 13 173.4 13C182.9 13 188.8 19.3 188.8 29.6V52H177.2V31.5C177.2 25.8 174 22.6 168.9 22.6C163.5 22.6 160.2 26.2 160.2 32.3V52H148.8V14Z',
    'M196.2 14H207.8V34.6C207.8 40.3 211 43.5 216.1 43.5C221.5 43.5 224.8 39.9 224.8 33.8V14H236.4V52H225.3V46.1C222.4 50.6 217.7 53 211.8 53C202.3 53 196.2 46.7 196.2 36.4V14Z',
    'M263.6 13C251.3 13 243 21.4 243 33.4C243 45.4 251.4 53.2 264.4 53.2C273.9 53.2 280.8 48.8 283.6 41.6H272.2C270.6 43.8 267.9 45 264.4 45C258.9 45 255.2 41.9 254.4 36.5H285C285.2 35.1 285.3 33.6 285.3 32.3C285.3 20.8 276.9 13 263.6 13ZM254.6 28.9C255.6 24 259 21.1 263.9 21.1C268.9 21.1 272.4 24 273.4 28.9H254.6Z'
  ];

  function drawWordmark(ctx, x, y, width, color, dotColor) {
    var scale = width / 328;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (typeof Path2D === 'function') {
      ctx.fillStyle = color;
      WM_PATHS.forEach(function (d) { ctx.fill(new Path2D(d)); });
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(305.5, 44.5, 7.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = color;
      ctx.font = '700 42px "Onest", Arial, sans-serif';
      ctx.fillText('avenue', 0, 44);
      ctx.fillStyle = dotColor;
      ctx.fillText('.', 285, 44);
    }
    ctx.restore();
  }

  function rrect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, text, bg, fg, padX) {
    var px = padX || 12;
    ctx.save();
    ctx.font = '600 12px "Onest", Arial, sans-serif';
    var tw = ctx.measureText(text).width;
    var pw = tw + px * 2;
    var ph = 26;
    rrect(ctx, x, y, pw, ph, 13);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + px, y + ph / 2 + 0.5);
    ctx.restore();
    return pw;
  }

  function drawPillRight(ctx, rightX, y, text, bg, fg, padX) {
    var px = padX || 12;
    ctx.save();
    ctx.font = '600 12px "Onest", Arial, sans-serif';
    var pw = ctx.measureText(text).width + px * 2;
    ctx.restore();
    return drawPill(ctx, rightX - pw, y, text, bg, fg, px);
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    var words = clean(text, 160).split(' ');
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? (cur + ' ' + words[i]) : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
        if (lines.length === maxLines - 1) break;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
  }

  function drawAtelierBg(ctx, W, H) {
    ctx.fillStyle = '#060D0A';
    ctx.fillRect(0, 0, W, H);

    var g1 = ctx.createRadialGradient(W * 0.84, H * 0.14, 10, W * 0.84, H * 0.14, 340);
    g1.addColorStop(0, 'rgba(36, 123, 78, 0.34)');
    g1.addColorStop(1, 'rgba(6, 13, 10, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    var g2 = ctx.createRadialGradient(W * 0.14, H * 0.88, 10, W * 0.14, H * 0.88, 280);
    g2.addColorStop(0, 'rgba(216, 181, 114, 0.10)');
    g2.addColorStop(1, 'rgba(6, 13, 10, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(140, 220, 175, 0.036)';
    ctx.lineWidth = 1;
    for (var gx = 36; gx < W; gx += 44) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = 36; gy < H; gy += 44) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
  }

  function waitFonts() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return Promise.race([
      document.fonts.ready.catch(function () {}),
      new Promise(function (resolve) { setTimeout(resolve, 350); })
    ]);
  }

  function downloadCanvas(canvas, filename, statusEl, okMsg) {
    return new Promise(function (resolve) {
      var finish = function (blob) {
        if (!blob) {
          if (statusEl) statusEl.textContent = 'Не вдалося згенерувати PNG.';
          resolve(false);
          return;
        }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        if (statusEl) {
          statusEl.textContent = okMsg;
          setTimeout(function () {
            if (statusEl.textContent === okMsg) statusEl.textContent = '';
          }, 3200);
        }
        resolve(true);
      };
      if (canvas.toBlob) {
        canvas.toBlob(finish, 'image/png');
      } else {
        var bin = atob(canvas.toDataURL('image/png').split(',')[1] || '');
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        finish(new Blob([arr], { type: 'image/png' }));
      }
    });
  }

  function drawCheck(ctx, cx, cy, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 0.5);
    ctx.lineTo(cx - 1.5, cy + 4);
    ctx.lineTo(cx + 5.5, cy - 3.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawCross(ctx, cx, cy, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4);
    ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4);
    ctx.stroke();
    ctx.restore();
  }

  /* ===== [17] Експорт картки 4:5 (1080x1350, 2x DPR) із #vs ===== */
  function renderVsCardCanvas() {
    var W = 540, H = 675, DPR = 2;
    var canvas = document.createElement('canvas');
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    var ctx = canvas.getContext('2d');
    ctx.scale(DPR, DPR);

    var niche = window.AV_CUR_NICHE || { id: 'barber', name: 'Барбершоп', biz: 'Канон', check: 600, sim: { svcs: [{ name: 'Стрижка + борода', price: 950 }] } };
    var svcs = (niche.sim && niche.sim.svcs) || [];
    var picked = svcs[1] || svcs[0] || { name: 'Стрижка + борода', price: niche.check || 950 };
    var samplePrice = Number(picked.price) || 950;
    var sampleSvc = clean(picked.name || 'Стрижка + борода', 36);

    drawAtelierBg(ctx, W, H);

    /* Шапка картки */
    drawWordmark(ctx, 36, 32, 128, '#ECF3EE', '#7EE2AC');
    ctx.font = '500 12px "Onest", Arial, sans-serif';
    ctx.fillStyle = '#9BB2A5';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('Демо-приклад · ' + todayLabel(), W - 36, 42);
    ctx.textAlign = 'left';

    /* Заголовок */
    ctx.font = '600 32px "Literata", Georgia, serif';
    ctx.fillStyle = '#ECF3EE';
    ctx.textBaseline = 'top';
    ctx.fillText('22:30. Direct і DIKIDI', 36, 86);
    ctx.font = 'italic 500 32px "Literata", Georgia, serif';
    ctx.fillStyle = '#7EE2AC';
    ctx.fillText('проти власного клубу', 36, 124);

    /* Блок «До» */
    var x = 36, bw = W - 72;
    rrect(ctx, x, 182, bw, 186, 20);
    ctx.fillStyle = '#141B18';
    ctx.fill();
    ctx.strokeStyle = 'rgba(236, 243, 238, 0.11)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawPill(ctx, x + 20, 200, 'До · Direct і DIKIDI', 'rgba(255, 138, 128, 0.16)', '#FFACA4', 12);
    ctx.textAlign = 'right';
    ctx.font = '600 18px "Literata", Georgia, serif';
    ctx.fillStyle = '#FF8A80';
    ctx.textBaseline = 'middle';
    ctx.fillText('\u2212' + fmt(samplePrice) + ' грн / вечір', x + bw - 20, 213);
    ctx.textAlign = 'left';

    var loseRows = [
      'Нічні повідомлення без відповіді до ранку',
      'Чужа база і банери конкурентів у каталозі',
      'Доплата за кожного майстра та платні SMS',
      'Порожні вікна без нагадувань за 2 год і 15 хв'
    ];
    ctx.font = '400 14.5px "Onest", Arial, sans-serif';
    loseRows.forEach(function (txt, idx) {
      var ry = 250 + idx * 28;
      drawCross(ctx, x + 28, ry, '#FF8A80');
      ctx.fillStyle = '#CED8D2';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, x + 46, ry + 0.5);
    });

    /* Блок «Після» */
    rrect(ctx, x, 386, bw, 208, 20);
    var wg = ctx.createLinearGradient(x, 386, x + bw, 594);
    wg.addColorStop(0, '#10241A');
    wg.addColorStop(1, '#09150F');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(126, 226, 172, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawPill(ctx, x + 20, 404, 'Після · Власний клуб Avenue', 'rgba(126, 226, 172, 0.16)', '#7EE2AC', 12);
    ctx.textAlign = 'right';
    ctx.font = '600 18px "Literata", Georgia, serif';
    ctx.fillStyle = '#7EE2AC';
    ctx.textBaseline = 'middle';
    ctx.fillText('+' + fmt(samplePrice) + ' грн у касі', x + bw - 20, 417);
    ctx.textAlign = 'left';

    var winRows = [
      'Запис за 3 тапи 24/7 без логіну й дзвінків',
      'Ваш бренд і ваша база клієнтів, 0% комісії',
      'Повернення «Пора знову» за циклом послуги',
      'Нагадування за 2 год і 15 хв у Telegram'
    ];
    ctx.font = '500 14.5px "Onest", Arial, sans-serif';
    winRows.forEach(function (txt, idx) {
      var ry = 454 + idx * 28;
      drawCheck(ctx, x + 28, ry, '#7EE2AC');
      ctx.fillStyle = '#ECF3EE';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, x + 46, ry + 0.5);
    });

    /* Латунна смужка умов усередині «Після» */
    rrect(ctx, x + 20, 554, bw - 40, 26, 8);
    ctx.fillStyle = 'rgba(216, 181, 114, 0.14)';
    ctx.fill();
    ctx.fillStyle = '#E6C88B';
    ctx.font = '600 12px "Onest", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('Запуск за 1 день  ·  0% передоплати  ·  ' + sampleSvc, x + 32, 567.5);

    /* Підвал */
    ctx.strokeStyle = 'rgba(236, 243, 238, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(36, 616); ctx.lineTo(W - 36, 616); ctx.stroke();

    ctx.fillStyle = '#9BB2A5';
    ctx.font = '500 12px "Onest", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('Орієнтовний приклад: ' + clean(niche.name, 26) + ' · Avenue Digital', 36, 638);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ECF3EE';
    ctx.fillText('avenue-digital.github.io', W - 36, 638);
    ctx.textAlign = 'left';

    return {
      canvas: canvas,
      filename: 'avenue-vs-4x5-' + slugify(niche.id || 'barber') + '-' + todayIso() + '.png'
    };
  }

  /* ===== [8] Експорт розрахунку PNG (1080x1350, 2x DPR) із #calc ===== */
  var calcBrandTouched = false;

  function readCalcSnapshot() {
    var val = function (id, fallback) {
      var el = $(id);
      return el ? (Number(el.value) || 0) : fallback;
    };
    var chairs = val('c-chairs', 4) || 4;
    var check = val('c-check', 600);
    var no = val('c-noshow', 2);
    var miss = val('c-missed', 3);
    var morning = val('c-morning', 1);
    var directLoss = (no + miss) * check * 4.3;
    var morningLoss = chairs * morning * (check * 0.9) * 0.5 * 4.3;
    var loss = Math.round(directLoss + morningLoss);
    var rec = Math.round(loss / 3);
    var mult = rec > 0 ? Math.max(1, Math.round(rec / 790)) : 0;
    var halfYear = Math.round(rec * 6 * 1.2);
    var bizLaunch = 2950;
    var paybackTxt = 'Немає втрат';
    if (rec > 0) {
      var wkRate = rec / 4.3;
      var weeksRaw = bizLaunch / wkRate;
      paybackTxt = weeksRaw < 1
        ? 'до 1 тижня'
        : weeksRaw <= 8
          ? ('~' + (Math.round(weeksRaw * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' тиж.')
          : ('~' + (Math.round((weeksRaw / 4.3) * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' міс.');
    }
    var niche = window.AV_CUR_NICHE || { id: 'barber', name: 'Барбершоп', phrase: 'вашого барбершопу' };
    var q = new URLSearchParams(location.search);
    var brandInput = $('c-brand');
    var bfInput = $('bfBrand');
    var cityInput = $('bfCity');
    var rawBrand = clean(
      (brandInput && brandInput.value) ||
      (bfInput && bfInput.value) ||
      q.get('brand') || q.get('b') || '',
      40
    );
    var rawCity = clean((cityInput && cityInput.value) || q.get('city') || '', 30);
    return {
      niche: niche,
      brand: rawBrand,
      city: rawCity,
      chairs: chairs,
      check: check,
      no: no,
      miss: miss,
      morning: morning,
      loss: loss,
      rec: rec,
      mult: mult,
      halfYear: halfYear,
      paybackTxt: paybackTxt
    };
  }

  function renderCalcCardCanvas() {
    var s = readCalcSnapshot();
    var W = 540, H = 675, DPR = 2;
    var canvas = document.createElement('canvas');
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    var ctx = canvas.getContext('2d');
    ctx.scale(DPR, DPR);

    drawAtelierBg(ctx, W, H);

    /* Шапка */
    drawWordmark(ctx, 36, 30, 126, '#ECF3EE', '#7EE2AC');
    drawPillRight(ctx, W - 36, 30, 'Орієнтовний розрахунок', 'rgba(216, 181, 114, 0.16)', '#E6C88B', 12);

    /* Заголовок бренду клієнта (безпечно через fillText) */
    var headingText = s.brand
      ? (s.city && s.brand.toLowerCase().indexOf(s.city.toLowerCase()) < 0 ? (s.brand + ' · ' + s.city) : s.brand)
      : ('Для ' + clean(s.niche.phrase || 'вашого бізнесу', 34));
    ctx.font = '600 28px "Literata", Georgia, serif';
    ctx.fillStyle = '#ECF3EE';
    ctx.textBaseline = 'top';
    var hLines = wrapLines(ctx, headingText, W - 72, 2);
    hLines.forEach(function (ln, idx) {
      ctx.fillText(ln, 36, 78 + idx * 33);
    });
    var subY = 78 + hLines.length * 33 + 6;
    ctx.font = '400 13.5px "Onest", Arial, sans-serif';
    ctx.fillStyle = '#9BB2A5';
    ctx.fillText(clean(s.niche.name, 24) + ' · ' + s.chairs + ' крісла · середній чек ' + fmt(s.check) + ' грн · ' + todayLabel(), 36, subY);

    /* Основна картка KPI */
    var cardY = Math.max(166, subY + 30);
    rrect(ctx, 36, cardY, W - 72, 162, 20);
    ctx.fillStyle = '#0C1712';
    ctx.fill();
    ctx.strokeStyle = 'rgba(236, 243, 238, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '500 12.5px "Onest", Arial, sans-serif';
    ctx.fillStyle = '#9BB2A5';
    ctx.fillText('Втрати щомісяця', 58, cardY + 20);

    ctx.font = '600 42px "Literata", Georgia, serif';
    ctx.fillStyle = '#ECF3EE';
    ctx.fillText(fmt(s.loss), 58, cardY + 40);
    var lw = ctx.measureText(fmt(s.loss)).width;
    ctx.font = '500 18px "Onest", Arial, sans-serif';
    ctx.fillStyle = '#9BB2A5';
    ctx.fillText('грн', 58 + lw + 8, cardY + 58);

    ctx.strokeStyle = 'rgba(236, 243, 238, 0.10)';
    ctx.beginPath(); ctx.moveTo(58, cardY + 96); ctx.lineTo(W - 58, cardY + 96); ctx.stroke();

    ctx.font = '500 12px "Onest", Arial, sans-serif';
    ctx.fillStyle = '#9BB2A5';
    ctx.fillText('Повернення (⅓) / міс', 58, cardY + 110);
    ctx.fillText('Окупність «Бізнес» (2 950 грн)', 276, cardY + 110);

    ctx.font = '600 20px "Literata", Georgia, serif';
    ctx.fillStyle = '#7EE2AC';
    ctx.fillText('+' + fmt(s.rec) + ' грн', 58, cardY + 129);
    ctx.fillStyle = '#E6C88B';
    ctx.fillText(s.paybackTxt + (s.mult ? (' · ' + s.mult + '×') : ''), 276, cardY + 129);

    /* Графік на 6 місяців */
    var chartY = cardY + 180;
    var chartH = 158;
    rrect(ctx, 36, chartY, W - 72, chartH, 18);
    ctx.fillStyle = '#101F18';
    ctx.fill();

    ctx.font = '600 12.5px "Onest", Arial, sans-serif';
    ctx.fillStyle = '#ECF3EE';
    ctx.fillText('Динаміка повернення за 6 місяців', 56, chartY + 18);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7EE2AC';
    ctx.fillText('+' + fmt(s.halfYear) + ' грн за півроку', W - 56, chartY + 18);
    ctx.textAlign = 'left';

    var topG = chartY + 46, botG = chartY + 126, spanH = botG - topG;
    var maxV = Math.max(2000, s.loss * 1.18);
    ctx.strokeStyle = 'rgba(236, 243, 238, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(56, botG); ctx.lineTo(W - 56, botG); ctx.stroke();

    var subH = Math.max(2, Math.min(spanH, (790 / maxV) * spanH));
    var subYLine = botG - subH;
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(216, 181, 114, 0.8)';
    ctx.beginPath(); ctx.moveTo(56, subYLine); ctx.lineTo(W - 56, subYLine); ctx.stroke();
    ctx.restore();

    var pts = [];
    for (var m = 0; m < 6; m++) {
      var bx = 64 + m * 68;
      var lH = Math.round((s.loss / maxV) * spanH);
      var gain = s.rec * (0.85 + m * 0.14);
      var gH = Math.min(spanH, Math.round((gain / maxV) * spanH));
      ctx.fillStyle = 'rgba(236, 243, 238, 0.14)';
      rrect(ctx, bx, botG - lH, 20, Math.max(2, lH), 4);
      ctx.fill();
      ctx.fillStyle = '#7EE2AC';
      rrect(ctx, bx + 24, botG - gH, 20, Math.max(2, gH), 4);
      ctx.fill();
      ctx.font = '500 11.5px "Onest", Arial, sans-serif';
      ctx.fillStyle = '#9BB2A5';
      ctx.textAlign = 'center';
      ctx.fillText('М' + (m + 1), bx + 22, botG + 10);
      pts.push([bx + 34, botG - gH]);
    }
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#D8B572';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach(function (pt, idx) {
      if (idx === 0) ctx.moveTo(pt[0], pt[1]);
      else {
        var prev = pts[idx - 1];
        var mx = (prev[0] + pt[0]) / 2;
        ctx.bezierCurveTo(mx, prev[1], mx, pt[1], pt[0], pt[1]);
      }
    });
    ctx.stroke();
    pts.forEach(function (pt, idx) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], idx === 5 ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = idx === 5 ? '#D8B572' : '#0C1712';
      ctx.fill();
      ctx.strokeStyle = '#D8B572';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });

    /* Деталізація вхідних цифр */
    var detY = chartY + chartH + 16;
    if (detY + 86 <= 608) {
      rrect(ctx, 36, detY, W - 72, 74, 16);
      ctx.fillStyle = 'rgba(216, 181, 114, 0.11)';
      ctx.fill();
      ctx.font = '500 12.5px "Onest", Arial, sans-serif';
      ctx.fillStyle = '#ECF3EE';
      ctx.fillText('Неявки: ' + s.no + '/тиж  ·  Нічні без відповіді: ' + s.miss + '/тиж  ·  Ранок: ' + s.morning + '/крісло', 56, detY + 18);
      ctx.font = '600 12.5px "Onest", Arial, sans-serif';
      ctx.fillStyle = '#E6C88B';
      ctx.fillText('0% комісії з запису: фіксована ціна за точку замість платних SMS', 56, detY + 42);
    }

    /* Підвал */
    ctx.strokeStyle = 'rgba(236, 243, 238, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(36, 616); ctx.lineTo(W - 36, 616); ctx.stroke();

    ctx.fillStyle = '#9BB2A5';
    ctx.font = '500 12px "Onest", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('Орієнтовний розрахунок · Avenue Digital · @avenue_digital', 36, 640);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ECF3EE';
    ctx.fillText(todayLabel(), W - 36, 640);
    ctx.textAlign = 'left';

    var fileSlug = slugify(s.brand || s.niche.id || 'barber');
    return {
      canvas: canvas,
      filename: 'avenue-rozrakhunok-' + fileSlug + '-' + todayIso() + '.png'
    };
  }

  function bindCalcExport() {
    var btn = $('c-export-png');
    var status = $('c-export-status');
    var cBrand = $('c-brand');
    var bfBrand = $('bfBrand');

    if (cBrand) {
      var q = new URLSearchParams(location.search);
      var initB = clean(q.get('brand') || q.get('b') || '', 40);
      if (initB && !cBrand.value) cBrand.value = initB;
      cBrand.addEventListener('input', function () {
        calcBrandTouched = true;
      });
    }
    if (bfBrand && cBrand) {
      bfBrand.addEventListener('input', function () {
        if (!calcBrandTouched) cBrand.value = clean(bfBrand.value, 40);
      });
    }

    if (!btn) return;
    btn.addEventListener('click', function () {
      btn.disabled = true;
      if (status) status.textContent = 'Збираємо PNG…';
      waitFonts().then(function () {
        var out = renderCalcCardCanvas();
        return downloadCanvas(out.canvas, out.filename, status, 'Розрахунок PNG збережено.');
      }).then(function () {
        btn.disabled = false;
        track('calc_export_png', (window.AV_CUR_NICHE && window.AV_CUR_NICHE.id) || 'barber');
      });
    });
  }

  function bindVsExport() {
    var btn = $('vsExportPng');
    var status = $('vsExportStatus');
    if (!btn) return;
    btn.addEventListener('click', function () {
      btn.disabled = true;
      if (status) status.textContent = 'Збираємо PNG…';
      waitFonts().then(function () {
        var out = renderVsCardCanvas();
        return downloadCanvas(out.canvas, out.filename, status, 'Картку 4:5 збережено.');
      }).then(function () {
        btn.disabled = false;
        track('vs_export_png', (window.AV_CUR_NICHE && window.AV_CUR_NICHE.id) || 'barber');
      });
    });
  }

  window.AVSales = {
    drawWordmark: drawWordmark,
    drawAtelierBg: drawAtelierBg,
    drawPill: drawPill,
    rrect: rrect,
    wrapLines: wrapLines,
    waitFonts: waitFonts,
    downloadCanvas: downloadCanvas,
    slugify: slugify,
    todayLabel: todayLabel,
    todayIso: todayIso,
    renderVsCardCanvas: renderVsCardCanvas,
    renderCalcCardCanvas: renderCalcCardCanvas
  };

  /* ===== [16] Скрытый питч-режим ?pitch=1 (0 DOM і 0 сліду без параметра) ===== */
  function initPitchMode() {
    var params = new URLSearchParams(location.search);
    if (params.get('pitch') !== '1') return;

    var style = document.createElement('style');
    style.id = 'avPitchStyle';
    style.textContent = [
      '.av-pitch{position:fixed;right:16px;bottom:16px;z-index:70;font:400 13.5px/1.3 "Onest",system-ui,sans-serif;font-variant-numeric:tabular-nums lining-nums;color:#ECF3EE}',
      '@media (max-width:759px){.av-pitch{right:12px;bottom:84px}}',
      '.av-pitch-chip{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 15px;border-radius:999px;border:1px solid rgba(126,226,172,.38);background:#0C1712;color:#ECF3EE;font:600 13.5px/1 "Onest",system-ui,sans-serif;cursor:pointer;box-shadow:0 14px 32px -12px rgba(0,0,0,.72)}',
      '.av-pitch-chip[hidden],.av-pitch-panel[hidden]{display:none}',
      '.av-pitch-panel{width:calc(100vw - 24px);max-width:340px;max-height:70vh;overflow-y:auto;padding:14px;border-radius:20px;border:1px solid rgba(236,243,238,.14);background:#0C1712;color:#ECF3EE;box-shadow:0 22px 48px -16px rgba(0,0,0,.85);display:grid;gap:11px}',
      '.av-pitch-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:9px;border-bottom:1px solid rgba(236,243,238,.11)}',
      '.av-pitch-title{font:600 14px/1.2 "Literata",Georgia,serif;color:#ECF3EE}',
      '.av-pitch-clock{margin-left:auto;font:600 14px/1 "Onest",system-ui,sans-serif;padding:5px 9px;border-radius:999px;background:rgba(126,226,172,.14);color:#7EE2AC}',
      '.av-pitch-clock.is-low{background:rgba(216,181,114,.2);color:#E6C88B}',
      '.av-pitch-grp{display:grid;gap:6px}',
      '.av-pitch-lbl{font:500 12px/1.1 "Onest",system-ui,sans-serif;color:#9BB2A5}',
      '.av-pitch-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}',
      '.av-pitch-row.is-3{grid-template-columns:repeat(3,minmax(0,1fr))}',
      '.av-pitch-btn{min-height:44px;padding:0 10px;border-radius:10px;border:1px solid rgba(236,243,238,.12);background:#13241C;color:#ECF3EE;font:600 12.5px/1.15 "Onest",system-ui,sans-serif;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;text-align:center;cursor:pointer;transition:background-color .16s,border-color .16s}',
      '.av-pitch-btn:hover{border-color:#7EE2AC}',
      '.av-pitch-btn.is-acc{background:#247B4E;border-color:#247B4E;color:#FFFFFF}',
      '.av-pitch-btn.is-ghost{background:transparent;color:#9BB2A5}'
    ].join('\n');
    document.head.appendChild(style);

    var root = document.createElement('aside');
    root.className = 'av-pitch';
    root.id = 'avPitchDock';
    root.setAttribute('aria-label', 'Панель пітч-режиму для дзвінка');

    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'av-pitch-chip';
    chip.textContent = 'Пітч · 01:00';

    var panel = document.createElement('div');
    panel.className = 'av-pitch-panel';

    var head = document.createElement('div');
    head.className = 'av-pitch-head';
    var title = document.createElement('span');
    title.className = 'av-pitch-title';
    title.textContent = 'Пітч-режим';
    var clock = document.createElement('span');
    clock.className = 'av-pitch-clock';
    clock.textContent = '01:00';
    var hideBtn = document.createElement('button');
    hideBtn.type = 'button';
    hideBtn.className = 'av-pitch-btn is-ghost';
    hideBtn.style.minHeight = '44px';
    hideBtn.style.padding = '0 10px';
    hideBtn.textContent = 'Сховати';
    head.appendChild(title);
    head.appendChild(clock);
    head.appendChild(hideBtn);
    panel.appendChild(head);

    var seconds = 60;
    var timerId = 0;
    var running = false;

    function fmtClock(sec) {
      var m = String(Math.floor(sec / 60)).padStart(2, '0');
      var s = String(sec % 60).padStart(2, '0');
      return m + ':' + s;
    }

    function updateClock() {
      var label = fmtClock(seconds);
      clock.textContent = label;
      clock.classList.toggle('is-low', seconds <= 10);
      chip.textContent = 'Пітч · ' + label;
    }

    function makeGroup(labelText, colsClass) {
      var grp = document.createElement('div');
      grp.className = 'av-pitch-grp';
      var lbl = document.createElement('span');
      lbl.className = 'av-pitch-lbl';
      lbl.textContent = labelText;
      var row = document.createElement('div');
      row.className = 'av-pitch-row' + (colsClass ? (' ' + colsClass) : '');
      grp.appendChild(lbl);
      grp.appendChild(row);
      panel.appendChild(grp);
      return row;
    }

    function ensureBarber() {
      var btn = document.querySelector('#nicheChips [data-ni="0"]');
      if (btn && btn.getAttribute('aria-pressed') !== 'true') btn.click();
    }

    var auditJump = null;
    function syncAuditHref() {
      if (!auditJump) return;
      var b = ($('bfBrand') && $('bfBrand').value.trim()) || '';
      var c = ($('bfCity') && $('bfCity').value.trim()) || '';
      var u = new URL('audit/', location.href);
      if (b) u.searchParams.set('b', b);
      if (c) u.searchParams.set('city', c);
      auditJump.setAttribute('href', u.toString());
    }

    function applyPreset(brand, city) {
      ensureBarber();
      var bfB = $('bfBrand');
      var bfC = $('bfCity');
      var calcB = $('c-brand');
      if (bfB) {
        bfB.value = brand;
        bfB.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (bfC) {
        bfC.value = city;
        bfC.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (calcB) {
        calcB.value = brand ? (city ? (brand + ' · ' + city) : brand) : '';
      }
      syncAuditHref();
      track('pitch_preset', brand ? slugify(brand) : 'clear');
    }

    /* 1. Пресети брендів */
    var brandRow = makeGroup('Бренд у 1 клік', '');
    [
      { label: 'Brutal · Київ', brand: 'Brutal', city: 'Київ' },
      { label: 'Крій · Дніпро', brand: 'Крій', city: 'Дніпро' },
      { label: 'Ольха · Львів', brand: 'Ольха', city: 'Львів' },
      { label: 'Очистити', brand: '', city: '', ghost: true }
    ].forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'av-pitch-btn' + (item.ghost ? ' is-ghost' : '');
      b.textContent = item.label;
      b.addEventListener('click', function () { applyPreset(item.brand, item.city); });
      brandRow.appendChild(b);
    });

    /* 2. 3 характери барбершопу */
    var charRow = makeGroup('Характер залу', 'is-3');
    [
      { label: 'Канон', idx: 0 },
      { label: 'Сталь і Пара', idx: 1 },
      { label: 'Свої', idx: 2 }
    ].forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'av-pitch-btn';
      b.textContent = ch.label;
      b.addEventListener('click', function () {
        ensureBarber();
        setTimeout(function () {
          var tab = document.querySelector('#charSwitch [data-char-idx="' + ch.idx + '"]');
          if (tab) tab.click();
          var sites = $('sites');
          if (sites && sites.scrollIntoView) sites.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
        track('pitch_char', String(ch.idx));
      });
      charRow.appendChild(b);
    });

    /* 3. Швидкі переходи */
    var jumpRow = makeGroup('Перехід до сцени', '');
    [
      { label: 'До / Після', href: '#vs' },
      { label: 'Калькулятор', href: '#calc' },
      { label: 'Пульт CRM', href: '#pult' }
    ].forEach(function (j) {
      var a = document.createElement('a');
      a.className = 'av-pitch-btn';
      a.setAttribute('href', j.href);
      a.textContent = j.label;
      jumpRow.appendChild(a);
    });
    auditJump = document.createElement('a');
    auditJump.className = 'av-pitch-btn';
    auditJump.textContent = 'Аудит';
    syncAuditHref();
    jumpRow.appendChild(auditJump);

    /* 4. Таймер 60 с */
    var timerRow = makeGroup('Таймер пітчу (60 с)', '');
    var toggleTimerBtn = document.createElement('button');
    toggleTimerBtn.type = 'button';
    toggleTimerBtn.className = 'av-pitch-btn is-acc';
    toggleTimerBtn.textContent = 'Старт';
    var resetTimerBtn = document.createElement('button');
    resetTimerBtn.type = 'button';
    resetTimerBtn.className = 'av-pitch-btn is-ghost';
    resetTimerBtn.textContent = 'Скинути';

    function stopTimer() {
      running = false;
      clearInterval(timerId);
      timerId = 0;
      toggleTimerBtn.textContent = seconds === 0 ? 'Заново' : 'Старт';
    }

    toggleTimerBtn.addEventListener('click', function () {
      if (running) {
        stopTimer();
        return;
      }
      if (seconds <= 0) seconds = 60;
      running = true;
      toggleTimerBtn.textContent = 'Пауза';
      updateClock();
      timerId = setInterval(function () {
        seconds = Math.max(0, seconds - 1);
        updateClock();
        if (seconds === 0) stopTimer();
      }, 1000);
      track('pitch_timer_start', '60');
    });
    resetTimerBtn.addEventListener('click', function () {
      stopTimer();
      seconds = 60;
      toggleTimerBtn.textContent = 'Старт';
      updateClock();
    });
    timerRow.appendChild(toggleTimerBtn);
    timerRow.appendChild(resetTimerBtn);

    function setExpanded(open) {
      panel.hidden = !open;
      chip.hidden = open;
    }
    chip.addEventListener('click', function () { setExpanded(true); });
    hideBtn.addEventListener('click', function () { setExpanded(false); });

    root.appendChild(chip);
    root.appendChild(panel);
    document.body.appendChild(root);

    setExpanded(window.innerWidth >= 760);
    updateClock();
  }

  function init() {
    bindVsExport();
    bindCalcExport();
    initPitchMode();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

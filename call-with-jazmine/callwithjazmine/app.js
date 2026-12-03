(function () {
  'use strict';
  var API = '/callwithjazmine/api/';
  var ICONS = { meet: '🎥', zoom: '💻', whatsapp: '🟢', messenger: '💬' };
  var SUBS = {
    meet: 'Video call. The link is in your invite.',
    zoom: 'Video call. The link is in your invite.',
    whatsapp: 'Jazmine calls your WhatsApp number.',
    messenger: 'Jazmine calls you on Facebook Messenger.',
  };

  var $ = function (id) { return document.getElementById(id); };
  var form = $('booking');
  var state = { config: null, region: null, method: null, slots: [], day: null, start: null, tz: guessTz() };

  function guessTz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Manila'; } catch (e) { return 'Asia/Manila'; }
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  function fmt(iso, opts, tz) {
    return new Intl.DateTimeFormat(undefined, Object.assign({ timeZone: tz || state.tz }, opts)).format(new Date(iso));
  }
  function dayKey(iso, tz) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz || state.tz, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }

  async function getJSON(path, opts) {
    var res = await fetch(API + path, opts);
    var data = {};
    try { data = await res.json(); } catch (e) { /* empty */ }
    if (!res.ok) { var err = new Error(data.error || 'Something went wrong. Please try again.'); err.data = data; err.status = res.status; throw err; }
    return data;
  }

  function showStatus(msg, isError) {
    var s = $('status');
    s.textContent = '';
    if (msg) s.appendChild(el('div', { class: 'notice' + (isError ? ' error' : ''), text: msg }));
  }

  function reveal(id) {
    var node = $(id);
    var wasHidden = node.hidden;
    node.hidden = false;
    if (wasHidden) setTimeout(function () { node.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
  }

  // ---------- time zone picker ----------
  function fillTz() {
    var sel = $('tz');
    var zones = [];
    try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { zones = []; }
    var top = ['Asia/Manila', state.tz];
    var list = top.concat(zones).filter(function (z, i, a) { return z && a.indexOf(z) === i; });
    list.forEach(function (z) {
      var label = z.replace(/_/g, ' ');
      try {
        var off = new Intl.DateTimeFormat('en-US', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(new Date())
          .filter(function (p) { return p.type === 'timeZoneName'; })[0];
        if (off) label += ' (' + off.value + ')';
      } catch (e) { /* older browsers */ }
      if (z === 'Asia/Manila') label = 'Philippines · ' + label;
      sel.appendChild(el('option', { value: z, text: label }));
    });
    sel.value = state.tz;
    sel.addEventListener('change', function () { state.tz = sel.value; renderSlots(); });
  }

  // ---------- steps ----------
  function onRegion(region) {
    state.region = region;
    state.method = null;
    var list = state.config.methods[region] || [];
    var box = $('methods');
    box.textContent = '';
    box.className = 'choices' + (list.length === 2 ? ' two' : list.length >= 3 ? ' three' : '');
    if (!list.length) {
      box.appendChild(el('p', { class: 'empty', text: 'No call options are open for this right now. Please email hey@gotoluna.com.' }));
    }
    list.forEach(function (m) {
      var input = el('input', { type: 'radio', name: 'method', value: m.id });
      input.addEventListener('change', function () { onMethod(m.id); });
      box.appendChild(el('label', { class: 'choice' }, [
        input,
        el('span', { class: 'card' }, [
          el('span', { class: 'icon', 'aria-hidden': 'true', text: ICONS[m.id] || '📞' }),
          el('span', null, [el('span', { class: 'title', text: m.label }), el('span', { class: 'sub', text: SUBS[m.id] || '' })]),
        ]),
      ]));
    });
    reveal('step-method');
    if (list.length === 1) {
      box.querySelector('input').checked = true;
      onMethod(list[0].id);
    }
  }

  function onMethod(m) {
    state.method = m;
    $('f-phone').hidden = m !== 'whatsapp';
    $('f-messenger').hidden = m !== 'messenger';
    $('phone').required = m === 'whatsapp';
    $('messenger').required = m === 'messenger';
    reveal('step-time');
    if (!state.slotsLoaded) loadSlots();
    updateSummary();
  }

  async function loadSlots() {
    state.slotsLoaded = true;
    var area = $('slots-area');
    area.textContent = '';
    area.appendChild(el('div', { class: 'loading' }, [el('span', { class: 'spinner', 'aria-hidden': 'true' }), " Checking Jazmine's calendar…"]));
    try {
      var data = await getJSON('slots');
      state.slots = data.slots || [];
      renderSlots();
    } catch (err) {
      state.slotsLoaded = false;
      area.textContent = '';
      area.appendChild(el('div', { class: 'notice error', role: 'alert' }, [
        err.message + ' ',
        el('button', { type: 'button', class: 'linkbtn', text: 'Try again', onclick: loadSlots }),
      ]));
    }
  }

  function renderSlots() {
    var area = $('slots-area');
    if (!state.slotsLoaded) return;
    area.textContent = '';
    if (!state.slots.length) {
      var kids = ['All the call times for the next two weeks are taken. New times open every day, so please check back soon.'];
      if (state.config.messengerLink) {
        kids.push(' You can also ');
        kids.push(el('a', { href: state.config.messengerLink, target: '_blank', rel: 'noopener', text: 'message Jazmine on Messenger' }));
        kids.push('.');
      }
      area.appendChild(el('p', { class: 'empty' }, kids));
      return;
    }
    var byDay = {};
    var order = [];
    state.slots.forEach(function (iso) {
      var k = dayKey(iso);
      if (!byDay[k]) { byDay[k] = []; order.push(k); }
      byDay[k].push(iso);
    });
    if (!state.day || !byDay[state.day]) state.day = order[0];
    if (state.start && state.slots.indexOf(state.start) === -1) state.start = null;

    var days = el('div', { class: 'days', role: 'group', 'aria-label': 'Choose a day' });
    order.forEach(function (k) {
      var first = byDay[k][0];
      var b = el('button', {
        type: 'button', class: 'day', 'aria-pressed': String(k === state.day),
        'aria-label': fmt(first, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + byDay[k].length + ' times open',
        onclick: function () { state.day = k; renderSlots(); var t = $('slots-area').querySelector('.time'); if (t) t.focus(); },
      }, [
        el('span', { class: 'dow', text: fmt(first, { weekday: 'short' }) }),
        el('span', { class: 'dnum', text: fmt(first, { day: 'numeric' }) }),
        el('span', { class: 'mon', text: fmt(first, { month: 'short' }) }),
      ]);
      days.appendChild(b);
    });
    area.appendChild(days);

    var showManila = state.tz !== state.config.timezone;
    var times = el('div', { class: 'times', role: 'group', 'aria-label': 'Choose a time on ' + fmt(byDay[state.day][0], { weekday: 'long', month: 'long', day: 'numeric' }) });
    byDay[state.day].forEach(function (iso) {
      var label = fmt(iso, { hour: 'numeric', minute: '2-digit' });
      var kids = [label];
      var aria = label;
      if (showManila) {
        var ph = fmt(iso, { hour: 'numeric', minute: '2-digit' }, state.config.timezone);
        kids.push(el('small', { text: ph + ' in Manila' }));
        aria += ' (' + ph + ' in Manila)';
      }
      times.appendChild(el('button', {
        type: 'button', class: 'time', 'aria-pressed': String(iso === state.start), 'aria-label': aria,
        onclick: function () { state.start = iso; renderSlots(); updateSummary(); reveal('step-details'); setTimeout(function () { $('name').focus({ preventScroll: true }); }, 350); },
      }, kids));
    });
    area.appendChild(times);
  }

  function updateSummary() {
    var s = $('summary');
    s.textContent = '';
    if (!state.start) return;
    var m = (state.config.methods[state.region] || []).filter(function (x) { return x.id === state.method; })[0];
    s.appendChild(el('strong', { text: fmt(state.start, { weekday: 'long', month: 'long', day: 'numeric' }) + ' · ' + fmt(state.start, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) }));
    s.appendChild(document.createTextNode(state.config.slotMinutes + ' minutes · ' + (m ? m.label : '')));
  }

  // ---------- submit ----------
  function fieldError(id, msg) {
    var input = $(id);
    var field = input.closest('.field');
    var old = field.querySelector('.err');
    if (old) old.remove();
    field.classList.toggle('invalid', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) {
      var e = el('p', { class: 'err', id: id + '-err', text: msg });
      field.appendChild(e);
      input.setAttribute('aria-describedby', id + '-err');
    } else {
      input.removeAttribute('aria-describedby');
    }
  }

  function validate() {
    var errs = {};
    var name = $('name').value.trim();
    var email = $('email').value.trim();
    if (name.length < 2) errs.name = 'Please type your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errs.email = 'Please type a valid email.';
    if (state.method === 'whatsapp' && !/^\+?\d{7,15}$/.test($('phone').value.replace(/[^\d+]/g, ''))) errs.phone = 'Please type your WhatsApp number with country code.';
    if (state.method === 'messenger' && $('messenger').value.trim().length < 2) errs.messenger = 'Please share your Facebook name or profile link.';
    ['name', 'email', 'phone', 'messenger'].forEach(function (k) { fieldError(k, errs[k]); });
    var first = Object.keys(errs)[0];
    if (first) $(first).focus();
    return !first;
  }

  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var fe = $('form-error');
    fe.hidden = true;
    if (!state.start) { fe.textContent = 'Please pick a time first.'; fe.hidden = false; return; }
    if (!validate()) return;
    var btn = $('submit');
    btn.disabled = true;
    btn.textContent = 'Booking…';
    try {
      var result = await getJSON('book', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          start: state.start, region: state.region, method: state.method, tz: state.tz,
          name: $('name').value, email: $('email').value, phone: $('phone').value,
          messenger: $('messenger').value, topic: $('topic').value, website: $('website').value,
        }),
      });
      showDone(result);
    } catch (err) {
      fe.textContent = err.message;
      fe.hidden = false;
      fe.focus && fe.setAttribute('tabindex', '-1');
      fe.focus();
      if (err.data && err.data.fields) Object.keys(err.data.fields).forEach(function (k) { if ($(k)) fieldError(k, err.data.fields[k]); });
      if (err.data && err.data.code === 'slot_taken') {
        state.start = null;
        updateSummary();
        loadSlots();
      }
    } finally {
      btn.disabled = false;
      btn.textContent = 'Book my call';
    }
  });

  function showDone(r) {
    form.hidden = true;
    var d = $('done');
    d.textContent = '';
    var email = $('email').value.trim();
    var steps = [el('li', { text: 'A Google Calendar invite is on its way to ' + email + '. Accept it so the call stays on your calendar.' })];
    var actions = [];
    if (r.method === 'meet') {
      steps.push(el('li', { text: 'At the time of the call, open the Google Meet link in the invite.' }));
      if (r.meetLink) actions.push(el('a', { class: 'btn', href: r.meetLink, target: '_blank', rel: 'noopener', text: 'Open the Google Meet link' }));
    } else if (r.method === 'zoom') {
      steps.push(el('li', { text: 'At the time of the call, join with the Zoom link in the invite.' }));
      if (r.zoomLink) actions.push(el('a', { class: 'btn', href: r.zoomLink, target: '_blank', rel: 'noopener', text: 'Open the Zoom link' }));
    } else if (r.method === 'whatsapp') {
      steps.push(el('li', { text: 'Jazmine will call you on WhatsApp at ' + r.whatsappNumber + '. Keep your phone nearby with WhatsApp open.' }));
    } else if (r.method === 'messenger') {
      steps.push(el('li', { text: 'Jazmine will call you on Facebook Messenger. Keep Messenger open around the time of the call.' }));
      if (r.messengerLink) {
        steps.push(el('li', { text: 'Send Jazmine a quick hello on Messenger now, so her call reaches your main inbox.' }));
        actions.push(el('a', { class: 'btn', href: r.messengerLink, target: '_blank', rel: 'noopener', text: 'Say hi on Messenger' }));
      }
    }
    steps.push(el('li', { text: 'Need to change it? Reply to the invite email, or decline it and book a new time here.' }));
    d.appendChild(el('div', { class: 'tick', 'aria-hidden': 'true', text: '✓' }));
    d.appendChild(el('h2', { id: 'done-h', text: "You're booked!" }));
    d.appendChild(el('p', { class: 'when', text: fmt(r.start, { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + fmt(r.start, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) }));
    d.appendChild(el('p', { class: 'what', text: state.config.slotMinutes + '-minute ' + r.methodLabel + ' with Jazmine' }));
    d.appendChild(el('ul', null, steps));
    actions.forEach(function (a) { d.appendChild(a); });
    d.hidden = false;
    d.scrollIntoView({ behavior: 'smooth', block: 'start' });
    d.focus({ preventScroll: true });
  }

  // ---------- start ----------
  async function init() {
    showStatus('');
    try {
      state.config = await getJSON('config');
    } catch (err) {
      showStatus(err.message, true);
      return;
    }
    var c = state.config;
    if (c.headline) {
      var h = $('headline');
      var idx = c.headline.lastIndexOf('Jazmine');
      h.textContent = '';
      if (idx >= 0) {
        h.appendChild(document.createTextNode(c.headline.slice(0, idx)));
        h.appendChild(el('span', { class: 'accent', text: 'Jazmine' }));
        h.appendChild(document.createTextNode(c.headline.slice(idx + 7)));
      } else h.textContent = c.headline;
    }
    if (c.intro) $('intro').textContent = c.intro;
    $('fact-length').textContent = c.slotMinutes + ' minutes';
    var names = function (list) { return list.map(function (m) { return m.label.replace(' call', ''); }).join(', ').replace(/, ([^,]*)$/, ' or $1'); };
    if (c.methods.ph.length) $('ph-sub').textContent = c.methods.ph.length === 1 ? "We'll call you on " + names(c.methods.ph) : names(c.methods.ph);
    if (c.methods.overseas.length) $('os-sub').textContent = names(c.methods.overseas);
    if (!c.ready) {
      showStatus('Booking opens soon. Please check back in a little while, or email hey@gotoluna.com.');
      return;
    }
    fillTz();
    if (state.tz === 'Asia/Manila') $('region-hint').textContent = 'Looks like you’re in the Philippines. Tap to confirm.';
    form.querySelectorAll('input[name=region]').forEach(function (r) {
      r.addEventListener('change', function () { onRegion(r.value); });
    });
    form.hidden = false;
  }

  init();
})();

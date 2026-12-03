(function () {
  'use strict';
  var API = '/callwithjazmine/api/admin/';
  var KEY = 'cwj-admin';
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var $ = function (id) { return document.getElementById(id); };
  var status = null;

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
  function pw() { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function setPw(v) { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } }

  function flash(msg, isError) {
    var f = $('flash');
    f.textContent = '';
    if (msg) f.appendChild(el('div', { class: 'notice' + (isError ? ' error' : ''), text: msg }));
  }

  async function call(path, body) {
    var res = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-admin-key': pw(), 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    var data = {};
    try { data = await res.json(); } catch (e) { /* empty */ }
    if (res.status === 401) { setPw(''); showLogin('Wrong password. Please try again.'); throw new Error('auth'); }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  function showLogin(msg) {
    $('app').hidden = true;
    $('login').hidden = false;
    flash(msg || '', !!msg);
    $('pw').focus();
  }

  $('login').addEventListener('submit', function (e) {
    e.preventDefault();
    setPw($('pw').value);
    load();
  });
  $('logout').addEventListener('click', function () { setPw(''); showLogin(); });

  // ---------- render ----------
  function fmt(iso, tz) {
    return new Intl.DateTimeFormat('en-PH', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
  }

  function renderCalendars() {
    var box = $('calendars');
    box.textContent = '';
    status.calendars.forEach(function (c, i) {
      var actions = [];
      if (status.googleConfigured) {
        actions.push(el('button', { type: 'button', class: 'btn small' + (c.connected ? ' ghost' : ''), text: c.connected ? 'Reconnect' : 'Connect ' + c.email.split('@')[0] + '@', onclick: function () { connect(c.email); } }));
        if (c.connected) actions.push(el('button', { type: 'button', class: 'linkbtn', text: 'Disconnect', onclick: function () { disconnect(c.email); } }));
      }
      box.appendChild(el('div', { class: 'cal' }, [
        el('div', { class: 'row' }, [
          el('strong', { text: c.email }),
          el('span', { class: 'pill ' + (c.connected ? 'on' : 'off'), text: c.connected ? 'Connected' : 'Not connected' }),
        ]),
        el('span', { class: 'hint', text: i === 0 ? 'Owns the booked events' : 'Invited to every call + checked for conflicts' }),
        el('div', { class: 'row' }, actions),
      ]));
    });
    if (!status.googleConfigured) {
      box.appendChild(el('p', { class: 'notice error', text: 'Google sign-in is not set up yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel (see the README), then reload.' }));
    }
    var p = $('problems');
    p.textContent = '';
    (status.problems || []).forEach(function (pr) {
      p.appendChild(el('p', { class: 'notice error', text: 'Could not read ' + pr.calendar + ': ' + pr.reason + '. Connect that account directly to fix it.' }));
    });
    $('storage').textContent = status.storage;
    $('gconf').textContent = status.googleConfigured ? 'set' : 'missing';
    $('redirect').textContent = status.redirectUri;
  }

  function windowRow(w) {
    var row = el('div', { class: 'window' }, [
      el('label', { class: 'sr', text: 'From' }),
      el('input', { type: 'time', value: w.start, 'aria-label': 'Window starts', step: '900' }),
      el('span', { text: 'to' }),
      el('input', { type: 'time', value: w.end, 'aria-label': 'Window ends', step: '900' }),
      el('button', { type: 'button', class: 'linkbtn', text: 'Remove', onclick: function () { row.remove(); } }),
    ]);
    return row;
  }

  function methodChecks(id, selected) {
    var box = $(id);
    box.textContent = '';
    Object.keys(status.methods).forEach(function (m) {
      box.appendChild(el('label', null, [
        el('input', { type: 'checkbox', value: m, checked: selected.indexOf(m) !== -1 ? 'checked' : null }),
        status.methods[m],
      ]));
    });
  }

  function renderSettings() {
    var s = status.settings;
    $('tzname').textContent = s.timezone;
    $('slotlen').textContent = s.slotMinutes;
    var d = $('days');
    d.textContent = '';
    DAYS.forEach(function (name, i) {
      d.appendChild(el('label', null, [el('input', { type: 'checkbox', value: String(i), checked: s.days.indexOf(i) !== -1 ? 'checked' : null }), name]));
    });
    var w = $('windows');
    w.textContent = '';
    (s.windows.length ? s.windows : [{ start: '19:00', end: '20:00' }]).forEach(function (x) { w.appendChild(windowRow(x)); });
    ['slotMinutes', 'bufferMinutes', 'minNoticeHours', 'daysAhead', 'maxPerDay', 'timezone', 'zoomLink', 'messengerLink', 'headline', 'intro']
      .forEach(function (k) { $(k).value = s[k]; });
    $('blockedDates').value = (s.blockedDates || []).join('\n');
    methodChecks('m-ph', s.methodsPH);
    methodChecks('m-os', s.methodsOverseas);
  }

  function renderUpcoming() {
    var tz = status.settings.timezone;
    $('opencount').textContent = status.openSlotCount === null ? '' :
      status.openSlotCount + ' open times right now.' + (status.nextOpen && status.nextOpen.length ? ' Next: ' + status.nextOpen.slice(0, 3).map(function (x) { return fmt(x, tz); }).join(' · ') : '');
    var box = $('upcoming');
    box.textContent = '';
    if (!status.upcoming.length) { box.appendChild(el('p', { class: 'empty', text: 'No calls booked yet.' })); return; }
    var t = el('table', null, [el('tr', null, [el('th', { text: 'When (' + tz + ')' }), el('th', { text: 'Call' })])]);
    status.upcoming.forEach(function (u) {
      t.appendChild(el('tr', null, [
        el('td', { text: fmt(u.start, tz) }),
        el('td', null, [u.link ? el('a', { href: u.link, target: '_blank', rel: 'noopener', text: u.summary }) : u.summary, el('br'), el('span', { class: 'hint', text: u.guestEmail || '' })]),
      ]));
    });
    box.appendChild(t);
  }

  async function load() {
    if (!pw()) return showLogin();
    try {
      status = await call('status');
    } catch (err) {
      if (err.message !== 'auth') { $('login').hidden = false; flash(err.message, true); }
      return;
    }
    $('login').hidden = true;
    $('app').hidden = false;
    renderCalendars();
    renderSettings();
    renderUpcoming();
  }

  async function connect(email) {
    try {
      var r = await call('connect', { email: email });
      location.href = r.url;
    } catch (err) { if (err.message !== 'auth') flash(err.message, true); }
  }
  async function disconnect(email) {
    if (!confirm('Disconnect ' + email + '? Booking stops checking that calendar.')) return;
    try { await call('disconnect', { email: email }); flash('Disconnected ' + email + '.'); load(); } catch (err) { if (err.message !== 'auth') flash(err.message, true); }
  }

  $('addwin').addEventListener('click', function () {
    if ($('windows').children.length >= 3) return flash('Up to 3 windows a day.', true);
    $('windows').appendChild(windowRow({ start: '12:00', end: '13:00' }));
  });

  $('settings').addEventListener('submit', async function (e) {
    e.preventDefault();
    var checked = function (id) { return Array.prototype.map.call($(id).querySelectorAll('input:checked'), function (i) { return i.value; }); };
    var body = {
      days: checked('days').map(Number),
      windows: Array.prototype.map.call($('windows').children, function (row) {
        var t = row.querySelectorAll('input[type=time]');
        return { start: t[0].value, end: t[1].value };
      }),
      methodsPH: checked('m-ph'),
      methodsOverseas: checked('m-os'),
      blockedDates: $('blockedDates').value.split(/\s+/).filter(Boolean),
    };
    ['slotMinutes', 'bufferMinutes', 'minNoticeHours', 'daysAhead', 'maxPerDay', 'timezone', 'zoomLink', 'messengerLink', 'headline', 'intro']
      .forEach(function (k) { body[k] = $(k).value; });
    var btn = $('save');
    btn.disabled = true;
    try {
      var r = await call('settings', body);
      var dropped = [];
      if (body.zoomLink && !r.settings.zoomLink) dropped.push('the Zoom link (it must start with https:// and be a zoom.us link)');
      if (body.messengerLink && !r.settings.messengerLink) dropped.push('the Messenger link (use https://m.me/… or a facebook.com link)');
      if (r.settings.windows.length < body.windows.length) dropped.push('a window whose end time was not after its start time');
      flash(dropped.length ? 'Saved, but skipped ' + dropped.join(' and ') + '.' : 'Saved. The booking page uses the new settings right away.', !!dropped.length);
      load();
    } catch (err) { if (err.message !== 'auth') flash(err.message, true); }
    btn.disabled = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  var q = new URLSearchParams(location.search);
  if (q.get('connected')) flash('Connected ' + q.get('connected') + '. ✓');
  if (q.get('error')) flash(q.get('error'), true);
  if (q.get('connected') || q.get('error')) history.replaceState(null, '', location.pathname);
  load();
})();

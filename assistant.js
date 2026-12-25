/* Western Sydney Real Estate virtual assistant.
   Rule-based website helper: no tracking. Enquiries are emailed to Joe
   via FormSubmit when the visitor taps send, with an email-app fallback. */
(function () {
  'use strict';
  if (window.__wsreAssistantLoaded) return;
  window.__wsreAssistantLoaded = true;

  var JOE_PHONE = '0470 529 663';
  var JOE_PHONE_LINK = 'tel:+61470529663';
  var DANY_PHONE = '0410 770 070';
  var DANY_PHONE_LINK = 'tel:+61410770070';
  var EMAIL = 'joe@westernsydneyre.com';

  var style = document.createElement('style');
  style.textContent = [
    '#wsre-assistant{position:fixed;right:18px;bottom:18px;z-index:99999;font-family:Arial,Helvetica,sans-serif;color:#101820}',
    '#wsre-assistant *{box-sizing:border-box}',
    '#wsre-assistant-button{display:flex;align-items:center;gap:9px;background:#05a9c5;color:#fff;border:0;border-radius:999px;padding:14px 20px;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 10px 28px rgba(16,24,32,.28)}',
    '#wsre-assistant-button:hover,#wsre-assistant-button:focus{background:#101820;outline:3px solid rgba(5,169,197,.35);outline-offset:2px}',
    '#wsre-assistant-panel{position:absolute;right:0;bottom:68px;width:min(390px,calc(100vw - 24px));height:min(610px,calc(100dvh - 96px));background:#fff;border-radius:20px;box-shadow:0 18px 55px rgba(16,24,32,.32);overflow:hidden;display:flex;flex-direction:column}',
    '#wsre-assistant-panel[hidden]{display:none}',
    '.wsre-head{background:#101820;color:#fff;padding:17px 18px;display:flex;align-items:flex-start;gap:12px}',
    '.wsre-head strong{display:block;font-size:17px;line-height:1.25}',
    '.wsre-head span{display:block;color:#c8eef5;font-size:13px;margin-top:3px;line-height:1.35}',
    '#wsre-assistant-close{margin-left:auto;background:transparent;color:#fff;border:0;font-size:27px;line-height:1;cursor:pointer;padding:0 2px}',
    '#wsre-assistant-messages{flex:1;overflow-y:auto;padding:16px;background:#f3f7f8}',
    '.wsre-msg{max-width:88%;padding:11px 13px;border-radius:16px;margin:0 0 10px;line-height:1.45;font-size:15px;overflow-wrap:anywhere}',
    '.wsre-bot{background:#fff;margin-right:auto;border-bottom-left-radius:5px;box-shadow:0 2px 8px rgba(16,24,32,.07)}',
    '.wsre-user{background:#05a9c5;color:#fff;margin-left:auto;border-bottom-right-radius:5px}',
    '.wsre-actions{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 14px}',
    '.wsre-action{background:#fff;color:#087f95;border:0;border-radius:999px;padding:9px 12px;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(16,24,32,.12);text-decoration:none}',
    '.wsre-action:hover,.wsre-action:focus{background:#101820;color:#fff;outline:none}',
    '.wsre-form{display:flex;gap:8px;padding:12px;background:#fff}',
    '#wsre-assistant-input{flex:1;min-width:0;border:0;background:#eef4f5;border-radius:999px;padding:12px 15px;font-size:16px;color:#101820}',
    '#wsre-assistant-input:focus{outline:3px solid rgba(5,169,197,.3)}',
    '#wsre-assistant-send{background:#05a9c5;color:#fff;border:0;border-radius:999px;padding:0 17px;font-weight:700;cursor:pointer}',
    '.wsre-note{padding:0 14px 11px;background:#fff;color:#68737a;font-size:11px;line-height:1.35;text-align:center}',
    '@media(max-width:560px){#wsre-assistant{right:12px;bottom:12px}#wsre-assistant-panel{bottom:64px;height:min(620px,calc(100dvh - 88px))}#wsre-assistant-button{padding:13px 17px}}'
  ].join('');
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = 'wsre-assistant';
  root.innerHTML =
    '<section id="wsre-assistant-panel" role="dialog" aria-modal="false" aria-labelledby="wsre-assistant-title" hidden>' +
      '<div class="wsre-head"><div><strong id="wsre-assistant-title">Western Sydney Real Estate</strong>' +
      '<span>Virtual assistant · Appraisals &amp; enquiries</span></div>' +
      '<button id="wsre-assistant-close" type="button" aria-label="Close chat">&times;</button></div>' +
      '<div id="wsre-assistant-messages" aria-live="polite"></div>' +
      '<form class="wsre-form" id="wsre-assistant-form">' +
        '<label class="wsre-sr" for="wsre-assistant-input" style="position:absolute;left:-9999px">Type your message</label>' +
        '<input id="wsre-assistant-input" type="text" autocomplete="off" placeholder="Type your message…">' +
        '<button id="wsre-assistant-send" type="submit">Send</button>' +
      '</form>' +
      '<div class="wsre-note">This assistant prepares your enquiry. Your enquiry is emailed to Joe when you tap send.</div>' +
    '</section>' +
    '<button id="wsre-assistant-button" type="button" aria-haspopup="dialog" aria-expanded="false">' +
      '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>' +
      '<span>Ask us</span></button>';
  document.body.appendChild(root);

  var panel = document.getElementById('wsre-assistant-panel');
  var button = document.getElementById('wsre-assistant-button');
  var closeButton = document.getElementById('wsre-assistant-close');
  var messages = document.getElementById('wsre-assistant-messages');
  var form = document.getElementById('wsre-assistant-form');
  var input = document.getElementById('wsre-assistant-input');
  var started = false;
  var flow = null;
  var enquiry = {};

  function scrollDown() { messages.scrollTop = messages.scrollHeight; }

  function addMessage(text, who) {
    var bubble = document.createElement('div');
    bubble.className = 'wsre-msg ' + (who === 'user' ? 'wsre-user' : 'wsre-bot');
    String(text).split('\n').forEach(function (line, index) {
      if (index) bubble.appendChild(document.createElement('br'));
      bubble.appendChild(document.createTextNode(line));
    });
    messages.appendChild(bubble);
    scrollDown();
    return bubble;
  }

  function addActions(actions) {
    if (!actions || !actions.length) return;
    var row = document.createElement('div');
    row.className = 'wsre-actions';
    actions.forEach(function (action) {
      var el = document.createElement(action.href ? 'a' : 'button');
      el.className = 'wsre-action';
      el.textContent = action.label;
      if (action.href) {
        el.href = action.href;
        if (/^https?:/.test(action.href)) { el.target = '_blank'; el.rel = 'noopener'; }
      } else {
        el.type = 'button';
        el.addEventListener('click', function () {
          addMessage(action.label, 'user');
          action.run();
        });
      }
      row.appendChild(el);
    });
    messages.appendChild(row);
    scrollDown();
  }

  function bot(text, actions) { addMessage(text, 'bot'); addActions(actions); }

  function mainActions() {
    return [
      { label: 'Free appraisal', run: function () { startAppraisal(''); } },
      { label: 'Selling', run: function () { startAppraisal('Selling'); } },
      { label: 'Rent or manage my property', run: function () { startAppraisal('Renting / property management'); } },
      { label: 'View listings', href: 'listings.html' },
      { label: 'Contact Joe & Dany', run: showContact }
    ];
  }

  function showContact() {
    bot('Joe (Yunxue) Liu: ' + JOE_PHONE + '\nDany Zora: ' + DANY_PHONE + '\nEmail: ' + EMAIL + '\nOffice: Level 4, WOTSO, Westpoint, 17 Patrick St, Blacktown NSW 2148', [
      { label: 'Call Joe', href: JOE_PHONE_LINK },
      { label: 'Call Dany', href: DANY_PHONE_LINK },
      { label: 'Email us', href: 'mailto:' + EMAIL },
      { label: 'Free appraisal', run: function () { startAppraisal(''); } }
    ]);
  }

  function startAppraisal(type) {
    enquiry = { kind: 'Free appraisal', type: type || '' };
    flow = type ? 'name' : 'type';
    if (type) {
      bot('Great — I can prepare a free ' + type.toLowerCase() + ' appraisal enquiry.\nWhat is your name?');
    } else {
      bot('I can prepare a free appraisal enquiry for Joe and Dany.\nIs it for selling, renting, or property management?', [
        { label: 'Selling', run: function () { enquiry.type = 'Selling'; flow = 'name'; bot('What is your name?'); } },
        { label: 'Renting', run: function () { enquiry.type = 'Renting'; flow = 'name'; bot('What is your name?'); } },
        { label: 'Property management', run: function () { enquiry.type = 'Property management'; flow = 'name'; bot('What is your name?'); } }
      ]);
    }
  }

  function startGeneral(topic) {
    enquiry = { kind: topic || 'General enquiry', type: '' };
    flow = 'name';
    bot('I can prepare that enquiry for Joe and Dany.\nWhat is your name?');
  }

  function validContact(value) {
    return /@/.test(value) || value.replace(/\D/g, '').length >= 8;
  }

  function finishEnquiry() {
    flow = null;
    var lines = [
      'Hi Joe and Dany,',
      '',
      'I would like to make an enquiry through westernsydneyre.com.',
      '',
      'Enquiry: ' + enquiry.kind + (enquiry.type ? ' — ' + enquiry.type : ''),
      'Name: ' + enquiry.name,
      'Contact: ' + enquiry.contact
    ];
    if (enquiry.address) lines.push('Property address: ' + enquiry.address);
    if (enquiry.details) lines.push('Details: ' + enquiry.details);
    lines.push('', 'Thank you.');
    var subject = enquiry.kind + (enquiry.address ? ' — ' + enquiry.address : '');
    var mailto = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    var summary = lines.slice(4).join('\n');
    bot('Your enquiry is ready. Tap “Send enquiry” and it will be emailed straight to Joe.\n\n' + summary, [
      { label: 'Send enquiry', run: function () {
          bot('Sending…');
          var payload = {
            _subject: subject + ' — westernsydneyre.com assistant',
            _template: 'table',
            enquiry: enquiry.kind + (enquiry.type ? ' — ' + enquiry.type : ''),
            name: enquiry.name,
            contact: enquiry.contact
          };
          if (/@/.test(enquiry.contact)) payload.email = enquiry.contact;
          if (enquiry.address) payload.property_address = enquiry.address;
          if (enquiry.details) payload.details = enquiry.details;
          fetch('https://formsubmit.co/ajax/' + EMAIL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(payload)
          }).then(function (r) { return r.json(); }).then(function (data) {
            if (data && (data.success === true || data.success === 'true')) {
              bot('Sent — thanks ' + enquiry.name.split(' ')[0] + '. Joe has been emailed your enquiry and will reply as soon as he can.', [
                { label: 'Call Joe', href: JOE_PHONE_LINK },
                { label: 'Start again', run: function () { bot('How can I help?', mainActions()); } }
              ]);
            } else { throw new Error('not sent'); }
          }).catch(function () {
            bot('Sorry, that did not send just now. Tap “Send by email” to send it from your email app instead, or call Joe on ' + JOE_PHONE + '.', [
              { label: 'Send by email', href: mailto },
              { label: 'Call Joe', href: JOE_PHONE_LINK },
              { label: 'Call Dany', href: DANY_PHONE_LINK }
            ]);
          });
        } },
      { label: 'Send by email instead', href: mailto },
      { label: 'Call Joe', href: JOE_PHONE_LINK },
      { label: 'Call Dany', href: DANY_PHONE_LINK },
      { label: 'Start again', run: function () { bot('How can I help?', mainActions()); } }
    ]);
  }

  function handleFlow(text) {
    if (flow === 'type') {
      var lower = text.toLowerCase();
      enquiry.type = /rent|lease|tenant/.test(lower) ? 'Renting' :
        (/manage|management|landlord/.test(lower) ? 'Property management' : 'Selling');
      flow = 'name';
      bot('What is your name?');
      return true;
    }
    if (flow === 'name') {
      enquiry.name = text;
      flow = 'contact';
      bot('Thanks, ' + text.split(' ')[0] + '. What is the best mobile number or email for Joe or Dany to reply to?');
      return true;
    }
    if (flow === 'contact') {
      if (!validContact(text)) {
        bot('Please enter a mobile number or email address so we can reply.');
        return true;
      }
      enquiry.contact = text;
      if (enquiry.kind === 'Free appraisal') {
        flow = 'address';
        bot('What is the property address? Suburb is fine if you prefer not to give the full address yet.');
      } else {
        flow = 'details';
        bot('Please tell me briefly what you need help with.');
      }
      return true;
    }
    if (flow === 'address') {
      enquiry.address = text;
      flow = 'details';
      bot('Anything else we should know? For example, property type, timing, or whether it is currently tenanted. You can type “no”.');
      return true;
    }
    if (flow === 'details') {
      enquiry.details = /^no$/i.test(text) ? '' : text;
      finishEnquiry();
      return true;
    }
    return false;
  }

  function reply(text) {
    if (handleFlow(text)) return;
    var lower = text.toLowerCase();
    if (/apprais|value|worth|sell|selling|sale/.test(lower)) {
      startAppraisal(/apprais|value|worth/.test(lower) && !/sell|selling|sale/.test(lower) ? '' : 'Selling');
    } else if (/manage|management|landlord|lease my|rent my|switch.*agent/.test(lower)) {
      startAppraisal('Property management');
    } else if (/rent|lease|tenant|application|inspect/.test(lower)) {
      bot('Are you looking for a rental home, or do you have a property to lease?', [
        { label: 'Find a rental', href: 'listings.html' },
        { label: 'Lease my property', run: function () { startAppraisal('Renting'); } },
        { label: 'Ask Joe & Dany', run: function () { startGeneral('Rental enquiry'); } }
      ]);
    } else if (/buy|buying|house|unit|property|listing/.test(lower)) {
      bot('You can see our current buy and rent listings here. For a property you own, I can also prepare a free appraisal enquiry.', [
        { label: 'View listings', href: 'listings.html' },
        { label: 'SOLD', href: 'sold.html' },
        { label: 'LEASED', href: 'leased.html' },
        { label: 'Free appraisal', run: function () { startAppraisal(''); } }
      ]);
    } else if (/maintenance|repair|broken|leak|tap|air.?con|urgent/.test(lower)) {
      bot('For urgent maintenance, please call us straight away. Otherwise, I can prepare the details in an email enquiry.', [
        { label: 'Call Joe', href: JOE_PHONE_LINK },
        { label: 'Call Dany', href: DANY_PHONE_LINK },
        { label: 'Prepare enquiry', run: function () { startGeneral('Maintenance enquiry'); } }
      ]);
    } else if (/contact|phone|call|email|address|office|where/.test(lower)) {
      showContact();
    } else if (/review|rating|google|realestate\.com/.test(lower)) {
      bot('You can read our Google and realestate.com.au reviews on the reviews page.', [
        { label: 'Read reviews', href: 'reviews.html' },
        { label: 'Free appraisal', run: function () { startAppraisal(''); } }
      ]);
    } else if (/中文|你好|估价|卖房|出租|管理/.test(text)) {
      bot('您好，我可以帮您准备免费估价或咨询。您可以打电话给 Joe：' + JOE_PHONE + '，或 Dany：' + DANY_PHONE + '。', [
        { label: 'Free appraisal / 免费估价', run: function () { startAppraisal(''); } },
        { label: 'Call Joe', href: JOE_PHONE_LINK },
        { label: 'Call Dany', href: DANY_PHONE_LINK }
      ]);
    } else if (/^(hi|hello|hey|good morning|good afternoon)\b/.test(lower)) {
      bot('Hi! How can I help — a free appraisal, selling, renting, property management, or an enquiry?', mainActions());
    } else {
      bot('I can help with a free appraisal, selling, renting, property management, listings, or preparing an enquiry for Joe and Dany.', mainActions());
    }
  }

  function openPanel() {
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    if (!started) {
      started = true;
      bot('Hi, I’m the Western Sydney Real Estate virtual assistant.\nI can help with a free appraisal or prepare an enquiry for Joe and Dany.', mainActions());
    }
    window.setTimeout(function () { input.focus(); }, 50);
  }

  function closePanel() {
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.focus();
  }

  button.addEventListener('click', function () { panel.hidden ? openPanel() : closePanel(); });
  closeButton.addEventListener('click', closePanel);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !panel.hidden) closePanel();
  });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = '';
    addMessage(text, 'user');
    window.setTimeout(function () { reply(text); }, 180);
  });
})();

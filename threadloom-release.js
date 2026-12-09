'use strict';
(() => {
  const { id, title, items } = window.THREADLOOM_RELEASE || {};
  if (typeof id !== 'string' || !id.trim() || !Array.isArray(items)) return;

  const changes = items.flatMap(item => {
    if (typeof item === 'string' && item.trim()) return [{ title: item }];
    if (item && typeof item.title === 'string' && item.title.trim()) return [item];
    return [];
  });
  if (!changes.length || document.getElementById('threadloomReleaseCard')) return;

  const create = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const fallbackTrigger = !document.getElementById('threadloomWhatsNew');
  const trigger = document.getElementById('threadloomWhatsNew') || create('button', 'What’s new');
  trigger.id = 'threadloomWhatsNew';
  trigger.type = 'button';
  trigger.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'threadloomReleaseCard');

  const container = document.getElementById('threadloomReleaseHost');
  if (fallbackTrigger) {
    (document.querySelector('header') || container || document.body).append(trigger);
  }

  const card = create('section', '', 'loom-release-card');
  card.id = 'threadloomReleaseCard';
  card.hidden = true;
  const headingRow = create('div', '', 'loom-release-heading');
  const heading = create('h2', typeof title === 'string' && title.trim() ? title : 'What’s new in Threadloom');
  heading.id = 'threadloomReleaseTitle';
  heading.tabIndex = -1;
  card.setAttribute('aria-labelledby', heading.id);
  const close = create('button', 'Dismiss', 'loom-release-dismiss');
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss what’s new');
  headingRow.append(heading, close);

  const list = create('ul', '', 'loom-release-list');
  for (const item of changes) {
    const li = create('li');
    li.append(create('strong', item.title));
    if (typeof item.detail === 'string' && item.detail.trim()) {
      li.append(create('span', item.detail));
    }
    list.append(li);
  }
  card.append(headingRow, list);
  if (container) container.append(card);
  else (document.querySelector('main') || document.body).prepend(card);

  let seen = false;
  const storageKey = 'threadloom:release:' + id;
  try {
    seen = window.localStorage.getItem(storageKey) === 'seen';
  } catch {}
  const remember = () => {
    seen = true;
    try {
      window.localStorage.setItem(storageKey, 'seen');
    } catch {}
  };
  const show = (focusHeading) => {
    card.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    remember();
    if (focusHeading) heading.focus();
  };
  const dismiss = () => {
    const restoreFocus = card.contains(document.activeElement);
    card.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  };

  trigger.addEventListener('click', () => {
    if (card.hidden) show(true);
    else dismiss();
  });
  close.addEventListener('click', dismiss);
  card.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismiss();
    }
  });
  const afterConsent = () => {
    if (window.ThreadloomTermsAccepted !== true) return;
    trigger.hidden = false;
    if (!seen) show(false);
  };
  window.addEventListener('threadloom:terms-accepted', afterConsent);
  afterConsent();
})();
